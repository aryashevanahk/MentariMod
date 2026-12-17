(function () {
  window.MentariMod = window.MentariMod || {};

  // Layanan API quiz: mengambil soal dan meminta jawaban Gemini.
  // Dependensi disuntikkan dari quizHelper.js.
  window.MentariMod.quizApi = {
    create({ config }) {
      return {
      async fetchQuiz(token, quizId) {
        const res = await fetch(config.API.QUIZ_ENDPOINT(quizId), {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          cache: "no-store",
        });
        if (!res.ok) return null;
        const data = await res.json();
        return data?.data ? data : null;
      },

      // Proses soal dalam kelompok kecil (5 soal per request) untuk akurasi maksimal
      async askGeminiBatch(apiKey, questions) {
        const CHUNK_SIZE = 5;
        const results = [];
        const model = window.MentariMod.gemini.getModel();

        for (let i = 0; i < questions.length; i += CHUNK_SIZE) {
          const chunk = questions.slice(i, i + CHUNK_SIZE);
          const startIndex = i + 1;

          console.log(
            `[Batch] Memproses chunk ${Math.floor(i / CHUNK_SIZE) + 1} (${chunk.length} soal)...`,
          );

          const chunkBlock = chunk
            .map((q, j) => {
              const opts = q.options
                .map((o, k) => `  ${String.fromCharCode(65 + k)}. ${o}`)
                .join("\n");
              return `### SOAL ${startIndex + j}\n${q.question}\n\nPilihan:\n${opts}`;
            })
            .join("\n\n---\n\n");

          const prompt = `Kamu adalah pakar akademik yang sangat teliti. Jawab soal-soal berikut dengan akurasi 100%. 
  Langkah kerja:
  1. Analisis soal dan semua pilihan jawaban dengan mendalam.
  2. Identifikasi konsep kunci dan singkirkan pilihan yang salah.
  3. Pilih jawaban yang paling tepat secara akademis.

  DAFTAR SOAL:
  ${chunkBlock}

  Wajib tulis REKAP JAWABAN di baris paling akhir dengan format persis seperti ini:
  ${chunk.map((_, j) => `JAWABAN_${startIndex + j}: [HURUF]`).join("\n")}

  Berikan penjelasan ringkas per soal sebelum rekap.`;

          let retries = 2;
          let chunkSuccess = false;

          while (retries >= 0 && !chunkSuccess) {
            try {
              const text = await window.MentariMod.gemini.generateText({
                apiKey,
                model,
                prompt,
                generationConfig: {
                  temperature: 0.1,
                  topP: 0.1,
                  maxOutputTokens: 2048,
                },
              });

              // Ekstrak jawaban dari chunk ini
              chunk.forEach((_, j) => {
                const idx = startIndex + j;
                const reg = new RegExp(`JAWABAN_${idx}\\s*:\\s*([A-E])`, "i");
                const match = text.match(reg);
                results.push({
                  letter: match
                    ? match[1].toLowerCase()
                    : this.fallbackAnswer(chunk[j].question, chunk[j].options)
                        .letter,
                  explanation: text,
                });
              });

              chunkSuccess = true;
            } catch (err) {
              console.error(`[Batch] Error pada chunk ${startIndex}:`, err);
              if (retries === 0) {
                // Failback chunk ini
                chunk.forEach((q) =>
                  results.push(this.fallbackAnswer(q.question, q.options)),
                );
              }
              retries--;
              await new Promise((r) => setTimeout(r, 2000));
            }
          }
        }
        return results;
      },

      // Fallback: keyword matching jika Gemini gagal
      fallbackAnswer(question, options) {
        const keywords = question
          .toLowerCase()
          .replace(/[.,?!;:()]/g, "")
          .split(/\s+/)
          .filter((w) => w.length > 3);
        let bestIdx = 0,
          bestScore = 0;
        options.forEach((opt, idx) => {
          const score = keywords.filter((kw) =>
            opt.toLowerCase().includes(kw),
          ).length;
          if (score > bestScore) {
            bestScore = score;
            bestIdx = idx;
          }
        });
        return {
          letter: String.fromCharCode(97 + (bestScore > 0 ? bestIdx : 0)),
          explanation: "Analisis otomatis (Akurasi terbatas).",
        };
      },
      };
    },
  };
})();

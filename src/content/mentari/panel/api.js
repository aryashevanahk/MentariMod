(function () {
  window.MentariMod = window.MentariMod || {};

  // Layanan API panel MENTARI. Config dan State panel disuntikkan
  // dari panel.js agar file ini tidak bergantung pada variabel global panel.
  window.MentariMod.panelApi = {
    create({ config, state }) {
      return {
      async fetch(url, options = {}) {
        if (!state.authToken) throw new Error("No token");
        const headers = {
          ...options.headers,
          Authorization: `Bearer ${state.authToken}`,
          "Content-Type": "application/json",
        };
        const res = await fetch(url, { ...options, headers });
        if (!res.ok) {
          let message = `HTTP ${res.status}`;
          try {
            const errorBody = await res.json();
            message = errorBody.message || errorBody.error || message;
          } catch (error) {}
          throw new Error(`${res.status}: ${message}`);
        }
        return res.json();
      },
      async fetchCourses() {
        return this.fetch(`${config.API.BASE_URL}/user-course?page=1&limit=50`);
      },
      async fetchCourseDetails(code) {
        return this.fetch(`${config.API.BASE_URL}/user-course/${code}`);
      },
      getGeminiApiKey() {
        const key = window.MentariMod.gemini.getApiKey();
        if (!key) throw new Error("API Key Gemini belum diset");
        return key;
      },
      async startQuiz(quizId, reset = true) {
        return this.fetch(`${config.API.BASE_URL}/quiz/start/${quizId}`, {
          method: "PUT",
          body: JSON.stringify({
            id_trx_course_sub_section: quizId,
            reset: reset,
          }),
        });
      },
      async fetchQuizQuestions(quizId) {
        return this.fetch(`${config.API.BASE_URL}/quiz/soal/${quizId}`, {
          method: "GET",
          cache: "no-store",
        });
      },
      async fetchQuizParticipant(quizId) {
        return this.fetch(`${config.API.BASE_URL}/quiz/peserta/${quizId}`, {
          method: "GET",
          cache: "no-store",
        });
      },
      async submitQuizAnswer(answer) {
        return this.fetch(`${config.API.BASE_URL}/quiz/jawab`, {
          method: "PUT",
          body: JSON.stringify(answer),
        });
      },
      async endQuiz(quizId) {
        return this.fetch(`${config.API.BASE_URL}/quiz/end`, {
          method: "PUT",
          body: JSON.stringify({
            id_trx_course_sub_section: quizId,
          }),
        });
      },
      async askGeminiQuiz(apiKey, questions) {
        const model = window.MentariMod.gemini.getModel();
        const questionText = questions
          .map((question, index) => {
            const isEssay = question.jenis_soal?.toUpperCase() === "ESSAY";
            const options = (question.list_jawaban || [])
              .map(
                (option, optionIndex) => `${optionIndex + 1}. ${option.jawaban}`,
              )
              .join("\n");
            return isEssay
              ? `SOAL ${index + 1} (ESSAY)\nID: ${question.id}\n${question.deskripsi}\nJawab dengan uraian akademik yang langsung menjawab pertanyaan.`
              : `SOAL ${index + 1} (PILIHAN GANDA)\nID: ${question.id}\n${question.deskripsi}\n${options}`;
          })
          .join("\n\n");
        const prompt = `Kamu adalah AI akademik yang menjawab soal secara langsung dan efisien.
      Aturan wajib:
      - Jawab hanya isi soal yang ditanyakan.
      - Jangan menulis salam, sapaan, pembuka, penutup, basa-basi, atau kalimat tambahan yang tidak diperlukan.
      - Jangan menyapa user dan jangan saling bercakap-cakap.
      - Jangan menulis penjelasan di luar jawaban yang diminta.
      - Balas HANYA JSON array valid tanpa markdown dengan format:
  [{"question_id":"ID_SOAL","answer_index":1,"answer_text":"Jawaban essay"}]
  Untuk PILIHAN GANDA, isi answer_index sesuai urutan pilihan dan jangan isi answer_text.
  Untuk ESSAY, isi answer_text dengan jawaban teks lengkap dan jangan isi answer_index.

  ${questionText}`;
        const text = await window.MentariMod.gemini.generateText({
          apiKey,
          model,
          prompt,
          dispatchQuotaEvent: true,
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 4096,
            responseMimeType: "application/json",
          },
        });
        const cleaned = text
          .replace(/^```(?:json)?\s*/i, "")
          .replace(/\s*```$/i, "")
          .trim();
        const candidates = [cleaned];
        const arrayStart = cleaned.indexOf("[");
        const arrayEnd = cleaned.lastIndexOf("]");
        if (arrayStart >= 0 && arrayEnd > arrayStart)
          candidates.push(cleaned.slice(arrayStart, arrayEnd + 1));
        const objectStart = cleaned.indexOf("{");
        const objectEnd = cleaned.lastIndexOf("}");
        if (objectStart >= 0 && objectEnd > objectStart)
          candidates.push(cleaned.slice(objectStart, objectEnd + 1));

        for (const candidate of candidates) {
          try {
            const parsed = JSON.parse(candidate);
            if (Array.isArray(parsed)) return parsed;
            if (Array.isArray(parsed.answers)) return parsed.answers;
            if (Array.isArray(parsed.results)) return parsed.results;
          } catch (error) {}
        }

        console.error("[Mentari] Respons mentah AI quiz bukan JSON", text);
        throw new Error("Respons AI bukan JSON");
      },
      async fetchForumTopics(id) {
        return this.fetch(`${config.API.BASE_URL}/forum/topic/${id}`);
      },
      async fetchForumReplies(id) {
        return this.fetch(`${config.API.BASE_URL}/forum/reply/${id}`);
      },
      async submitForumReply(payload) {
        return this.fetch(`${config.API.BASE_URL}/forum/reply`, {
          method: "POST",
          body: JSON.stringify(payload),
        });
      },
      async fetchKuesioner(courseCode, sectionCode) {
        return this.fetch(
          `${config.API.BASE_URL}/kuesioner/${courseCode}/${sectionCode}`,
        );
      },
      async submitKuesioner(courseCode, sectionCode, questions) {
        return this.fetch(`${config.API.BASE_URL}/kuesioner/submit`, {
          method: "POST",
          body: JSON.stringify({
            kode_section: sectionCode,
            kode_course: courseCode,
            kuesioner: questions.map((question) => ({
              id_kuesioner: question.id,
              jawaban: 1,
            })),
          }),
        });
      },
      async checkUpdate() {
        try {
          const r = await fetch(config.API.GITHUB_API);
          return r.ok ? await r.json() : null;
        } catch (e) {
          return null;
        }
      },
      async fetchGeminiModels(apiKey) {
        return window.MentariMod.gemini.listModels(apiKey);
      },
      };
    },
  };
})();

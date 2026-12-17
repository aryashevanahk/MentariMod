/// quiz.js — Quiz Helper Extension for MENTARI UNPAM
// Refactored: modular structure (Config, Utils, ApiService, UIRenderer, QuizEngine, App)

(function initQuizCopyButton() {
  // Hanya di halaman exam
  if (!/\/exam\//.test(window.location.pathname)) return;

  // Guard duplikat
  if (document.getElementById("mentari-quiz-copy-float")) return;

  // ============ HELPERS ============
  function getToken() {
    for (const key of ["access", "token", window.MentariMod.config.storageKeys.authToken]) {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed[0]?.token) return parsed[0].token;
        if (parsed?.token) return parsed.token;
        if (parsed?.access) return parsed.access;
        if (typeof parsed === "string") return parsed.replace(/^Bearer\s+/i, "");
      } catch (_) {
        const cleaned = String(raw).replace(/^"|"$/g, "").replace(/^Bearer\s+/i, "");
        if (cleaned.split(".").length >= 2) return cleaned;
      }
    }
    return null;
  }

  function getQuizId() {
    const parts = window.location.pathname.split("/").filter(Boolean);
    return parts[parts.length - 1];
  }

  function isLightTheme() {
    return window.MentariMod.utils.isLightTheme();
  }

  function stripHtml(html) {
    if (!html) return "";
    const div = document.createElement("div");
    div.innerHTML = String(html);
    div.querySelectorAll("br").forEach((br) => br.replaceWith("\n"));
    div.querySelectorAll("table").forEach((table) => {
      const rows = [];
      table.querySelectorAll("tr").forEach((tr) => {
        const cells = Array.from(tr.querySelectorAll("td, th"))
          .map((c) => (c.textContent || "").trim())
          .join(" | ");
        if (cells) rows.push(cells);
      });
      const pre = document.createElement("pre");
      pre.textContent = rows.join("\n");
      table.replaceWith(pre);
    });
    div.querySelectorAll("p, div, li, h1, h2, h3, h4, h5, h6").forEach((el) => el.append("\n"));
    div.querySelectorAll("img").forEach((img) => {
      const alt = img.getAttribute("alt") || "";
      img.replaceWith(document.createTextNode(`[Gambar${alt ? ": " + alt : ""}]`));
    });
    return (div.textContent || "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  }

  function formatQuestions(questions, title) {
    const lines = [];
    const now = new Date().toLocaleString("id-ID", {
      day: "2-digit", month: "long", year: "numeric",
      hour: "2-digit", minute: "2-digit",
    });
    lines.push("═══════════════════════════════════════");
    lines.push(title || "Quiz");
    lines.push(`Disalin: ${now}`);
    lines.push(`Total soal: ${questions.length}`);
    lines.push("═══════════════════════════════════════");
    lines.push("");

    questions.forEach((q, idx) => {
      const isEssay = (q.jenis_soal || "").toUpperCase() === "ESSAY";
      const judul = stripHtml(q.judul || "");
      const deskripsi = stripHtml(q.deskripsi || "");
      lines.push(`SOAL ${idx + 1}${isEssay ? " (ESSAY)" : ""}`);
      if (judul) lines.push(judul);
      if (deskripsi) lines.push(deskripsi);
      if (!isEssay) {
        (q.list_jawaban || []).forEach((opt, i) => {
          const letter = String.fromCharCode(65 + i);
          lines.push(`  ${letter}. ${stripHtml(opt.jawaban || "")}`);
        });
      }
      lines.push("");
      lines.push("───────────────────────────────────────");
      lines.push("");
    });

    lines.push(`Sumber: ${window.location.href}`);
    lines.push(window.MentariMod.config.label);
    return lines.join("\n");
  }

  async function fetchQuestions(quizId) {
    const token = getToken();
    if (!token) throw new Error("Token tidak ditemukan. Login ulang ke Mentari.");

    const url = `https://mentari.unpam.ac.id/api/quiz/soal/${quizId}`;
    const res = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      credentials: "include",
      cache: "no-store",
    });

    if (!res.ok) {
      if (res.status === 404) {
        throw new Error("Quiz belum dimulai. Klik 'Mulai Quiz' di halaman ini dulu, lalu klik tombol copy lagi.");
      }
      throw new Error(`HTTP ${res.status} ${res.statusText}`);
    }
    const data = await res.json();
    return data?.data || [];
  }

  function showToast(msg, type) {
    const bg = type === "success" ? "#153b2a" : type === "error" ? "#3b1515" : "#1a1a1a";
    const fg = type === "success" ? "#8ee6b0" : type === "error" ? "#f87171" : "#f0872d";
    const t = document.createElement("div");
    t.style.cssText = `
      position: fixed; bottom: 90px; right: 24px; z-index: 10002;
      padding: 10px 16px; background: ${bg}; color: ${fg};
      border-radius: 8px; font-size: 12px; font-weight: 600;
      box-shadow: 0 6px 20px rgba(0,0,0,0.4);
      border: 1px solid ${fg}40; max-width: 340px; line-height: 1.4;
      font-family: system-ui, -apple-system, sans-serif;
      animation: mentariCopySlideIn 0.3s ease;
    `;
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => {
      t.style.transition = "opacity 0.3s, transform 0.3s";
      t.style.opacity = "0";
      t.style.transform = "translateX(20px)";
      setTimeout(() => t.remove(), 300);
    }, 3500);
  }

  // ============ INJECT ANIMATIONS ============
  const animStyle = document.createElement("style");
  animStyle.textContent = `
    @keyframes mentariCopySpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    @keyframes mentariCopySlideIn { from { opacity: 0; transform: translateX(20px); } to { opacity: 1; transform: translateX(0); } }
  `;
  document.head.appendChild(animStyle);

  // ============ CREATE BUTTON ============
  const light = isLightTheme();
  const bgColor = light ? "#ffffff" : "#3d99e3";
  const textColor = light ? "#1e293b" : "#ffffff";
  const borderColor = light ? "rgba(0,0,0,0.15)" : "rgba(255,255,255,0.25)";

  const btn = document.createElement("button");
  btn.id = "mentari-quiz-copy-float";
  btn.title = "Copy semua soal & pilihan (tanpa AI)";
  btn.style.cssText = `
    position: fixed; bottom: 24px; right: 24px; z-index: 10001;
    width: 56px; height: 56px; border-radius: 50%;
    background: ${bgColor}; color: ${textColor};
    border: 2px solid ${borderColor}; cursor: pointer;
    box-shadow: 0 6px 20px rgba(61,153,227,0.4);
    display: flex; align-items: center; justify-content: center;
    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
    outline: none; font-family: system-ui, -apple-system, sans-serif;
  `;
  btn.innerHTML = `
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
    </svg>
  `;
  btn.onmouseenter = () => {
    btn.style.transform = "translateY(-3px) scale(1.05)";
    btn.style.boxShadow = "0 10px 30px rgba(61,153,227,0.6)";
  };
  btn.onmouseleave = () => {
    btn.style.transform = "translateY(0) scale(1)";
    btn.style.boxShadow = "0 6px 20px rgba(61,153,227,0.4)";
  };

  // Tooltip
  const tooltip = document.createElement("div");
  tooltip.textContent = "Copy Soal + Pilihan";
  tooltip.style.cssText = `
    position: fixed; bottom: 92px; right: 24px; z-index: 10001;
    padding: 6px 12px; background: rgba(0,0,0,0.88); color: #fff;
    border-radius: 6px; font-size: 11px; font-weight: 600; white-space: nowrap;
    opacity: 0; pointer-events: none; transition: opacity 0.2s;
    font-family: system-ui, -apple-system, sans-serif;
  `;
  btn.addEventListener("mouseenter", () => { tooltip.style.opacity = "1"; });
  btn.addEventListener("mouseleave", () => { tooltip.style.opacity = "0"; });

  // ============ CLICK HANDLER ============
  btn.onclick = async () => {
    if (btn.disabled) return;

    const quizId = getQuizId();
    if (!quizId || quizId.length < 10) {
      showToast("Quiz ID tidak valid", "error");
      return;
    }

    const originalHTML = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="animation: mentariCopySpin 1s linear infinite;"><path d="M21 12a9 9 0 1 1-6.219-8.56"></path></svg>`;
    btn.style.background = "#f0872d";

    try {
      showToast("Mengambil soal...", "info");
      const questions = await fetchQuestions(quizId);

      if (!questions.length) {
        throw new Error("Tidak ada soal ditemukan");
      }

      const titleEl = document.querySelector("h1, h2, h3");
      const title = titleEl?.textContent?.trim() || document.title || `Quiz ${quizId.slice(0, 8)}`;

      const text = formatQuestions(questions, title);
      await navigator.clipboard.writeText(text);

      showToast(`✅ ${questions.length} soal disalin ke clipboard`, "success");
    } catch (err) {
      console.error("[Copy Soal] Error:", err);
      showToast(`❌ ${err.message}`, "error");
    } finally {
      btn.disabled = false;
      btn.innerHTML = originalHTML;
      btn.style.background = bgColor;
    }
  };

  document.body.appendChild(btn);
  document.body.appendChild(tooltip);

  console.log("[Copy Soal] Tombol copy terpasang di halaman quiz.");
})();

(async () => {
  // ─── CONFIG ──────────────────────────────────────────────────────────────────
  const Config = {
    API: {
      BASE_URL: "https://mentari.unpam.ac.id/api",
      QUIZ_ENDPOINT: (quizId) =>
        `https://mentari.unpam.ac.id/api/quiz/soal/${quizId}`,
    },
    POLL_INTERVAL_MS: 1000,
    SELECTORS: {
      START_BUTTON:
        "button.MuiButtonBase-root.MuiButton-root.MuiButton-contained.MuiButton-containedPrimary",
      CONFIRM_BUTTON:
        'button.MuiButtonBase-root.MuiButton-root.MuiButton-outlined.MuiButton-outlinedPrimary svg[data-testid="ThumbUpOffAltRoundedIcon"]',
      AUTO_FINISH_QUIZ_BUTTONS: [
        'button.MuiButtonBase-root:has(span:contains("Selesai Quiz"))',
        'button.MuiButton-contained:has(span:contains("Selesai Quiz"))',
        'button:has(svg[data-testid="DoneAllIcon"])',
      ],
    },
  };

  // ─── UTILS ───────────────────────────────────────────────────────────────────
  const Utils = {
    delay: (ms) => window.MentariMod.utils.delay(ms),

    updateModelLimit(model, isLimited) { window.MentariMod.gemini.updateModelLimit(model, isLimited); },

    getGeminiApiKey() {
      const key = window.MentariMod.gemini.getApiKey();
      if (key) return key;

      const errorEl = document.createElement("div");
      errorEl.style =
        "position:fixed;top:20px;left:50%;transform:translateX(-50%);background:#f44336;color:white;padding:12px 20px;border-radius:6px;box-shadow:0 3px 15px rgba(0,0,0,0.3);z-index:10000;font-family:system-ui;";
      errorEl.innerHTML = `<div style="display:flex;align-items:center;gap:10px;"><span>❌</span><span>API Key tidak ditemukan. Pastikan Anda telah mengatur API Key di Settings.</span></div>`;
      document.body.appendChild(errorEl);
      setTimeout(() => {
        errorEl.style.opacity = "0";
        errorEl.style.transition = "opacity 0.5s";
        setTimeout(() => errorEl.remove(), 500);
      }, 5000);
      throw new Error("Gemini API Key not found in localStorage");
    },

    getToken() {
      const raw = localStorage.getItem("access");
      if (!raw) throw new Error("Token akses tidak ditemukan");
      const data = JSON.parse(raw);
      if (!Array.isArray(data) || !data[0]?.token)
        throw new Error("Struktur token tidak valid");
      return data[0].token;
    },

    getQuizId() {
      return window.location.href.split("/").pop();
    },

    cleanText(html) {
      if (!html) return "";
      const div = document.createElement("div");
      div.innerHTML = html;

      // Preserve table content
      div.querySelectorAll("table").forEach((table) => {
        let text = "\n==TABLE==\n";
        table.querySelectorAll("tr").forEach((row, idx) => {
          const cells = Array.from(row.querySelectorAll("td, th"))
            .map((c) => c.textContent.trim())
            .join(" | ");
          text += cells + "\n";
          if (idx === 0 && row.querySelectorAll("th").length > 0)
            text += "-".repeat(cells.length) + "\n";
        });
        text += "==END TABLE==\n";
        const pre = document.createElement("pre");
        pre.textContent = text;
        table.parentNode.replaceChild(pre, table);
      });

      return div.innerHTML
        .replace(/<h[1-6][^>]*>(.*?)<\/h[1-6]>/gi, "\n=== $1 ===\n\n")
        .replace(/<strong>(.*?)<\/strong>/gi, "*$1*")
        .replace(/<em>(.*?)<\/em>/gi, "_$1_")
        .replace(/<\/p>/g, "\n\n")
        .replace(/<br\s*\/?>/g, "\n")
        .replace(/<ul[^>]*>/g, "\n")
        .replace(/<\/ul>/g, "\n")
        .replace(/<ol[^>]*>/g, "\n")
        .replace(/<\/ol>/g, "\n")
        .replace(/<li>/g, "• ")
        .replace(/<\/li>/g, "\n")
        .replace(/<img[^>]*alt="([^"]*)"[^>]*>/gi, "[IMG: $1]")
        .replace(/<img[^>]*>/gi, "[IMG]")
        .replace(/<[^>]*>/g, "")
        .replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/\n\s*\n\s*\n/g, "\n\n")
        .trim();
    },

    showError(message) {
      const el = document.createElement("div");
      el.style =
        "position:fixed;bottom:100px;left:50%;transform:translateX(-50%);background:#1a1a1a;color:#fff;padding:8px 16px;border-radius:50px;box-shadow:0 5px 15px rgba(0,0,0,0.4);z-index:10000;font-family:system-ui;border:1px solid #444;font-size:11px;animation:toastIn 0.3s;";
      el.innerHTML = `<div style="display:flex;align-items:center;gap:10px;"><span style="color:#f44336;">❌</span><span>${message}</span></div>`;
      document.body.appendChild(el);
      setTimeout(() => {
        el.style.opacity = "0";
        el.style.transition = "opacity 0.5s";
        setTimeout(() => el.remove(), 500);
      }, 5000);
    },

    updateQuota(headers) { window.MentariMod.gemini.updateQuota(headers); },

    parseMinutesToMs(val) { return window.MentariMod.utils.parseMinutesToMs(val); },
  };

  // ─── API SERVICE ─────────────────────────────────────────────────────────────
  const ApiService = {
    async fetchQuiz(token, quizId) {
      const res = await fetch(Config.API.QUIZ_ENDPOINT(quizId), {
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

  // ─── UI RENDERER ─────────────────────────────────────────────────────────────
  const UIRenderer = window.MentariMod.quizUiRenderer.create({
    getQuizEngine: () => QuizEngine,
    getApp: () => App,
  });

  // ─── QUIZ ENGINE ─────────────────────────────────────────────────────────────
  const QuizEngine = window.MentariMod.quizEngine.create({
    config: Config,
    utils: Utils,
    getToken,
    getQuizId,
  });

  // ─── APP ─────────────────────────────────────────────────────────────────────
    const App = {
    apiKey: null,
    token: null,
    quizId: null,
    popup: null,
    processedQuestions: new Set(),
    questionData: new Map(),
    viewMode: 2,
    allAnswered: false,
    _running: false,          // ← baru
    _pollTimer: null,         // ← baru

    renderAllQuestions() {
      const answersContainer = document.getElementById("answers-container");
      if (!answersContainer) return;

      this.questionData.forEach((data, questionId) => {
        let el = document.querySelector(`[data-question-id="${questionId}"]`);
        if (el) {
          UIRenderer.updateQuestionItem(el, data);
        }
      });
    },

    copyAllQuestions() {
      if (this.questionData.size === 0) {
        Utils.showError("Belum ada soal yang diproses.");
        return;
      }

      const lines = [];
      const sorted = Array.from(this.questionData.values()).sort(
        (a, b) => a.index - b.index,
      );

      sorted.forEach((data) => {
        lines.push(`Soal ${data.number}:`);
        lines.push(data.question);
        lines.push("");
        data.options.forEach((opt, idx) => {
          const letter = String.fromCharCode(97 + idx);
          const mark = letter === data.answer ? " ✓ (Jawaban AI)" : "";
          lines.push(`${letter}. ${opt}${mark}`);
        });
        lines.push(
          `→ Jawaban AI: ${data.answer?.toUpperCase() ?? "Tidak diketahui"}`,
        );
        lines.push("─".repeat(50));
        lines.push("");
      });

      lines.push(
        "⚠️ Catatan: Jawaban di atas dihasilkan oleh AI dan mungkin tidak selalu tepat.",
      );
      lines.push("Tetap baca soal dan verifikasi jawabannya sendiri ya!");

      const text = lines.join("\n");
      navigator.clipboard
        .writeText(text)
        .then(() => {
          const btn = document.getElementById("copy-all-questions");
          if (btn) {
            const orig = btn.innerHTML;
            btn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#4CAF50" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg> Tersalin!`;
            btn.style.color = "#4CAF50";
            btn.style.borderColor = "#4CAF50";
            setTimeout(() => {
              btn.innerHTML = orig;
              btn.style.color = "#ccc";
              btn.style.borderColor = "#444";
            }, 2000);
          }
        })
        .catch(() => Utils.showError("Gagal menyalin ke clipboard."));
    },
        async init() {
          try {
            this.token = Utils.getToken();
          } catch (err) {
            Utils.showError("Token tidak ditemukan. Login ulang ke Mentari.");
            return;
          }

          this.quizId = Utils.getQuizId();
          this.popup = UIRenderer.createPopup();

          // ─────────────────────────────────────────────
          // Tidak auto-start AI. Tampilkan standby.
          // User harus klik Play untuk memulai.
          // ─────────────────────────────────────────────
          UIRenderer.showStandby(this.popup.content, () => this.startAI());
        },

        async startAI() {
          // Guard: cegah double-start
          if (this._running) return;

          // Ambil API key — kalau belum diset, kembali ke standby
          try {
            this.apiKey = Utils.getGeminiApiKey();
          } catch (err) {
            // getGeminiApiKey sudah show toast sendiri
            UIRenderer.showStandby(this.popup.content, () => this.startAI());
            return;
          }

          this._running = true;

          // Tampilkan stop button di header
          const stopBtn = document.getElementById("stop-ai-btn");
          if (stopBtn) {
            stopBtn.style.display = "flex";
            stopBtn.style.color = "#f0ad4e";
          }

          UIRenderer.showLoading(this.popup.content);

          // Setup auto-confirm HANYA saat AI jalan
          this.setupAutoConfirm();

          // Fetch pertama
          await this.fetchAndProcess();

          // Polling
          this._pollTimer = setInterval(() => {
            if (!this._running) return;
            this.fetchAndProcess();
          }, Config.POLL_INTERVAL_MS);

          // Auto-start quiz ("Mulai Quiz" + auto-reload 50 detik)
          this.autoStartQuiz();
        },

        stopAI() {
          if (!this._running) return;
          this._running = false;

          if (this._pollTimer) {
            clearInterval(this._pollTimer);
            this._pollTimer = null;
          }

          // Sembunyikan stop button
          const stopBtn = document.getElementById("stop-ai-btn");
          if (stopBtn) stopBtn.style.display = "none";

          console.log("[Quiz Helper] AI dihentikan oleh user.");
        },

        async fetchAndProcess() {
          if (!this._running) return;                          // ← baru

          if (!this.popup?.element?.isConnected) {
            this.stopAI();                                     // ← baru: stop jika popup close
            return;
          }

          const data = await ApiService.fetchQuiz(this.token, this.quizId);

          if (!this._running) return;                          // ← baru: cek lagi setelah await

          if (!data) {
            if (!this.popup.content.querySelector("#answers-container")) {
              UIRenderer.showScanning(this.popup.content);
            }
            return;
          }
          await this.processQuiz(data);
        },
    async processQuiz(quizData) {
      const isFirstRun =
        !this.popup.content.querySelector("#answers-container");
      if (isFirstRun) UIRenderer.initAnswerContainer(this.popup.content);

      // Restore already-answered questions on re-render
      const answersContainer = document.getElementById("answers-container");
      if (!answersContainer) return; // Popup hilang dari DOM, abort

      if (!isFirstRun) {
        this.questionData.forEach((data, questionId) => {
          if (!document.querySelector(`[data-question-id="${questionId}"]`)) {
            const item = UIRenderer.createQuestionItem(
              data.index,
              questionId,
              "...",
            );
            answersContainer.appendChild(item);
            UIRenderer.updateQuestionItem(
              document.querySelector(`[data-question-id="${questionId}"]`),
              data,
            );
          }
        });
      }

      let answeredCount = 0;
      let newFound = false;
      const pending = [];

      for (let i = 0; i < quizData.data.length; i++) {
        const q = quizData.data[i];

        if (this.processedQuestions.has(q.id)) {
          if (this.questionData.get(q.id)?.answer) answeredCount++;
          continue;
        }

        newFound = true;
        this.processedQuestions.add(q.id);

        const pBar = document.getElementById("progress-bar");
        const pText = document.getElementById("progress-text");
        if (pBar)
          pBar.style.width = `${Math.round(((i + 1) / quizData.data.length) * 100)}%`;
        if (pText)
          pText.textContent = `Mencari jawaban ${i + 1} dari ${quizData.data.length}`;

        const questionItem = UIRenderer.createQuestionItem(
          i,
          q.id,
          "Mencari jawaban...",
        );
        answersContainer.appendChild(questionItem);

        const title = Utils.cleanText(q.judul || "");
        const desc = Utils.cleanText(q.deskripsi || "");
        const fullQuestion = [title, desc].filter(Boolean).join("\n\n");
        const options = (q.list_jawaban || []).map((j) =>
          Utils.cleanText(j.jawaban),
        );

        if (options.length === 0) {
          questionItem.innerHTML = `<small>${i + 1}. <span style="color:#ff6b6b;">Tidak ada pilihan</span></small>`;
          continue;
        }

        pending.push({
          question: fullQuestion,
          options,
          questionId: q.id,
          index: i,
          questionItem,
        });
      }

      // ── BATCH REQUEST: 1 request untuk semua soal sekaligus ──
      if (pending.length > 0) {
        const pText = document.getElementById("progress-text");
        const pBar = document.getElementById("progress-bar");
        if (pText)
          pText.textContent = `Memproses ${pending.length} soal dalam 1 request...`;
        if (pBar) pBar.style.width = "50%";

        const batchResults = await ApiService.askGeminiBatch(
          this.apiKey,
          pending,
        );

        if (pBar) pBar.style.width = "100%";

        batchResults.forEach((result, batchIdx) => {
          const { question, options, questionId, index, questionItem } =
            pending[batchIdx];
          const data = {
            id: questionId,
            number: index + 1,
            question,
            options,
            answer: result.letter,
            explanation: result.explanation,
            index,
          };
          this.questionData.set(questionId, data);
          UIRenderer.updateQuestionItem(questionItem, data);
          if (result.letter) answeredCount++;
        });
      }

      // Update progress
      const progressText = document.getElementById("progress-text");
      const progressBar = document.getElementById("progress-bar");
      if (!progressText || !progressBar) return; // Popup sudah ditutup

       if (answeredCount === quizData.data.length && !this.allAnswered) {
        this.allAnswered = true;
        progressText.textContent = "✅ Semua jawaban ditemukan! Mulai menjawab...";
        progressText.style.color = "#4CAF50";
        if (document.getElementById("auto-answer")?.checked) {
          setTimeout(() => {
            if (!App._running) return;   // ← baru: jangan lanjut kalau stopped
            QuizEngine.sequentiallyAnswerAllQuestions(this.questionData);
          }, 100);
        }
      } else {
        progressBar.style.width = "100%";
        const pct = Math.round((answeredCount / quizData.data.length) * 100);
        progressText.textContent = `${pct}% (${answeredCount}/${quizData.data.length}) jawaban ditemukan`;
        progressText.style.color = newFound ? "#4CAF50" : "#aaa";
      }
    },

    autoStartQuiz() {
      const SELECTOR = Config.SELECTORS.START_BUTTON;
      const tryClick = (obs) => {
        const btn = document.querySelector(SELECTOR);
        if (btn && btn.textContent.includes("Mulai Quiz")) {
          btn.click();
          obs?.disconnect();
          setTimeout(() => window.location.reload(), 50000);
          return true;
        }
        return false;
      };

      if (!tryClick(null)) {
        const obs = new MutationObserver((_, o) => tryClick(o));
        obs.observe(document.body, {
          childList: true,
          subtree: true,
          attributes: true,
          characterData: true,
        });
      }
    },

    setupAutoConfirm() {
      let clicked = false;
      const SELECTOR = Config.SELECTORS.CONFIRM_BUTTON;
      const tryClick = (obs) => {
        const btn = document.querySelector(SELECTOR)?.closest("button");
        if (btn && !clicked) {
          btn.click();
          clicked = true;
          obs?.disconnect();
        }
      };

      const obs = new MutationObserver((_, o) => tryClick(o));
      obs.observe(document.body, { childList: true, subtree: true });
      tryClick(null);
    },
  };

  // ─── BOOTSTRAP ───────────────────────────────────────────────────────────────
  try {
    await App.init();
  } catch (error) {
    Utils.showError(error.message);
  }
})();

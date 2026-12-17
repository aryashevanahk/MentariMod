(function () {
  window.MentariMod = window.MentariMod || {};

  // Popup dan tampilan quiz helper. Dependensi disuntikkan dari
  // quizHelper.js; getter dipakai karena QuizEngine dan App
  // didefinisikan belakangan di quizHelper.js.
  window.MentariMod.quizUiRenderer = {
    create({ getQuizEngine, getApp }) {
      return {
      popup: null,
      content: null,

      createPopup() {
        const popup = document.createElement("div");
        popup.style =
          "position:fixed;z-index:10000;min-width:300px;max-width:450px;width:auto;top:20px;right:20px;background:#1e1e1e;color:#fff;border-radius:8px;box-shadow:0 4px 12px rgba(0,0,0,0.5);font-family:system-ui;font-size:13px;border:1px solid #333;overflow:hidden;";

        const header = document.createElement("div");
        header.style =
          "padding:10px 14px;background:#2a2a2a;color:#fff;cursor:move;user-select:none;display:flex;justify-content:space-between;align-items:center;font-weight:500;border-bottom:1px solid #333;";
        header.innerHTML = `
          <div>Quiz Helper</div>
          <div style="display:flex;gap:8px;">
            <button id="stop-ai-btn" style="display:none;background:none;border:none;color:#f0ad4e;cursor:pointer;padding:0;width:24px;height:24px;display:none;align-items:center;justify-content:center;transition:color 0.2s;" title="Hentikan AI">⏸</button>
            <button id="toggle-popup" style="background:none;border:none;color:#999;cursor:pointer;padding:0;width:24px;height:24px;display:flex;align-items:center;justify-content:center;font-size:16px;transition:color 0.2s;">−</button>
            <button id="close-popup" style="background:none;border:none;color:#999;cursor:pointer;padding:0;width:24px;height:24px;display:flex;align-items:center;justify-content:center;font-size:16px;transition:color 0.2s;">×</button>
          </div>
        `;

        const content = document.createElement("div");
        content.id = "popup-content";
        content.style = "padding:12px;max-height:500px;overflow-y:auto;";

        // Hover & scrollbar styles
        const style = document.createElement("style");
        style.textContent = `
          #toggle-popup:hover, #close-popup:hover { color: #fff !important; }
          .q-tooltip { background: #1e1e1e !important; border-color: #444 !important; }
          ::-webkit-scrollbar { width: 2px; height: 2px; }
          ::-webkit-scrollbar-track { background: transparent; }
          ::-webkit-scrollbar-thumb { background: rgba(76,175,80,0.2); border-radius: 10px; }
          ::-webkit-scrollbar-thumb:hover { background: rgba(76,175,80,0.5); }
          .mode-btn { padding: 4px 8px; border-radius: 4px; border: 1px solid #444; background: #2a2a2a; color: #888; font-size: 10px; cursor: pointer; transition: all 0.2s; }
          .mode-btn.active { background: rgba(76,175,80,0.2); border-color: #4CAF50; color: #4CAF50; font-weight: bold; }
        `;
        document.head.appendChild(style);

        popup.appendChild(header);
        popup.appendChild(content);
        document.body.appendChild(popup);

        this._makeDraggable(popup, header);
        this._initToggle(popup, content);
        this.popup = popup;
        this.content = content;
        return { element: popup, content, remove: () => popup.remove() };
      },

      _makeDraggable(popup, handle) {
        let dragging = false,
          ox,
          oy;
        handle.addEventListener("mousedown", (e) => {
          dragging = true;
          ox = e.clientX - popup.getBoundingClientRect().left;
          oy = e.clientY - popup.getBoundingClientRect().top;
        });
        document.addEventListener("mousemove", (e) => {
          if (!dragging) return;
          popup.style.left = e.clientX - ox + "px";
          popup.style.top = e.clientY - oy + "px";
          popup.style.right = "auto";
        });
        document.addEventListener("mouseup", () => (dragging = false));
      },

          _initToggle(popup, content) {
            let open = true;
            document.getElementById("toggle-popup").addEventListener("click", () => {
              open = !open;
              content.style.display = open ? "block" : "none";
              popup.style.height = open ? "auto" : undefined;
              document.getElementById("toggle-popup").textContent = open ? "−" : "+";
            });
            document
              .getElementById("close-popup")
              .addEventListener("click", () => {
                getApp().stopAI();
                popup.remove();
              });

            // NEW: Stop AI button
            const stopBtn = document.getElementById("stop-ai-btn");
            if (stopBtn) {
              stopBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                getApp().stopAI();
                UIRenderer.showStandby(getApp().popup.content, () => getApp().startAI());
              });
            }
          },

          showStandby(content, onStart) {
            content.innerHTML = `
              <div style="text-align:center;padding:20px 16px;">
                <div style="width:64px;height:64px;margin:0 auto 16px;background:linear-gradient(135deg,#4CAF50,#2E7D32);border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 16px rgba(76,175,80,0.3);">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 2v8M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h8M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
                  </svg>
                </div>
                <div style="font-size:15px;font-weight:600;color:#4CAF50;margin-bottom:6px;">AI Quiz Helper</div>
                <div style="color:#999;font-size:12px;line-height:1.6;margin-bottom:18px;">
                  AI dalam mode siaga. Klik tombol di bawah untuk memulai analisis soal &amp; pengisian otomatis.
                </div>

                <div style="background:rgba(240,173,78,0.08);border:1px solid rgba(240,173,78,0.25);border-radius:6px;padding:8px 10px;margin-bottom:16px;font-size:11px;color:#f0ad4e;line-height:1.5;text-align:left;">
                  ⚠️ <strong>Perhatian:</strong> Memulai AI akan menggunakan kuota Gemini API Anda.
                </div>

                <button id="ai-start-btn" style="width:100%;padding:12px;background:#4CAF50;color:#fff;border:none;border-radius:8px;font-size:13px;font-weight:600;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;transition:all 0.2s;box-shadow:0 2px 8px rgba(76,175,80,0.3);">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                  Mulai AI Quiz Helper
                </button>

                <div style="margin-top:14px;padding-top:14px;border-top:1px solid #333;font-size:10px;color:#666;line-height:1.6;text-align:left;">
                  💡 <strong>Tips:</strong> Untuk hanya menyalin soal tanpa AI, gunakan tombol biru <strong>copy</strong> di pojok kanan bawah halaman.
                </div>
              </div>
            `;

            const startBtn = content.querySelector("#ai-start-btn");
            if (startBtn) {
              startBtn.addEventListener("click", () => {
                if (startBtn.disabled) return;
                startBtn.disabled = true;
                startBtn.style.opacity = "0.6";
                startBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="animation: mentari-spin 1s linear infinite;"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg> Memulai...`;
                onStart();
              });
              startBtn.addEventListener("mouseenter", () => {
                if (!startBtn.disabled) startBtn.style.background = "#43A047";
              });
              startBtn.addEventListener("mouseleave", () => {
                if (!startBtn.disabled) startBtn.style.background = "#4CAF50";
              });
            }
          },

      showLoading(content) {
        content.innerHTML = `
          <div style="text-align:center;padding:20px;">
            <div style="width:60px;height:60px;margin:0 auto 15px;background:#2a2a2a;border-radius:50%;display:flex;align-items:center;justify-content:center;border:2px solid #333;">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#4CAF50" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 2v8M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h8M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
              </svg>
            </div>
            <div style="font-size:16px;font-weight:500;color:#4CAF50;margin-bottom:8px;">Memuat Quiz</div>
            <div style="color:#999;font-size:13px;">Mohon tunggu sebentar...</div>
            <div style="width:100%;height:4px;background:#2a2a2a;border-radius:2px;overflow:hidden;margin-top:12px;position:relative;">
              <div style="position:absolute;top:0;left:0;width:30%;height:100%;background:#4CAF50;animation:quiz-pulse 1.5s ease-in-out infinite;"></div>
            </div>
            <style>@keyframes quiz-pulse { 0% { transform: translateX(-100%); } 100% { transform: translateX(400%); } }</style>
          </div>`;
      },

      showScanning(content) {
        content.innerHTML = `
          <div style="text-align:center;padding:20px;">
            <div style="font-size:16px;font-weight:500;color:#4CAF50;margin-bottom:8px;">Memeriksa Quiz...</div>
            <div style="color:#999;font-size:13px;">Mencari tombol "Mulai Quiz"</div>
            <div style="width:100%;height:4px;background:#2a2a2a;border-radius:2px;overflow:hidden;margin-top:12px;position:relative;">
              <div style="position:absolute;top:0;left:0;width:30%;height:100%;background:#4CAF50;animation:quiz-pulse 0.8s ease-in-out infinite;"></div>
            </div>
          </div>`;
      },

      initAnswerContainer(content) {
        content.innerHTML = `
          <div style="margin-bottom:10px;">
            <div id="progress-text" style="font-size:12px;margin-bottom:6px;color:#999;font-weight:500;">Mencari jawaban...</div>
            <div style="width:100%;height:4px;background-color:#2a2a2a;border-radius:2px;overflow:hidden;">
              <div id="progress-bar" style="height:100%;width:0%;background-color:#4CAF50;transition:width 0.2s ease;"></div>
            </div>
          </div>

          <!-- Disclaimer -->
          <div style="background:rgba(240,173,78,0.08);border:1px solid rgba(240,173,78,0.25);border-radius:6px;padding:8px 10px;margin-bottom:10px;font-size:11px;color:#f0ad4e;line-height:1.5;">
            ⚠️ <strong>Catatan:</strong> Jawaban AI bisa saja kurang tepat. Gunakan sebagai referensi, bukan patokan utama — tetap baca soal dan cek jawabannya sendiri ya!
          </div>

          <!-- Tombol Copy All -->
          <div style="display:flex;gap:6px;margin-bottom:10px;">
            <button id="copy-all-questions" style="flex:1;padding:7px;background:#2a2a2a;border:1px solid #444;border-radius:6px;color:#ccc;font-size:11px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;transition:background 0.2s;">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
              Salin
            </button>
          
            <div style="display:flex;gap:2px;background:#2a2a2a;padding:2px;border-radius:6px;border:1px solid #444;">
              <button class="mode-btn ${getApp().viewMode === 1 ? "active" : ""}" data-mode="1" title="Mode Ringkas">R</button>
              <button class="mode-btn ${getApp().viewMode === 2 ? "active" : ""}" data-mode="2" title="Mode Standar">S</button>
              <button class="mode-btn ${getApp().viewMode === 3 ? "active" : ""}" data-mode="3" title="Mode Detail">D</button>
            </div>
          </div>

          <div id="answers-container" style="max-height:420px;overflow-y:auto;padding-right:4px;"></div>
          <div style="display:none;justify-content:space-between;margin-top:10px;">
            <label style="display:flex;align-items:center;font-size:12px;color:#999;"><input type="checkbox" id="auto-answer" checked style="margin-right:5px;"> Auto-jawab</label>
            <label style="display:flex;align-items:center;font-size:12px;color:#999;"><input type="checkbox" id="auto-next" checked style="margin-right:5px;"> Auto-next</label>
          </div>`;

        // Event Copy All
        document
          .getElementById("copy-all-questions")
          .addEventListener("click", () => getApp().copyAllQuestions());

        // Event Switch Mode
        content.querySelectorAll(".mode-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            const mode = parseInt(btn.dataset.mode);
            if (getApp().viewMode === mode) return;
            getApp().viewMode = mode;

            // Toggle active class
            content
              .querySelectorAll(".mode-btn")
              .forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");

            // Re-render all questions
            getApp().renderAllQuestions();
          });
        });
      },

      createQuestionItem(index, questionId, statusHtml) {
        const el = document.createElement("div");
        el.dataset.questionId = questionId;
        el.style =
          "padding:8px 12px;margin-bottom:8px;border-radius:6px;background-color:#2a2a2a;position:relative;border-left:3px solid #333;transition:all 0.2s ease;";
        el.innerHTML = `<small>${index + 1}. <span style="color:#ffcc5c;">${statusHtml}</span></small>`;
        return el;
      },

      updateQuestionItem(element, data) {
        const { answer, number, options, question, explanation, index } = data;
        const viewMode = getApp().viewMode;

        if (answer) {
          const answerIndex = answer.charCodeAt(0) - 97;
          const answerText = options[answerIndex] || "";

          element.style.borderLeftColor = "#4CAF50";
          element.style.padding = viewMode === 1 ? "6px 12px" : "10px 12px";

          let html = "";

          if (viewMode === 1) {
            // MODE 1: Ringkas (Nomor, Jawaban, Tombol Set)
            html = `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <div style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;">
                  <span style="color:#888;margin-right:4px;">${number}.</span>
                  <span style="background:#4CAF50;color:#fff;font-size:10px;font-weight:700;padding:1px 6px;border-radius:4px;margin-right:6px;">${answer.toUpperCase()}</span>
                  <span style="color:#ddd;">${answerText}</span>
                </div>
                <button class="apply-answer" data-index="${index}" data-letter="${answer}" style="padding:2px 8px;background:#4CAF50;border:none;border-radius:4px;color:white;font-size:9px;cursor:pointer;">Set</button>
              </div>`;
          } else {
            // MODE 2 & 3: Standar / Detail
            html = `
              <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px;">
                <div style="flex:1;">
                  <span style="font-size:11px;color:#4CAF50;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;">Soal ${number}</span>
                  <span style="margin-left:8px;background:#4CAF50;color:#fff;font-size:11px;font-weight:700;padding:1px 7px;border-radius:10px;">${answer.toUpperCase()}</span>
                </div>
                <div style="display:flex;gap:5px;flex-shrink:0;">
                  <button class="apply-answer" data-index="${index}" data-letter="${answer}" title="Pilih jawaban ini" style="padding:3px 8px;background:#4CAF50;border:none;border-radius:4px;color:white;font-size:10px;cursor:pointer;">Pilih</button>
                  <div class="info-button" title="Lihat penjelasan AI" style="width:22px;height:22px;border-radius:50%;background:#333;color:#aaa;display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:11px;font-weight:700;transition:all 0.2s;">i</div>
                </div>
              </div>

              <div style="font-size:12px;color:#ddd;line-height:1.5;margin-bottom:8px;white-space:pre-wrap;word-break:break-word;">${question.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</div>

              <div style="display:flex;flex-direction:column;gap:4px;margin-bottom:${viewMode === 3 ? "10px" : "0"};">
                ${options
                  .map((opt, idx) => {
                    const letter = String.fromCharCode(97 + idx);
                    const isAnswer = letter === answer;
                    return `<div style="display:flex;align-items:flex-start;gap:6px;padding:4px 7px;border-radius:5px;font-size:11px;background:${isAnswer ? "rgba(76,175,80,0.12)" : "rgba(255,255,255,0.03)"};border:1px solid ${isAnswer ? "rgba(76,175,80,0.3)" : "rgba(255,255,255,0.05)"};">
                    <span style="font-weight:700;color:${isAnswer ? "#4CAF50" : "#777"};flex-shrink:0;min-width:14px;">${letter}.</span>
                    <span style="color:${isAnswer ? "#c8f0c9" : "#aaa"};line-height:1.4;">${opt.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</span>
                  </div>`;
                  })
                  .join("")}
              </div>`;

            if (viewMode === 3) {
              html += `
                <div style="padding:8px 10px;background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.05);border-radius:6px;font-size:11px;color:#999;line-height:1.5;">
                  <div style="font-weight:600;color:#4CAF50;margin-bottom:4px;font-size:10px;display:flex;align-items:center;gap:4px;">
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>
                    PENJELASAN AI
                  </div>
                  ${explanation.replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>")}
                </div>`;
            }
          }

          element.innerHTML = html;

          element.querySelector(".apply-answer").addEventListener("click", () => {
            if (
              getQuizEngine().selectRadioAnswer(index, answer) &&
              document.getElementById("auto-next")?.checked
            ) {
              setTimeout(() => getQuizEngine().clickNextButton(), 500);
            }
          });

          const infoBtn = element.querySelector(".info-button");
          if (infoBtn) {
            infoBtn.addEventListener("mouseenter", () => {
              infoBtn.style.backgroundColor = "#4CAF50";
              infoBtn.style.color = "#fff";
              const tooltip = document.createElement("div");
              tooltip.className = "q-tooltip explanation-tooltip";
              tooltip.style =
                "position:fixed;width:320px;padding:12px;background:#1e1e1e;border:1px solid #444;border-radius:8px;box-shadow:0 4px 16px rgba(0,0,0,0.5);z-index:10001;font-size:12px;white-space:pre-wrap;max-height:350px;overflow-y:auto;line-height:1.5;";
              tooltip.innerHTML = `
                <div style="font-weight:600;color:#4CAF50;margin-bottom:6px;">💡 Penjelasan AI:</div>
                <div style="color:#ccc;">${explanation.replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>")}</div>
                <div style="margin-top:8px;padding-top:8px;border-top:1px solid #333;font-size:10px;color:#666;">⚠️ Jawaban AI mungkin tidak selalu tepat.</div>`;
              document.body.appendChild(tooltip);

              const btnRect = infoBtn.getBoundingClientRect();
              tooltip.style.top =
                Math.min(btnRect.bottom + 6, window.innerHeight - 360) + "px";
              tooltip.style.left =
                Math.max(
                  10,
                  Math.min(btnRect.left - 280, window.innerWidth - 340),
                ) + "px";
            });
            infoBtn.addEventListener("mouseleave", () => {
              infoBtn.style.backgroundColor = "#333";
              infoBtn.style.color = "#aaa";
              document.querySelector(".explanation-tooltip")?.remove();
            });
          }
        } else {
          element.style.borderLeftColor = "#f44336";
          element.innerHTML = `<div style="color:#fff;font-size:12px;padding:4px 0;">${number}. <span style="color:#f44336;font-weight:500;">Gagal mendapatkan jawaban</span></div>`;
        }
      },
      };
    },
  };
})();

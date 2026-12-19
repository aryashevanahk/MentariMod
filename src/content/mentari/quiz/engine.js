(function () {
  window.MentariMod = window.MentariMod || {};

  // Mesin pengerjaan quiz: memilih jawaban, navigasi soal,
  // dan menyelesaikan quiz. Dependensi disuntikkan dari quizHelper.js.
  window.MentariMod.quizEngine = {
    create({ config, utils, getApp }) {
      return {
      selectRadioAnswer(questionIndex, answerLetter) {
        const answerIndex = answerLetter.charCodeAt(0) - 97;
        const selectors = [
          `.MuiStack-root.css-1kic1uf .MuiFormControlLabel-root:nth-child(${answerIndex + 1}) .MuiRadio-root`,
          `input[type="radio"][name="jawaban[${questionIndex}]"][value="${answerIndex}"]`,
          `input[type="radio"][name="soal_${questionIndex + 1}"][value="${answerIndex}"]`,
          `input[type="radio"][value="${answerIndex}"][data-question-id="${questionIndex + 1}"]`,
          `.question-container:nth-child(${questionIndex + 1}) input[type="radio"]:nth-child(${answerIndex + 1})`,
          `#question-${questionIndex + 1} input[type="radio"][value="${answerIndex}"]`,
          `form .MuiRadio-root:nth-of-type(${answerIndex + 1})`,
          `.css-1675apn .MuiFormControlLabel-root:nth-child(${answerIndex + 1}) input`,
          `[name^="jawaban"][value="${answerIndex}"]`,
        ];

        for (const sel of selectors) {
          try {
            const radio = document.querySelector(sel);
            if (radio) {
              radio.checked = true;
              radio.dispatchEvent(new Event("change", { bubbles: true }));
              radio.dispatchEvent(
                new MouseEvent("click", {
                  bubbles: true,
                  cancelable: true,
                  view: window,
                }),
              );
              return true;
            }
          } catch (_) {}
        }
        return false;
      },

      clickNextButton() {
        const nextSelectors = [
          'button:has(svg[data-testid="KeyboardTabIcon"])',
          'button.MuiButton-contained:has(span:contains("Next"))',
          'button.MuiButton-contained:has(span:contains("Selanjutnya"))',
          "button.next-button",
          'button[type="submit"]',
          'input[type="button"][value="Next"]',
          "button.btn-primary:not(:disabled)",
          "button.css-1hw9j7s",
          '[aria-label="next"]',
        ];

        for (const sel of nextSelectors) {
          try {
            const buttons = document.querySelectorAll(sel);
            for (const btn of buttons) {
              if (btn && !btn.disabled && btn.offsetParent !== null) {
                btn.click();
                return true;
              }
            }
          } catch (_) {}
        }

        // Ketika tidak ada lagi tombol next, trigger penyelesaian quiz
        this.triggerEndQuiz();
        return false;
      },

      isEndingQuiz: false,

      async triggerEndQuiz() {
        if (this.isEndingQuiz) return;
        if (getApp()._running === false) return;                    // ← baru
        this.isEndingQuiz = true;

        const quizId = utils.getQuizId();
        const delaySetting = localStorage.getItem("mentari_quiz_delay") || "0";
        const delayMs = utils.parseMinutesToMs(delaySetting);

        const progressText = document.getElementById("progress-text");
        const progressBar = document.getElementById("progress-bar");

        if (delayMs > 0) {
          if (progressBar) progressBar.style.width = "100%";
          let remaining = Math.ceil(delayMs / 1000);
          while (remaining > 0) {
            const m = Math.floor(remaining / 60);
            const s = remaining % 60;
            const formatted = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
            if (progressText) {
              progressText.textContent = `⏱️ Menunggu ${formatted} sebelum menyelesaikan quiz...`;
              progressText.style.color = "#f0872d";
            }
            await new Promise((r) => setTimeout(r, 1000));
            remaining--;
          }
        }

        if (progressText) {
          progressText.textContent = "🚀 Menyelesaikan quiz...";
          progressText.style.color = "#38bdf8";
        }

        try {
          const token = utils.getToken();
          const res = await fetch(`${config.API.BASE_URL}/quiz/end`, {
            method: "PUT",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              id_trx_course_sub_section: quizId,
            }),
          });

          if (res.ok) {
            if (progressText) {
              progressText.textContent =
                "🎉 Quiz Berhasil Diselesaikan!";
              progressText.style.color = "#4CAF50";
            }
            setTimeout(() => location.reload(), 2000);
          } else {
            throw new Error(`HTTP ${res.status}`);
          }
        } catch (err) {
          if (progressText) {
            progressText.textContent = `❌ Gagal menyelesaikan quiz: ${err.message}`;
            progressText.style.color = "#f44336";
          }
        }
      },

      _watchConfirmDialog() {
        setTimeout(() => {
          const selector = config.SELECTORS.CONFIRM_BUTTON;
          const check = () => document.querySelector(selector)?.closest("button");

          const obs = new MutationObserver((_, o) => {
            const btn = check();
            if (btn) {
              btn.click();
              o.disconnect();
            }
          });
          obs.observe(document.body, { childList: true, subtree: true });
          const btn = check();
          if (btn) {
            btn.click();
            obs.disconnect();
          }
        }, 500);
      },

      sequentiallyAnswerAllQuestions(questionData) {
        if (!document.getElementById("auto-answer")?.checked) return;
        const questions = Array.from(questionData.values()).sort(
          (a, b) => a.index - b.index,
        );
        let i = 0,
          noNextCount = 0;

        const processNext = () => {
          if (getApp()._running === false) {                        // ← baru
            console.log("[Quiz Helper] Sequentially answer stopped by user");
            return;
          }
          if (i >= questions.length) {
            this.triggerEndQuiz();
            return;
          }
          const q = questions[i];
          const selected = this.selectRadioAnswer(q.index, q.answer);
          if (selected) {
            if (document.getElementById("auto-next")?.checked) {
              setTimeout(() => {
                if (!getApp()._running) return;                     // ← baru
                if (this.clickNextButton()) {
                  noNextCount = 0;
                  i++;
                  setTimeout(processNext, 100);
                } else {
                  noNextCount++;
                  if (noNextCount >= 2) {
                    this.triggerEndQuiz();
                  } else setTimeout(processNext, 100);
                }
              }, 100);
            } else {
              i++;
              setTimeout(processNext, 100);
            }
          } else {
            setTimeout(processNext, 100);
          }
        };

        processNext();
      },
      };
    },
  };
})();

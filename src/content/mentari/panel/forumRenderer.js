(function () {
  window.MentariMod = window.MentariMod || {};

  // Renderer tab Forum panel MENTARI. Dependensi panel disuntikkan
  // dari panel.js; getApp dipakai karena App didefinisikan belakangan.
  window.MentariMod.panelForumRenderer = {
    create({ config, state, utils, apiService, getApp, formatQuestionsForCopy }) {
      return {
      render(data) {
        const el = document.getElementById("forum-tab-tab");
        if (!el) return;

        let html = `
          <div style="margin-bottom:14px;">
            <a href="https://my.unpam.ac.id/presensi/" target="_blank" style="
              display:flex; align-items:center; gap:12px;
              padding:12px 14px;
              background: rgba(0, 165, 80, 0.08);
              border: 1px solid rgba(0, 165, 80, 0.2);
              border-radius:10px;
              text-decoration:none;
              transition: background 0.2s, border-color 0.2s;
            " onmouseover="this.style.background='rgba(0,165,80,0.14)'; this.style.borderColor='rgba(0,165,80,0.35)'"
               onmouseout="this.style.background='rgba(0,165,80,0.08)'; this.style.borderColor='rgba(0,165,80,0.2)'">
              <div style="width:36px; height:36px; flex-shrink:0; background:rgba(0,165,80,0.15); border-radius:8px; display:flex; align-items:center; justify-content:center; color:#00a550;">
                <span class="ms" style="font-size:20px;">fact_check</span>
              </div>
              <div style="flex:1; min-width:0;">
                <div style="font-size:12px; font-weight:700; color:#00a550; margin-bottom:2px;">Halaman Presensi Mahasiswa</div>
                <div style="font-size:10px; color:#00a550; opacity:0.65; display:flex; align-items:center; gap:4px;">
                  <span class="ms" style="font-size:11px;">link</span> my.unpam.ac.id/presensi
                </div>
              </div>
              <span class="ms" style="font-size:16px; color:#00a550; opacity:0.5; flex-shrink:0;">open_in_new</span>
            </a>
          </div>
        `;

        if (!data.length) {
          html += `
            <div class="empty-state">
              <div class="empty-icon"><span class="ms" style="font-size:40px;">cloud_sync</span></div>
              <div class="empty-title">Data Kosong</div>
              <div class="empty-desc">Pilih mata kuliah di Mentari agar data forum muncul di sini.</div>
            </div>
          `;
        } else {
          const sortedData = [...data].sort((a, b) => {
            const days = [
              "Minggu",
              "Senin",
              "Selasa",
              "Rabu",
              "Kamis",
              "Jumat",
              "Sabtu",
            ];
            const getDay = (name) => {
              const m = name.match(/\(([^)]+)\)/);
              return m ? days.indexOf(m[1]) : 7;
            };
            return getDay(a.coursename) - getDay(b.coursename);
          });

          const coursesHtml = sortedData
            .map((course) => this.renderCourse(course))
            .join("");

          if (!coursesHtml.trim()) {
            html += `
              <div class="empty-state">
                <div class="empty-icon" style="color: #79bb7c; background: rgba(121, 187, 124, 0.05); border-color: rgba(121, 187, 124, 0.1);">
                  <span class="ms" style="font-size:40px;">task_alt</span>
                </div>
                <div class="empty-title">Semua Beres!</div>
                <div class="empty-desc">Hore! Tidak ada forum diskusi yang perlu dikerjakan saat ini. Istirahatlah sejenak.</div>
              </div>
            `;
          } else {
            html += coursesHtml;
          }
        }

        el.innerHTML = html;
        this.initInteractions(data);
        this.updateForumBadge();
      },

      updateForumBadge() {
        const badge = document.getElementById("forum-tab-badge");
        const forum = document.getElementById("forum-tab-tab");
        if (!badge || !forum) return;

        const incompleteMeetings = Array.from(
          forum.querySelectorAll(".section-card"),
        ).filter((section) => section.querySelector(".status-todo"));

        const count = incompleteMeetings.length;
        badge.textContent = count ? String(count) : "";
        badge.style.display = count ? "inline-flex" : "none";
      },

      renderCourse(c) {
        const allSections = c.data || [];
        let lastCompletedSort = 0;
        let maxSort = 0;

        allSections.forEach((s, idx) => {
          const sortVal = typeof s.sort === "number" ? s.sort : idx + 1;
          if (sortVal > maxSort) maxSort = sortVal;

          const hasCompletedKuisioner = (s.sub_section || []).some(
            (i) =>
              (i.kode_template === "KUESIONER" || i.tipe === "QUESIONER") &&
              i.completion === true,
          );
          if (hasCompletedKuisioner && sortVal > lastCompletedSort) {
            lastCompletedSort = sortVal;
          }
        });

        const totalSorts = maxSort || allSections.length || 0;
        const progressPercent =
          totalSorts > 0 ? Math.round((lastCompletedSort / totalSorts) * 100) : 0;

        const sections = allSections.filter((s) => {
          if (!s.sub_section) return false;
          const forum = s.sub_section.find(
            (i) => i.kode_template === "FORUM_DISKUSI" && i.id,
          );
          const kuesioner = s.sub_section.find(
            (i) => i.kode_template === "KUESIONER" || i.tipe === "QUESIONER",
          );
          if (!forum && !kuesioner) return false;
          if (kuesioner?.completion === true) return false;
          if (forum?.warningAlert?.includes("Soal forum diskusi belum tersedia"))
            return false;
          const postTest = s.sub_section.find(
            (i) => i.kode_template === "POST_TEST",
          );
          if (
            forum &&
            forum.completion === true &&
            !kuesioner &&
            (!postTest || postTest.completion === true || !postTest.id)
          )
            return false;
          return true;
        });

        // Parse coursename details (e.g. "[2] STATISTIK NON PARAMETRIK # 05MATP002 (Senin) [P-1]")
        const rawName = c.coursename || "";
        const sksMatch = rawName.match(/^\[(\d+)\]/);
        const sks = sksMatch ? sksMatch[1] : null;

        const hariMatch = rawName.match(/\(([^)]+)\)/);
        const hari = hariMatch ? hariMatch[1] : null;

        const kelasMatch = rawName.match(/#\s*([^\s(]+)/);
        const kelas = kelasMatch ? kelasMatch[1] : null;

        let courseTitle = rawName
          .split("#")[0]
          .replace(/^\[\d+\]\s*/, "")
          .replace(/\([^)]+\)/g, "")
          .replace(/\[[^\]]+\]/g, "")
          .trim();

        if (!courseTitle) courseTitle = rawName;

        const validSectionsHtml = sections
          .map((s, idx) => this.renderSection(s, c, idx))
          .filter((html) => html && html.trim() !== "")
          .join("");

        if (!validSectionsHtml.trim()) return "";

        return `
          <div class="course-card" style="margin-bottom: 14px;">
            <div class="course-card-header" style="padding: 12px 14px; display: flex; flex-direction: column; gap: 8px;">
              <div style="display: flex; flex-direction: row; justify-content: space-between; align-items: flex-start; gap: 10px; width: 100%;">
                <div style="flex: 1; display: flex; flex-direction: column; gap: 4px;">
                  <p class="course-title" style="margin: 0; font-weight: 700; font-size: 0.95rem; line-height: 1.35;">${courseTitle}</p>
                  <div style="display: flex; flex-direction: row; align-items: center; gap: 6px; flex-wrap: wrap;">
                    ${sks ? `<span class="course-chip course-chip-sks" style="display: inline-flex; align-items: center; gap: 4px; padding: 2px 7px; border-radius: 6px; font-size: 0.7rem; font-weight: 400;"><span class="ms" style="font-size:11px;">auto_stories</span> ${sks} SKS</span>` : ""}
                    ${hari ? `<span class="course-chip course-chip-day" style="display: inline-flex; align-items: center; gap: 4px; padding: 2px 7px; border-radius: 6px; font-size: 0.7rem; font-weight: 400;"><span class="ms" style="font-size:11px;">calendar_month</span> ${hari}</span>` : ""}
                    ${kelas ? `<span class="course-chip course-chip-class" style="display: inline-flex; align-items: center; gap: 4px; padding: 2px 7px; border-radius: 6px; font-size: 0.7rem; font-weight: 400;"><span class="ms" style="font-size:11px;">school</span> Kelas ${kelas}</span>` : ""}
                  </div>
                  <span class="course-code" style="opacity: 0.5; font-size: 0.68rem; margin-top: 1px;">Kode Course: ${c.kode_course}</span>
                </div>
                <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 2px; flex-shrink: 0;">
                  <span class="course-progress-value" style="font-size: 0.9rem; font-weight: 800; font-family: monospace;">${progressPercent}%</span>
                  <span class="course-progress-label" style="font-size: 0.68rem; opacity: 0.6;">Pertemuan ${lastCompletedSort} / ${totalSorts}</span>
                </div>
              </div>
              <div style="width: 100%; display: flex; flex-direction: column; gap: 4px;">
                <div class="course-progress-track">
                  <div class="course-progress-bar" style="width: ${progressPercent}%;"></div>
                </div>
              </div>
            </div>
            <div class="course-card-body" style="padding: 10px; padding-bottom: 0px; border-top: 1px solid rgba(255,255,255,0.05); width: 100%; box-sizing: border-box;">
              ${validSectionsHtml}
            </div>
          </div>
        `;
      },

      renderSection(s, c, idx) {
        const itemsHtml = (s.sub_section || [])
          .map((item) => this.renderItem(item, s, c))
          .filter((html) => html && html.trim() !== "")
          .join("");

        if (!itemsHtml.trim()) return "";

        const sectionId = `sect-${c.kode_course}-${idx}`;
        const sectionUrl = `https://mentari.unpam.ac.id/u-courses/${c.kode_course}?accord_pertemuan=${s.kode_section}`;
        return `
          <div class="section-card">
            <div class="section-header" data-target="${sectionId}">
              <div class="section-header-left">
                <div class="section-header-icon"><span class="ms">import_contacts</span></div>
                <h3>${s.nama_section}</h3>
              </div>
              <div style="display: flex; align-items: center; gap: 8px;">
                <span class="section-toggle"><span class="ms">expand_more</span></span>
              </div>
            </div>
            <div class="section-content" id="${sectionId}">
              <a href="${sectionUrl}" class="item-row" style="background: rgba(240,135,45,0.06); border-color: rgba(240,135,45,0.2);" onclick="event.stopPropagation()">
                <div class="item-icon" style="background: rgba(240,135,45,0.15); color: #f0872d;">
                  <span class="ms">folder_open</span>
                </div>
                <div class="item-info">
                  <span class="item-title" style="color: #f0872d;">Buka Pertemuan</span>
                  <div class="item-meta"><span>Buka langsung di Mentari UNPAM</span></div>
                </div>
                <span class="ms" style="opacity:0.6; font-size:14px; flex-shrink:0; color:#f0872d;">chevron_right</span>
              </a>
              ${itemsHtml}
            </div>
          </div>
        `;
      },

      renderItem(i, s, c) {
        const isQuiz = ["PRE_TEST", "POST_TEST"].includes(i.kode_template);
        const isForum = i.kode_template === "FORUM_DISKUSI";
        const isMaterial = [
          "BUKU_ISBN",
          "VIDEO_AJAR",
          "POWER_POINT",
          "ARTIKEL_RISET",
          "MATERI_LAINNYA",
        ].includes(i.kode_template);
        const isKuesioner =
          i.kode_template === "KUESIONER" || i.tipe === "QUESIONER";
        const isTugas = i.kode_template === "PENUGASAN_TERSTRUKTUR";

        if (isMaterial && !i.link && !i.file) return "";
        if (isTugas && !i.link && !i.file) return ""; // Sembunyikan tugas kosong
        if (!isQuiz && !isForum && !isMaterial && !isKuesioner && !isTugas)
          return "";

        // cardUrl: klik seluruh card -> halaman "overview" item
        // actionUrl: klik tombol aksi -> halaman spesifik / langsung action
        let cardUrl = "#";
        let actionUrl = "#";
        let iconClass = "icon-material";
        let icon = "fa-file";
        let actionLabel = "Buka";
        let actionIcon = "fa-up-right-from-square";

        if (isQuiz) {
          cardUrl = i.id
            ? `https://mentari.unpam.ac.id/u-courses/${c.kode_course}/quiz/${i.id}`
            : "#";
          actionUrl = i.id
            ? `https://mentari.unpam.ac.id/u-courses/${c.kode_course}/exam/${i.id}`
            : "#";
          iconClass = "icon-quiz";
          icon = "checklist";
          actionLabel = "Mulai Quiz";
          actionIcon = "play_arrow";
        } else if (isForum) {
          cardUrl = i.id
            ? `https://mentari.unpam.ac.id/u-courses/${c.kode_course}/forum/${i.id}`
            : "#";
          actionUrl = cardUrl;
          iconClass = "icon-forum";
          icon = "forum";
          actionLabel = "Buka Forum";
          actionIcon = "open_in_new";
        } else if (isMaterial) {
          // Card -> halaman kursus, Action -> link/download langsung
          cardUrl = `https://mentari.unpam.ac.id/u-courses/${c.kode_course}`;
          if (i.link) {
            actionUrl = i.link;
            actionLabel = "Buka Link";
            actionIcon = "open_in_new";
          } else if (i.file) {
            actionUrl = `https://mentari.unpam.ac.id/api/file/${i.file}`;
            actionLabel = "Download";
            actionIcon = "download";
          }
          icon = this.getMaterialIcon(i.kode_template);
        } else if (isKuesioner) {
          actionUrl = "#";
          iconClass = "icon-quiz";
          icon = "bar_chart";
          actionLabel = "Isi Kuesioner";
          actionIcon = "play_arrow";
        } else if (isTugas) {
          iconClass = "icon-material";
          icon = "assignment";
          actionLabel = "Lihat Tugas";
        }

        const statusClass = i.completion ? "status-done" : "status-todo";
        const statusText = i.completion ? "Selesai" : "Belum";
        const isFinished = i.completion === true;

        const btnIcon = isFinished ? "lock" : actionIcon;
        const btnTitle = isFinished ? "Sudah Selesai" : actionLabel;
        const btnStyle = isFinished
          ? "width:28px; height:28px; padding:0; background:rgba(255,255,255,0.08); color:rgba(255,255,255,0.3); border-radius:6px; cursor:not-allowed;"
          : `width:28px; height:28px; padding:0; background: ${actionLabel === "Download" ? "#79bb7c" : actionLabel === "Mulai Quiz" || isQuiz || isKuesioner ? "#e05c2a" : "#f0872d"}; border-radius:6px;`;

        // Konten forum (HTML) untuk accordion
        const forumKonten = isForum && i.konten ? i.konten.trim() : "";
        const forumKontenId = `fk-${i.id}`;

        return `
             <div class="item-row ${i.completion ? "completed-item" : ""}" 
               onclick="if(event.target.closest('a,button,input,select,textarea,form')) return; window.location.href='${cardUrl}';"
               style="flex-direction:column; align-items:stretch; padding:0; overflow:hidden; ${i.completion ? "opacity:0.8;" : "background: rgba(130, 130, 130, 0.13);"}" data-name="${i.judul}">
            <div style="display:flex; align-items:center; gap:10px; padding:10px;">
              <div class="item-icon ${iconClass}"><span class="ms">${icon}</span></div>
              <div class="item-info">
                <span class="item-title" style="${i.completion ? "text-decoration: line-through; opacity: 0.6;" : ""}">${i.judul}</span>
                <div class="item-meta">
                  <span class="item-status ${statusClass}"><span class="ms" style="font-size:10px;">${i.completion ? "check_circle" : "schedule"}</span> ${statusText}</span>
                  ${i.setting_quiz?.duration ? `<span style="opacity:0.7;"><span class="ms">hourglass_top</span> ${i.setting_quiz.duration} min</span>` : ""}
                  ${isQuiz ? `<span class="quiz-participant-status" data-quiz-id="${i.id}" style="opacity:0.7;">Memuat hasil...</span>` : ""}
                </div>
              </div>
              <div style="display:flex; gap:6px; flex-shrink:0;">
                ${
                  forumKonten
                    ? `<button class="token-button" title="Lihat Konten Forum" onclick="event.stopPropagation(); const el=document.getElementById('${forumKontenId}'); el.style.display=el.style.display==='none'?'block':'none';" style="height:26px; padding:0 8px; background: #3d99e3; color: #000; border-radius:6px; font-size:11px; display:inline-flex; align-items:center; gap:4px;"><span class="ms" style="font-size:14px;">menu_book</span> Konten</button>`
                    : ""
                }
                ${
                  isForum && i.id
                    ? `<button type="button" class="token-button forum-reply-btn" title="Balas Forum" data-forum-id="${i.id}" onclick="event.stopPropagation();" style="height:26px; padding:0 10px; background:#79bb7c; color: black; border-radius:6px; font-size:11px; font-weight:600; display:inline-flex; align-items:center; gap:4px;"><span class="ms" style="font-size:13px;">reply</span> Balas</button>`
                    : ""
                }
                ${
                  isQuiz && i.id
                    ? `<button type="button" class="token-button quiz-copy-questions-btn" title="Copy semua soal & pilihan" data-quiz-id="${i.id}" data-quiz-title="${i.judul}" onclick="event.stopPropagation();" style="width:28px; height:28px; padding:0; background:#3d99e3; border-radius:6px; display:inline-flex; align-items:center; justify-content:center;"><span class="ms" style="font-size:15px;">content_copy</span></button>`
                    : ""
                }
                ${
                  isQuiz || isKuesioner
                    ? `<button type="button" class="token-button ${isQuiz ? "quiz-ai-submit-btn" : "kuesioner-submit-btn"}" title="${btnTitle}" ${isFinished ? 'disabled="disabled"' : ""} data-course-code="${c.kode_course}" data-section-code="${s.kode_section}" data-quiz-id="${isQuiz ? i.id : ""}" data-quiz-title="${isQuiz ? i.judul : ""}" onclick="event.stopPropagation();" style="${btnStyle}"><span class="ms" style="font-size:15px;">${btnIcon}</span></button>`
                    : actionUrl !== "#"
                      ? `<a href="${isFinished ? "#" : actionUrl}" class="token-button" title="${btnTitle}" ${isFinished ? 'onclick="event.preventDefault(); event.stopPropagation();"' : 'onclick="event.stopPropagation();"'} style="${btnStyle}"><span class="ms" style="font-size:15px;">${btnIcon}</span></a>`
                      : ""
                }
              </div>
            </div>
            ${
              forumKonten
                ? `
              <div id="${forumKontenId}" class="forum-html-preview" style="display:none; padding:10px; border-top:1px solid rgba(255,255,255,0.05); color:rgba(255,255,255,0.7); background:rgba(0,0,0,0.6);">
                ${forumKonten}
              </div>`
                : ""
            }
            ${
              isForum && i.id
                ? `
              <div style="display:flex; justify-content:flex-end; padding:4px 10px 0 10px;">
                <span class="forum-reply-count" data-forum-id="${i.id}" style="font-size:11px; opacity:0.8; font-weight:600; color:#f0872d; display:inline-flex; align-items:center; gap:3px;"><span class="ms" style="font-size:12px;">reply</span> Reply Kamu: -</span>
              </div>
              <div class="topics-container" data-forum-id="${i.id}" data-course-code="${c.kode_course}" style="padding:0 8px 8px;"></div>`
                : ""
            }
          </div>
        `;
      },

      getMaterialIcon(type) {
        const map = {
          BUKU_ISBN: "book",
          VIDEO_AJAR: "play_circle",
          POWER_POINT: "slideshow",
          ARTIKEL_RISET: "article",
          MATERI_LAINNYA: "folder_open",
        };
        return map[type] || "description";
      },

      initInteractions(data) {
        document.querySelectorAll(".section-header").forEach((header) => {
          header.onclick = (e) => {
            e.stopPropagation();
            const target = document.getElementById(header.dataset.target);
            const toggle = header.querySelector(".section-toggle");
            if (target) {
              const isVisible = target.classList.contains("active");
              if (isVisible) {
                target.classList.remove("active");
                toggle.classList.remove("active");
              } else {
                document
                  .querySelectorAll(".section-content.active")
                  .forEach((openSection) => {
                    openSection.classList.remove("active");
                    openSection
                      .closest(".section-card")
                      ?.querySelector(".section-toggle")
                      ?.classList.remove("active");
                  });
                target.classList.add("active");
                toggle.classList.add("active");
              }
            }
          };
        });

        document.querySelectorAll(".forum-reply-btn").forEach((button) => {
          button.onclick = (e) => {
            e.stopPropagation();
            const container = document.querySelector(
              `.topics-container[data-forum-id="${button.dataset.forumId}"]`,
            );
            if (container) this.toggleForumReplyForm(container);
          };
        });

        document.querySelectorAll(".kuesioner-submit-btn").forEach((button) => {
          button.onclick = async (e) => {
            e.stopPropagation();
            if (button.disabled) return;

            const courseCode = button.dataset.courseCode;
            const sectionCode = button.dataset.sectionCode;
            const originalContent = button.innerHTML;
            button.disabled = true;
            button.innerHTML = `<span class="ms mentari-spin" style="font-size:16px;">sync</span>`;

            try {
              utils.progressToast("Sedang mengambil pertanyaan kuisioner...");
              const detail = await apiService.fetchKuesioner(
                courseCode,
                sectionCode,
              );
              const questions = detail?.kuesioner || [];
              if (!questions.length)
                throw new Error("Pertanyaan kuisioner kosong");

              utils.progressToast("Sedang mengirim jawaban kuisioner...");
              await apiService.submitKuesioner(
                courseCode,
                sectionCode,
                questions,
              );
              utils.closeProgressToast();
              utils.successToast("Kuisioner berhasil dikirim");
              setTimeout(() => getApp().refreshData(true), 700);
            } catch (error) {
              console.error("[Mentari] Gagal submit kuisioner", {
                kode_course: courseCode,
                kode_section: sectionCode,
                error,
              });
              utils.closeProgressToast();
              utils.toast("Kuisioner gagal dikirim");
              button.disabled = false;
              button.innerHTML = originalContent;
            }
          };
        });

        document
          .querySelectorAll(".quiz-copy-questions-btn")
          .forEach((button) => {
            button.onclick = async (e) => {
              e.stopPropagation();
              if (button.disabled) return;

              const quizId = button.dataset.quizId;
              const quizTitle = button.dataset.quizTitle || "Quiz";
              const originalContent = button.innerHTML;
              button.disabled = true;
              button.innerHTML = `<span class="ms mentari-spin" style="font-size:16px;">sync</span>`;

              try {
                utils.progressToast("Mengambil soal quiz...");
                let res;

                try {
                  // Coba langsung dulu (berhasil kalau quiz sudah aktif)
                  res = await apiService.fetchQuizQuestions(quizId);
                } catch (firstErr) {
                  // Kalau 404, aktifkan sesi quiz dulu (tanpa reset)
                  if (String(firstErr.message).includes("404")) {
                    utils.progressToast("Mengaktifkan sesi quiz...");
                    try {
                      await apiService.startQuiz(quizId, false); // reset: false
                      res = await apiService.fetchQuizQuestions(quizId);
                    } catch (secondErr) {
                      throw new Error(
                        "Quiz belum bisa diakses. Klik 'Mulai Quiz' di Mentari terlebih dahulu, lalu coba copy lagi.",
                      );
                    }
                  } else {
                    throw firstErr;
                  }
                }

                const questions = res?.data || [];
                if (!questions.length) {
                  throw new Error(
                    "Soal quiz kosong. Pastikan quiz sudah dimulai di Mentari.",
                  );
                }

                const text = formatQuestionsForCopy(questions, quizTitle);
                await navigator.clipboard.writeText(text);

                utils.closeProgressToast();
                utils.successToast(
                  `${questions.length} soal disalin ke clipboard`,
                );
              } catch (err) {
                console.error("[Mentari] Gagal copy soal:", err);
                utils.closeProgressToast();
                utils.toast(`Gagal copy soal: ${err.message}`);
              } finally {
                button.disabled = false;
                button.innerHTML = originalContent;
              }
            };
          });

        document.querySelectorAll(".quiz-ai-submit-btn").forEach((button) => {
          button.onclick = async (e) => {
            e.stopPropagation();
            if (button.disabled) return;

            const quizId = button.dataset.quizId;
            const quizTitle = button.dataset.quizTitle;
            const originalContent = button.innerHTML;
            button.disabled = true;
            button.innerHTML = `<span class="ms mentari-spin" style="font-size:16px;">sync</span>`;

            try {
              utils.progressToast("Sedang memulai quiz...");
              await apiService.startQuiz(quizId);
              utils.progressToast("Sedang mencari soal quiz...");
              const questions =
                (await apiService.fetchQuizQuestions(quizId))?.data || [];
              if (!questions.length) throw new Error("Soal quiz kosong");

              utils.progressToast("AI sedang menjawab quiz...");
              const answers = await apiService.askGeminiQuiz(
                apiService.getGeminiApiKey(),
                questions,
              );
              const answersByQuestion = new Map(
                answers.map((answer) => [answer.question_id, answer]),
              );

              for (const question of questions) {
                const aiAnswer = answersByQuestion.get(question.id);
                const isEssay = question.jenis_soal?.toUpperCase() === "ESSAY";
                let payload;

                if (isEssay) {
                  const answerText = String(aiAnswer?.answer_text || "").trim();
                  if (!answerText)
                    throw new Error(
                      `Jawaban essay AI kosong untuk ${question.id}`,
                    );
                  payload = {
                    id_trx_quiz_user_soal: question.id,
                    id_jawaban: null,
                    jawaban: answerText,
                  };
                } else {
                  const answerIndex = aiAnswer?.answer_index;
                  const selectedAnswer =
                    question.list_jawaban?.[Number(answerIndex) - 1];
                  if (!selectedAnswer?.id)
                    throw new Error(
                      `Jawaban AI tidak valid untuk ${question.id}`,
                    );
                  payload = {
                    id_trx_quiz_user_soal: question.id,
                    id_jawaban: selectedAnswer.id,
                    jawaban: null,
                  };
                }

                utils.progressToast("Sedang mengirim jawaban quiz...");
                await apiService.submitQuizAnswer(payload);
              }

              const quizDelaySetting =
                utils.get(config.STORAGE_KEYS.QUIZ_DELAY) || "0";
              const delayMs = utils.parseMinutesToMs(quizDelaySetting);
              if (delayMs > 0) {
                await utils.countdownDelay(delayMs, (formattedTime) => {
                  utils.progressToast(
                    `Menunggu ${formattedTime} sebelum menyelesaikan quiz...`,
                  );
                });
              }

              utils.progressToast("Sedang menyelesaikan quiz...");
              await apiService.endQuiz(quizId);
              utils.closeProgressToast();
              utils.successToast("Jawaban quiz berhasil diisi AI & diselesaikan");
              setTimeout(() => getApp().refreshData(true), 700);
            } catch (error) {
              console.error("[Mentari] Gagal mengisi quiz dengan AI", {
                quizId,
                quizTitle,
                error,
              });
              utils.closeProgressToast();
              utils.toast(`AI quiz gagal: ${error.message}`);
            } finally {
              button.disabled = false;
              button.innerHTML = originalContent;
            }
          };
        });

        this.loadKuesioner(data);
        this.loadQuizParticipants();
        this.loadTopics();
      },

      loadQuizParticipants() {
        document
          .querySelectorAll(".quiz-participant-status[data-quiz-id]")
          .forEach(async (statusEl) => {
            try {
              const result = await apiService.fetchQuizParticipant(
                statusEl.dataset.quizId,
              );
              const quiz = result?.quiz;
              if (!quiz) {
                statusEl.textContent = "Belum dikerjakan";
                return;
              }

              const endInSecond = quiz.end_in_second ?? null;
              const grade = quiz.grade ?? "-";
              const timeDisplay =
                endInSecond !== null
                  ? (() => {
                      const totalSec = Number(endInSecond);
                      const m = Math.floor(totalSec / 60);
                      const s = totalSec % 60;
                      return s > 0 ? `${m}m ${s}s` : `${m} menit`;
                    })()
                  : "-";
              statusEl.innerHTML = `<span class="ms" style="font-size:12px;">timer</span> ${timeDisplay} <span style="margin-left:4px;">Nilai: ${grade}</span>`;
            } catch (error) {
              statusEl.textContent = "Status tidak tersedia";
            }
          });
      },

      loadKuesioner(data) {
        if (!getApp()._kuesionerFetched) getApp()._kuesionerFetched = new Set();

        data.forEach((course) => {
          (course.data || []).forEach((section) => {
            const hasKuesioner = (section.sub_section || []).some(
              (item) =>
                item.kode_template === "KUESIONER" || item.tipe === "QUESIONER",
            );
            if (!hasKuesioner || !course.kode_course || !section.kode_section)
              return;

            const key = `${course.kode_course}::${section.kode_section}`;
            if (getApp()._kuesionerFetched.has(key)) return;
            getApp()._kuesionerFetched.add(key);

            apiService.fetchKuesioner(course.kode_course, section.kode_section)
              .then((result) => {
                // Debug log minimal — jangan spam
                console.debug(
                  `[Mentari] Kuisioner fetched: ${section.kode_section} (${result?.kuesioner?.length || 0} pertanyaan)`,
                );
              })
              .catch((error) => {
                console.warn(
                  `[Mentari] Gagal ambil kuisioner: ${section.kode_section} — ${error.message}`,
                );
                getApp()._kuesionerFetched.delete(key);
              });
          });
        });
      },

      loadTopics() {
        document
          .querySelectorAll(".topics-container")
          .forEach(async (container) => {
            const id = container.dataset.forumId;
            const courseCode = container.dataset.courseCode;
            // Guard: skip if id is missing or null
            if (!id || id === "null" || id === "undefined") return;
            container.onclick = (event) => event.stopPropagation();
            try {
              const res = await apiService.fetchForumTopics(id);
              const topics =
                res.topics?.filter((t) => t.id_trx_course_sub_section === id) ||
                [];
              if (topics.length) {
                container.innerHTML = "";
                await this.loadForumReplies(container, topics);
              }
            } catch (e) {}
          });
      },

      async loadForumReplies(container, topics) {
        const currentNim = String(
          state.userInfo?.username || state.userInfo?.userId || "",
        ).trim();
        if (!currentNim) return;
        const courseCode = container.dataset.courseCode;
        const sectionId = container.dataset.forumId;

        const replyGroups = await Promise.all(
          topics.map(async (topic) => {
            try {
              const result = await apiService.fetchForumReplies(topic.id);
              const root = result?.id === topic.id ? result : null;
              const replies = root?.data || result?.data || [];
              const studentReplies = replies.filter((reply) => {
                const nim = String(
                  reply.nim || reply.mahasiswa?.nim || "",
                ).trim();
                return (
                  Number(reply.reply_level) > 0 &&
                  reply.id_dosen == null &&
                  Boolean(nim)
                );
              });
              const ownLevelOne = replies.filter(
                (reply) =>
                  Number(reply.reply_level) === 1 &&
                  String(reply.nim || reply.mahasiswa?.nim || "").trim() ===
                    currentNim,
              );
              const ownLevelOneIds = new Set(
                ownLevelOne.map((reply) => reply.id),
              );
              const ownLevelTwo = replies.filter(
                (reply) =>
                  Number(reply.reply_level) === 2 &&
                  ownLevelOneIds.has(reply.id_parent),
              );

              return {
                topic,
                root,
                studentReplyCount: studentReplies.length,
                ownReplies: [...ownLevelOne, ...ownLevelTwo],
              };
            } catch (error) {
              return null;
            }
          }),
        );

        const visibleGroups = replyGroups.filter(Boolean);
        container._forumReplyTargets = visibleGroups.map(
          ({ topic, root, ownReplies }) => ({
            id: topic.id,
            topicId: topic.id,
            judul: `RE ${root?.judul || topic.judul || "Forum Diskusi"}`,
            label: `Topik: ${root?.judul || topic.judul || "Forum Diskusi"}`,
            own: false,
            replies: ownReplies.map((reply) => ({
              ...reply,
              topicId: topic.id,
            })),
          }),
        );
        const totalReplies = visibleGroups.reduce(
          (total, group) => total + group.ownReplies.length,
          0,
        );

        const countEl = container
          .closest(".item-row")
          ?.querySelector(`.forum-reply-count[data-forum-id="${sectionId}"]`);
        if (countEl)
          countEl.innerHTML = `<span class="ms" style="font-size:12px;">reply</span> Reply Kamu: ${totalReplies}`;

        visibleGroups.forEach(
          ({ topic, root, ownReplies, studentReplyCount }) => {
            const topicEl = document.createElement("div");
            topicEl.style.cssText =
              "margin-top:8px; padding:10px 12px; border:1px solid rgba(61,153,227,0.15); border-radius:8px; font-size:11px; line-height:1.5;";

            const title = document.createElement("a");
            title.href = `https://mentari.unpam.ac.id/u-courses/${courseCode}/forum/${sectionId}/topics/${topic.id}`;
            title.className = "topic-badge";
            title.style.cssText =
              "font-weight:700; color:#3d99e3; display:flex; align-items:center; gap:6px;";
            title.innerHTML = `<span class="ms" style="font-size:14px; flex-shrink:0;">chat</span><span style="flex:1; min-width:0;">${topic.judul || "Forum Diskusi"}</span><span class="item-status status-done" style="flex-shrink:0;"><span class="ms" style="font-size:10px;">reply</span> ${studentReplyCount}</span>`;
            title.onclick = (event) => event.stopPropagation();
            topicEl.appendChild(title);

            const rootContent = document.createElement("div");
            rootContent.style.cssText =
              "margin-top:6px; opacity:0.85; padding:4px 0;";
            rootContent.innerHTML = this.sanitizeForumHtml(
              root?.konten || topic.konten || "",
            );
            topicEl.appendChild(rootContent);
            this.appendForumFiles(topicEl, root?.files || topic.files);

            ownReplies.forEach((reply) => {
              const replyEl = document.createElement("div");
              replyEl.style.cssText =
                "margin-top:6px; padding:8px 10px; border-radius:6px; background:rgba(240,135,45,0.08); border-left:3px solid #f0872d; font-size:11px;";
              replyEl.innerHTML = `${Number(reply.reply_level) === 2 ? "<span style='opacity:0.6; margin-right:4px;'>↳ Balasan:</span>" : ""}${this.sanitizeForumHtml(reply.konten || "")}`;
              this.appendForumFiles(replyEl, reply.files);
              topicEl.appendChild(replyEl);
            });

            container.appendChild(topicEl);
          },
        );
      },

      appendForumFiles(parent, files) {
        if (!Array.isArray(files) || !files.length) return;

        const filesEl = document.createElement("div");
        filesEl.style.cssText =
          "display:flex; flex-wrap:wrap; gap:6px; margin-top:8px;";
        files.forEach((fileId) => {
          if (!fileId) return;
          const link = document.createElement("a");
          link.href = `https://mentari.unpam.ac.id/api/file/${encodeURIComponent(fileId)}`;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.className = "token-button";
          link.title = "Download lampiran";
          link.style.cssText =
            "padding:5px 8px; border-radius:6px; background:#3d99e3; font-size:10px;";
          link.innerHTML = `<span class="ms" style="font-size:14px;">download</span> Lampiran`;
          link.onclick = (event) => event.stopPropagation();
          filesEl.appendChild(link);
        });
        parent.appendChild(filesEl);
      },

      toggleForumReplyForm(container) {
        const existing = container.querySelector(".forum-reply-form");
        if (existing) {
          existing.remove();
          return;
        }

        const targets = container._forumReplyTargets || [];
        const form = document.createElement("div");
        form.className = "forum-reply-form";
        form.style.cssText =
          "margin-top:8px; margin-bottom:8px; padding:10px 12px; border:1px solid rgba(61,153,227,0.2); border-radius:8px; background:rgba(0,0,0,0.3); display:flex; flex-direction:column; gap:8px;";
        form.onclick = (event) => event.stopPropagation();
        form.innerHTML = `
          <div style="display:flex; align-items:center; justify-content:space-between;">
            <div style="font-size:11px; font-weight:700; color:#3d99e3; display:flex; align-items:center; gap:5px;">
              <span class="ms" style="font-size:14px;">edit_note</span> Tulis Balasan Forum
            </div>
            <button type="button" class="token-button forum-reply-cancel" style="background:transparent; padding:2px; color:rgba(255,255,255,0.5);" title="Tutup">
              <span class="ms" style="font-size:14px;">close</span>
            </button>
          </div>
          <div style="display:flex; flex-direction:column; gap:4px; max-width:100%; position:relative;">
            <label style="font-size:10px; opacity:0.7; font-weight:600;">Sasaran Balasan:</label>
            <input type="hidden" class="forum-reply-parent-val" value="" />
            <button type="button" class="custom-reply-select-btn" style="width:100%; max-width:100%; box-sizing:border-box; padding:7px 10px; border:1px solid rgba(255,255,255,0.15); border-radius:6px; background:rgba(0,0,0,0.4); color:#f1f5f9; font-size:11px; text-align:left; cursor:pointer; display:flex; align-items:center; justify-content:space-between; gap:6px; line-height:1.4;">
              <span class="custom-reply-select-label" style="flex:1; min-width:0; white-space:normal; word-break:break-word; overflow-wrap:anywhere;">Pilih sasaran balasan...</span>
              <span class="ms" style="font-size:14px; opacity:0.6; flex-shrink:0;">expand_more</span>
            </button>
            <div class="custom-reply-options-list" style="display:none; position:absolute; top:100%; left:0; right:0; margin-top:4px; max-height:180px; overflow-y:auto; background:#1e293b; border:1px solid rgba(61,153,227,0.3); border-radius:6px; z-index:100; box-shadow:0 6px 20px rgba(0,0,0,0.5); box-sizing:border-box;">
            </div>
          </div>
          <div style="display:flex; flex-direction:column; gap:4px;">
            <label style="font-size:10px; opacity:0.7; font-weight:600;">Isi Pesan Balasan:</label>
            <textarea class="forum-reply-input" rows="3" placeholder="Tuliskan argumen / jawaban forum kamu secara lengkap..." style="width:100%; box-sizing:border-box; resize:vertical; padding:8px; border:1px solid rgba(255,255,255,0.12); border-radius:6px; background:rgba(0,0,0,0.4); color:#f1f5f9; font-family:inherit; font-size:11px; min-height:65px; outline:none;"></textarea>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:2px;">
            <button type="button" class="token-button forum-reply-cancel-btn" style="padding:4px 10px; background:rgba(255,255,255,0.08); color:rgba(255,255,255,0.7); border-radius:6px; font-size:11px; font-weight:600;">Batal</button>
            <button type="button" class="token-button forum-reply-send" style="padding:4px 14px; background:#3d99e3; color:#fff; border-radius:6px; font-size:11px; font-weight:600; display:inline-flex; align-items:center; gap:4px;">
              <span class="ms" style="font-size:13px;">send</span> Kirim Balasan
            </button>
          </div>
        `;

        const hiddenInput = form.querySelector(".forum-reply-parent-val");
        const selectBtn = form.querySelector(".custom-reply-select-btn");
        const selectLabel = form.querySelector(".custom-reply-select-label");
        const optionsList = form.querySelector(".custom-reply-options-list");

        selectBtn.onclick = (e) => {
          e.stopPropagation();
          optionsList.style.display =
            optionsList.style.display === "none" ? "block" : "none";
        };

        const selectOption = (id, text) => {
          hiddenInput.value = id;
          selectLabel.textContent = text;
          optionsList.style.display = "none";
        };

        let isFirst = true;

        targets.forEach((target) => {
          const item = document.createElement("div");
          item.style.cssText =
            "padding:8px 10px; border-bottom:1px solid rgba(255,255,255,0.06); font-size:11px; line-height:1.4; white-space:normal; word-break:break-word; overflow-wrap:anywhere; cursor:pointer; color:#f1f5f9; transition:background 0.15s; box-sizing:border-box;";
          item.textContent = target.label;
          item.onmouseenter = () =>
            (item.style.background = "rgba(61,153,227,0.25)");
          item.onmouseleave = () => (item.style.background = "transparent");
          item.onclick = (e) => {
            e.stopPropagation();
            selectOption(target.id, target.label);
          };
          optionsList.appendChild(item);

          if (isFirst) {
            selectOption(target.id, target.label);
            isFirst = false;
          }

          target.replies
            .filter((reply) => Number(reply.reply_level) === 1)
            .forEach((reply) => {
              const replyItem = document.createElement("div");
              replyItem.style.cssText =
                "padding:8px 10px 8px 20px; border-bottom:1px solid rgba(255,255,255,0.06); font-size:11px; line-height:1.4; white-space:normal; word-break:break-word; overflow-wrap:anywhere; cursor:pointer; color:#94a3b8; transition:background 0.15s; box-sizing:border-box;";
              const cleanedText = this.cleanForumText(reply.konten);
              const fullText = `↳ Reply kamu: ${cleanedText}`;
              replyItem.textContent = fullText;
              replyItem.onmouseenter = () => {
                replyItem.style.background = "rgba(61,153,227,0.25)";
                replyItem.style.color = "#f1f5f9";
              };
              replyItem.onmouseleave = () => {
                replyItem.style.background = "transparent";
                replyItem.style.color = "#94a3b8";
              };
              replyItem.onclick = (e) => {
                e.stopPropagation();
                selectOption(reply.id, fullText);
              };
              optionsList.appendChild(replyItem);
            });
        });

        const closeForm = () => form.remove();
        form.querySelector(".forum-reply-cancel").onclick = closeForm;
        const cancelBtn = form.querySelector(".forum-reply-cancel-btn");
        if (cancelBtn) cancelBtn.onclick = closeForm;

        form.querySelector(".forum-reply-send").onclick = async () => {
          const sendButton = form.querySelector(".forum-reply-send");
          const content = form.querySelector(".forum-reply-input").value.trim();
          const parentId = hiddenInput.value;
          const parentTarget = targets
            .flatMap((target) => [
              { id: target.id, topicId: target.topicId, judul: target.judul },
              ...target.replies.map((reply) => ({
                id: reply.id,
                topicId: reply.topicId,
                judul: target.judul,
              })),
            ])
            .find((target) => target.id === parentId);
          if (!content || !parentId || !parentTarget) {
            utils.toast("Pilih parent dan isi jawaban terlebih dahulu");
            return;
          }

          sendButton.disabled = true;
          sendButton.innerHTML = `<span class="ms mentari-spin">sync</span>`;
          try {
            await apiService.submitForumReply({
              id_topic: parentTarget.topicId,
              id_post: parentId,
              konten: content,
              judul: parentTarget.judul,
            });
            utils.successToast("Reply forum berhasil dikirim");
            form.remove();
            await this.loadTopics();
          } catch (error) {
            utils.toast(`Reply forum gagal: ${error.message}`);
            sendButton.disabled = false;
            sendButton.innerHTML = `<span class="ms">send</span> Kirim Balasan`;
          }
        };

        container.prepend(form);
      },

      cleanForumText(value) {
        const div = document.createElement("div");
        div.innerHTML = value || "";
        return (div.textContent || "").replace(/\s+/g, " ").trim();
      },
      sanitizeForumHtml(value) {
        const wrapper = document.createElement("div");
        wrapper.innerHTML = value || "";
        wrapper
          .querySelectorAll("script, style, iframe, object, embed")
          .forEach((element) => element.remove());
        wrapper.querySelectorAll("*").forEach((element) => {
          Array.from(element.attributes).forEach((attribute) => {
            if (attribute.name.toLowerCase().startsWith("on"))
              element.removeAttribute(attribute.name);
          });

          if (element.hasAttribute("style")) {
            const styles = document.createElement("span").style;
            styles.cssText = element.getAttribute("style");
            const keptStyles = [];
            for (let index = 0; index < styles.length; index += 1) {
              const property = styles[index];
              if (/^(color|background(?:-color|-image)?)$/i.test(property))
                continue;
              keptStyles.push(`${property}:${styles.getPropertyValue(property)}`);
            }
            if (keptStyles.length)
              element.setAttribute("style", keptStyles.join(";"));
            else element.removeAttribute("style");
          }

          element.removeAttribute("color");
          element.removeAttribute("bgcolor");

          if (element.tagName === "IMG") {
            element.removeAttribute("width");
            element.removeAttribute("height");
            element.style.width = "100%";
            element.style.height = "auto";
            element.style.maxWidth = "100%";
            element.style.boxSizing = "border-box";
          }

          if (element.tagName === "FIGURE") {
            element.style.maxWidth = "100%";
            element.style.boxSizing = "border-box";
          }
        });
        return wrapper.innerHTML;
      },
      };
    },
  };
})();

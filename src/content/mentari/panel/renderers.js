(function () {
  window.MentariMod = window.MentariMod || {};

  // Renderer tab Mahasiswa dan Pengaturan panel MENTARI.
  // Dependensi panel disuntikkan dari panel.js.
  window.MentariMod.panelRenderers = {
    create({ config, utils, apiService, forumRenderer, appVersion }) {
      return {
      forum(data) {
        forumRenderer.render(data);
      },
      mhs(data) {
        const el = document.getElementById("mhs-tab-tab");
        if (!el) return;
        const all = [];
        const map = new Map();
        data.forEach((c) => {
          if (
            String(c.kode_course || "")
              .toUpperCase()
              .includes("PKKMB")
          )
            return;
          c.peserta?.forEach((p) => {
            if (p.nim && !map.has(p.nim)) {
              map.set(p.nim, p);
              all.push(p);
            }
          });
        });
        if (!all.length) {
          el.innerHTML = `
            <div class="empty-state">
              <span class="ms" style="font-size:36px; display:block; margin-bottom:10px;">groups</span>
              <div style="font-size:12px;">Tidak ada data mahasiswa</div>
            </div>`;
          return;
        }
        all.sort((a, b) => a.nama_mahasiswa.localeCompare(b.nama_mahasiswa));

        const rows = all
          .map((p, i) => {
            const initial = (p.nama_mahasiswa || "?").charAt(0).toUpperCase();
            const email =
              p.alamat_email && p.alamat_email !== "-" ? p.alamat_email : null;
            const hp =
              p.no_hp_mahasiswa && p.no_hp_mahasiswa !== "-"
                ? p.no_hp_mahasiswa
                : null;
            return `
            <div class="student-row">
              <div class="student-avatar">${initial}</div>
              <div class="student-info">
                <div class="student-name">${p.nama_mahasiswa}</div>
                <div class="student-meta">
                  <span class="student-nim">${p.nim}</span>
                  ${email ? `<span style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:130px;" title="${email}">${email}</span>` : ""}
                  ${hp ? `<span>${hp}</span>` : ""}
                </div>
              </div>
              <span class="student-rank">${i + 1}</span>
            </div>`;
          })
          .join("");

        el.innerHTML = `
          <div class="student-list-card">
            <div class="student-list-header">
              <div class="student-list-title"><span class="ms">groups</span> Daftar Mahasiswa <span class="student-count">${all.length}</span></div>
            <button id="copy-mhs" class="token-button" style="padding:5px 10px; height:28px; font-size:10px; gap:4px; border-radius:6px;">
              <span class="ms" style="font-size:14px;">content_copy</span> Salin
            </button>
            </div>
            <div class="student-model-list">${rows}</div>
          </div>`;

        document.getElementById("copy-mhs").onclick = (e) => {
          e.stopPropagation();
          const txt = all
            .map((p, i) => `${i + 1}. ${p.nama_mahasiswa} (${p.nim})`)
            .join("\n");
          utils.copy(txt, "Daftar mahasiswa disalin");
        };
      },

      settings(info) {
        const el = document.getElementById("set-tab-tab");
        if (!el || !info) return;
        const currentModel =
          utils.get(config.STORAGE_KEYS.GEMINI_MODEL) || window.MentariMod.config.gemini.defaultModel;

        el.innerHTML = `
          <div class="settings-profile">
            <div class="settings-avatar">${info.fullname.charAt(0)}</div>
            <div class="settings-profile-info">
              <div class="settings-label">${info.fullname}</div>
              <div class="settings-desc">${info.username} &bull; ${info.role}</div>
            </div>
          </div>

          <div class="settings-quick-links">
            <a href="https://aistudio.google.com/app/api-keys" target="_blank" class="token-button btn-outline" style="height:32px; font-size:11px; gap:5px; border-radius:7px; box-shadow:none; text-decoration:none;">
              <span class="ms" style="font-size:16px; color:#f0872d;">vpn_key</span> Ambil API Key
            </a>
            <a href="https://aistudio.google.com/app/rate-limit" target="_blank" class="token-button btn-outline" style="height:32px; font-size:11px; gap:5px; border-radius:7px; box-shadow:none; text-decoration:none;">
              <span class="ms" style="font-size:16px; color:#f0872d;">speed</span> Rate Limit
            </a>
          </div>

          <div class="settings-section">
            <div class="settings-section-header"><span class="settings-section-title"><span class="ms">timer</span> Auto Finish Quiz</span></div>
            <div class="settings-row" style="flex-direction:column; align-items:flex-start; gap:8px; padding:12px;">
              <div class="settings-row-main" style="width:100%;">
                <div class="settings-row-title"><span class="ms">hourglass_top</span> Waktu Penyelesaian Quiz (Menit)</div>
                <div class="settings-row-desc" style="margin-left:0; margin-top:4px; line-height:1.4;">
                  Durasi Pengerjaan Quiz, Contoh: <strong>3.21</strong> (3 mnt 21 dtk), atau <strong>0</strong> untuk langsung selesai.
                </div>
              </div>
              <div style="display:flex; align-items:center; gap:8px; width:100%; margin-top:4px;">
                <input type="text" id="set-quiz-delay" placeholder="0 (Default)" value="${utils.get(config.STORAGE_KEYS.QUIZ_DELAY) || "0"}"
                  style="flex:1; height:32px; background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.3); border-radius:6px; padding:0 10px; color:#ffffff; font-weight:600; font-size:12px; font-family:monospace; outline:none;" />
                <button id="save-quiz-delay" class="token-button" style="height:32px; padding:0 12px; font-size:11px; border-radius:6px; flex-shrink:0;">Simpan</button>
              </div>
            </div>
          </div>

          <div class="settings-section">
            <div class="settings-section-header">
              <span class="settings-section-title"><span class="ms">auto_awesome</span> Model Gemini</span>
              <span id="set-model-status" style="font-size:9px; opacity:0.55;">Memuat model...</span>
            </div>
            <div id="set-model-list" class="settings-model-list">
                <div style="text-align:center; padding:18px; opacity:0.4; font-size:11px;">Memuat daftar model...</div>
            </div>
          </div>

          <button id="set-api-btn" class="token-button" style="width:100%; background:#f0872d; color:#fff; font-weight:700; border-radius:8px; height:34px; margin-bottom:10px; gap:8px; box-shadow:none; border-color:transparent;">
            <span class="ms" style="font-size:16px;">vpn_key</span> Update API Key
          </button>

          <div class="settings-disclaimer">
            <div style="display:flex; align-items:center; gap:5px; margin-bottom:3px;">
              <span class="ms" style="font-size:13px; color:#f0872d;">warning</span>
              <span style="font-size:10px; font-weight:700; color:#f0872d; text-transform:uppercase; letter-spacing:0.4px;">Peringatan</span>
            </div>
            <p class="settings-desc" style="font-size:10px; opacity:0.6; line-height:1.5; margin:0;">Jawaban AI tidak selalu 100% akurat. Ganti model jika terjadi error. Selalu verifikasi jawaban secara mandiri.</p>
          </div>

          <!-- Footer -->
          <div class="settings-footer" style="display:flex; justify-content:space-between; align-items:center; opacity:0.5; font-size:10px;">
            <span>v${appVersion} &bull; by <a href="https://github.com/aryashevanahk" style="color:#f0872d; text-decoration:none;" target="_blank">LoazGM</a></span>
            <button id="set-update-btn" style="background:none; border:none; color:inherit; font-size:inherit; cursor:pointer; text-decoration:underline; padding:0;">Cek Update</button>
          </div>
        `;

        document.getElementById("save-quiz-delay").onclick = () => {
          const val = document.getElementById("set-quiz-delay").value.trim();
          utils.save(config.STORAGE_KEYS.QUIZ_DELAY, val);
          utils.toast(
            "Waktu penundaan quiz disimpan: " + (val || "0") + " menit",
          );
        };

        document.getElementById("set-api-btn").onclick = (e) => {
          e.stopPropagation();
          window.dispatchEvent(new CustomEvent("mentari-update-api-key"));
        };
        document.getElementById("set-update-btn").onclick = async (e) => {
          e.stopPropagation();
          const btn = e.currentTarget;
          btn.disabled = true;
          btn.textContent = "Mengecek...";
          const release = await apiService.checkUpdate();
          btn.disabled = false;
          btn.textContent = "Cek Update";
          if (!release?.tag_name) {
            utils.toast("Gagal mengecek update. Coba lagi nanti.");
            return;
          }
          const latest = release.tag_name.replace(/^v/, "");
          const newer = latest.localeCompare(appVersion, undefined, { numeric: true }) > 0;
          if (newer) {
            utils.toast(`Update tersedia: v${latest}. Membuka halaman rilis...`);
            window.open(release.html_url, "_blank");
          } else {
            utils.toast(`Sudah versi terbaru (v${appVersion}).`);
          }
        };

        // Load model list from Gemini API
        this._loadModelList(currentModel);
      },

      async _loadModelList(currentModel) {
        const listEl = document.getElementById("set-model-list");
        const statusEl = document.getElementById("set-model-status");
        if (!listEl) return;

        // Get API key
        let rawKey = localStorage.getItem(window.MentariMod.config.storageKeys.geminiApiKey);
        let apiKey = rawKey
          ? (() => {
              try {
                return atob(rawKey);
              } catch (e) {
                return rawKey;
              }
            })()
          : null;

        if (!apiKey) {
          listEl.innerHTML = `<div style="text-align:center; padding:16px; opacity:0.4; font-size:11px;">API Key belum diset. Klik "Update API Key" dulu.</div>`;
          if (statusEl) statusEl.textContent = "";
          return;
        }

        // Excluded non-text model keywords
        const excluded = [
          "image",
          "tts",
          "transcribe",
          "embedding",
          "audio",
          "veo",
          "lyria",
          "robotics",
          "computer-use",
          "gemini-2",
          "gemini-flash",
        ];

        // Fetch from API
        const data = await apiService.fetchGeminiModels(apiKey);
        if (!data || !data.models) {
          listEl.innerHTML = `<div style="text-align:center; padding:16px; color:#f87171; font-size:11px;">Gagal memuat model. Cek API Key.<br><button id="model-retry-btn" style="margin-top:10px;padding:6px 14px;border:none;border-radius:8px;background:#f0872d;color:#fff;cursor:pointer;font-size:11px;">Coba Lagi</button></div>`;
          document.getElementById("model-retry-btn").onclick = () => this._loadModelList(currentModel);
          if (statusEl) statusEl.textContent = "Error";
          return;
        }

        // Filter: only generateContent capable, exclude non-text
        const models = data.models.filter((m) => {
          const name = m.name.toLowerCase();
          if (!name.includes("-flash")) return false;
          if (excluded.some((kw) => name.includes(kw))) return false;
          if (!m.supportedGenerationMethods?.includes("generateContent"))
            return false;
          return true;
        });

        if (statusEl) statusEl.textContent = `${models.length} model tersedia`;

        if (!models.length) {
          listEl.innerHTML = `<div style="text-align:center; padding:16px; opacity:0.4; font-size:11px;">Tidak ada model yang tersedia.</div>`;
          return;
        }

        // Load limit stats
        const stats = utils.get(config.STORAGE_KEYS.GEMINI_MODEL_STATS) || {};

        listEl.innerHTML = models
          .map((m) => {
            const modelId = m.name.replace("models/", "");
            const isActive = currentModel === modelId;
            const modelStats = stats[modelId] || {};
            const isLimited = modelStats.limited === true;

            return `
            <div class="mentari-model-item ${isActive ? "is-active" : ""} ${isLimited ? "is-limited" : ""}" data-model="${modelId}">
              <div class="model-state-dot"></div>
              <div style="flex:1; min-width:0;">
                <div class="model-title" style="font-size:12px; font-weight:${isActive ? "700" : "500"};
                            white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                  ${m.displayName}
                  ${isLimited ? "<span class='model-limit-badge'>LIMIT</span>" : ""}
                </div>
                <div class="model-id-sub" style="font-size:10px; opacity:0.55; margin-top:1px;">models/${modelId}</div>
              </div>
              ${isActive ? `<span class="ms" style="color:#3d99e3; font-size:16px; flex-shrink:0;">check_circle</span>` : ""}
            </div>
          `;
          })
          .join("");

        // Click to select model
        listEl.querySelectorAll(".mentari-model-item").forEach((item) => {
          item.onclick = () => {
            const val = item.dataset.model;
            utils.save(config.STORAGE_KEYS.GEMINI_MODEL, val);
            utils.toast("Model diperbarui: " + val);
            setTimeout(() => location.reload(), 600);
          };
        });

        // Scroll active model into view
        const activeEl = listEl.querySelector(`[data-model="${currentModel}"]`);
        if (activeEl) activeEl.scrollIntoView({ block: "nearest" });
      },
      };
    },
  };
})();

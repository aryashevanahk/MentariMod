(function () {
  "use strict";

  // =========================================================
  // MENTARI MOD — ACADEMIC CALENDAR
  // Design system disamakan dengan popup (panel.js / attendance.js)
  // =========================================================

  // ==== Konfigurasi ====
  const BASE = "https://mentari.unpam.ac.id";
  const DEFAULT_TAHUN = "20261";
  const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 jam
  const CACHE_PREFIX = "mentari_kalender_cache_v2_";
  const TAHUN_KEY = "mentari_kalender_tahun";

  // ==== State ====
  let authToken = null;
  const blobUrls = new Set();

  // ==== Helper dasar ====
  const $ = (sel) => document.querySelector(sel);

  function getStorage() {
    try {
      return window.localStorage;
    } catch (_) {
      return null;
    }
  }

  // =========================================================
  // TOKEN + THEME BRIDGE ke parent (header.js)
  // =========================================================
  function applyTheme(isLight) {
    document.documentElement.classList.toggle("light-theme", !!isLight);
  }

  function requestTokenAndThemeFromParent() {
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        window.removeEventListener("message", handler);
        resolve({ token: null, isLight: false });
      }, 2000);

      function handler(event) {
        const data = event.data;
        if (!data) return;

        if (data.type === "MENTARI_TOKEN_RESPONSE") {
          clearTimeout(timer);
          window.removeEventListener("message", handler);
          if (typeof data.isLight === "boolean") applyTheme(data.isLight);
          resolve({ token: data.token || null, isLight: !!data.isLight });
        }

        if (data.type === "MENTARI_THEME_UPDATE") {
          applyTheme(data.isLight);
        }
      }

      window.addEventListener("message", handler);

      try {
        window.parent.postMessage({ type: "MENTARI_REQUEST_TOKEN" }, "*");
      } catch (_) {
        clearTimeout(timer);
        resolve({ token: null, isLight: false });
      }
    });
  }

  // Dengarkan update tema setelah init selesai
  window.addEventListener("message", (event) => {
    if (event.data?.type === "MENTARI_THEME_UPDATE") {
      applyTheme(event.data.isLight);
    }
  });

  // Fallback: coba localStorage kalau bukan di iframe
  function getTokenFromStorage() {
    const ls = getStorage();
    if (!ls) return null;
    for (const key of ["access", "token", window.MentariMod.config.storageKeys.authToken]) {
      const raw = ls.getItem(key);
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed[0]?.token) return parsed[0].token;
        if (parsed?.token) return parsed.token;
        if (parsed?.access) return parsed.access;
        if (typeof parsed === "string") return parsed.replace(/^Bearer\s+/i, "");
      } catch (_) {
        const cleaned = String(raw)
          .replace(/^"|"$/g, "")
          .replace(/^Bearer\s+/i, "");
        if (cleaned.split(".").length >= 2) return cleaned;
      }
    }
    return null;
  }

  async function resolveToken() {
    const { token } = await requestTokenAndThemeFromParent();
    authToken = token || getTokenFromStorage();
    return authToken;
  }

  // =========================================================
  // CACHE
  // =========================================================
  function cacheKey(tahun) {
    return CACHE_PREFIX + tahun;
  }

  function readCache(tahun) {
    const ls = getStorage();
    if (!ls) return null;
    try {
      const raw = ls.getItem(cacheKey(tahun));
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed?.ts || !parsed?.data) return null;
      if (Date.now() - parsed.ts > CACHE_TTL_MS) return null;
      return parsed.data;
    } catch (_) {
      return null;
    }
  }

  function writeCache(tahun, data) {
    const ls = getStorage();
    if (!ls) return;
    try {
      ls.setItem(cacheKey(tahun), JSON.stringify({ ts: Date.now(), data }));
    } catch (_) {}
  }

  function clearCache(tahun) {
    const ls = getStorage();
    if (!ls) return;
    try {
      ls.removeItem(cacheKey(tahun));
    } catch (_) {}
  }

  // =========================================================
  // BLOB URL MANAGEMENT
  // =========================================================
  function revokeAllBlobs() {
    blobUrls.forEach((url) => {
      try {
        URL.revokeObjectURL(url);
      } catch (_) {}
    });
    blobUrls.clear();
  }

  function makeBlobUrl(blob) {
    const url = URL.createObjectURL(blob);
    blobUrls.add(url);
    return url;
  }

  // =========================================================
  // FETCH
  // =========================================================
  async function fetchKalender(tahun) {
    const url = `${BASE}/api/user-course/KALENDER-AKADEMIK-${tahun}?t=${Date.now()}`;
    const headers = {
      Accept: "application/json",
      "Content-Type": "application/json",
    };
    if (authToken) headers.Authorization = `Bearer ${authToken}`;

    const res = await fetch(url, {
      method: "GET",
      headers,
      credentials: "include",
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
    return res.json();
  }

  async function fetchImageAsBlobUrl(apiPath) {
    const clean = apiPath.startsWith("/") ? apiPath : `/${apiPath}`;
    const url = `${BASE}${clean}`;

    const headers = {};
    if (authToken) headers.Authorization = `Bearer ${authToken}`;

    const res = await fetch(url, {
      method: "GET",
      headers,
      credentials: "include",
      cache: "default",
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const blob = await res.blob();
    return makeBlobUrl(blob);
  }

  // =========================================================
  // SANITASI HTML
  // =========================================================
  function sanitizeHtml(html) {
    if (!html) return "";
    const wrapper = document.createElement("div");
    wrapper.innerHTML = String(html);

    wrapper
      .querySelectorAll("script, style, iframe, object, embed, link, meta")
      .forEach((el) => el.remove());

    wrapper.querySelectorAll("*").forEach((el) => {
      Array.from(el.attributes).forEach((attr) => {
        const name = attr.name.toLowerCase();
        if (name.startsWith("on")) el.removeAttribute(attr.name);
        if (name === "style") {
          const safe = attr.value
            .split(";")
            .filter(
              (p) =>
                !/^\s*(position|top|left|right|bottom|z-index|width|height)\s*:/i.test(
                  p
                )
            )
            .join(";");
          if (safe.trim()) el.setAttribute("style", safe);
          else el.removeAttribute("style");
        }
      });
    });

    // =========================================================
    // PENTING: pindahkan src → data-src untuk semua <img>
    // Tujuan: cegah browser request URL relatif ("/api/file/...")
    // yang akan di-resolve ke chrome-extension://... dan gagal.
    // Gambar akan di-fetch manual via Bearer token di hydrateImages().
    // =========================================================
    wrapper.querySelectorAll("img").forEach((img) => {
      img.removeAttribute("width");
      img.removeAttribute("height");

      const src = img.getAttribute("src");
      if (src) {
        img.setAttribute("data-src", src);
        img.removeAttribute("src");
      }

      img.style.width = "100%";
      img.style.height = "auto";
      img.style.maxWidth = "100%";
      img.style.boxSizing = "border-box";
    });

    wrapper.querySelectorAll("figure").forEach((fig) => {
      fig.style.maxWidth = "100%";
      fig.style.boxSizing = "border-box";
      fig.style.marginInlineStart = "0";
      fig.style.marginInlineEnd = "0";
    });

    return wrapper.innerHTML;
  }

  // =========================================================
  // RENDER STATE
  // =========================================================
  function renderLoading(msg) {
    $("#cal-content").innerHTML = `
      <div class="cal-state">
        <span class="ms">hourglass_top</span>
        ${msg || "Memuat kalender..."}
      </div>`;
  }

  function renderError(msg) {
    $("#cal-content").innerHTML = `
      <div class="cal-state error">
        <span class="ms">error</span>
        ${msg}
      </div>`;
  }

  function renderEmpty() {
    $("#cal-content").innerHTML = `
      <div class="cal-state">
        <span class="ms">event_busy</span>
        Belum ada data kalender untuk tahun ini.
      </div>`;
  }

  // =========================================================
  // RENDER KALENDER (accordion)
  // =========================================================
  function renderKalender(rawData) {
    const sections = Array.isArray(rawData?.data) ? rawData.data : [];
    if (!sections.length) return renderEmpty();

    const sorted = [...sections].sort((a, b) => (a.sort || 0) - (b.sort || 0));

    const html = sorted
      .map((section, sIdx) => {
        const subSections = Array.isArray(section.sub_section)
          ? section.sub_section
          : [];
        if (!subSections.length) return "";

        const subHtml = [...subSections]
          .sort((a, b) => (a.sort || 0) - (b.sort || 0))
          .map((sub) => {
            const judul = sub.judul || "";
            const konten = sanitizeHtml(sub.konten || "");
            return `
              <div class="cal-sub">
                ${judul ? `<div class="cal-sub-title">${judul}</div>` : ""}
                <div class="cal-konten">${konten}</div>
              </div>
            `;
          })
          .join("");

        const isFirstOpen = sIdx === 0;

        return `
          <div class="cal-section ${isFirstOpen ? "is-open" : ""}" data-section-index="${sIdx}">
            <div class="cal-section-header" data-toggle="${sIdx}">
              <div class="cal-section-left">
                <div class="cal-section-icon"><span class="ms">folder_open</span></div>
                <div class="cal-section-title">${section.nama_section || section.kode_section}</div>
              </div>
              <div class="cal-section-toggle">
                <span class="ms">expand_more</span>
              </div>
            </div>
            <div class="cal-section-body">
              ${subHtml}
            </div>
          </div>
        `;
      })
      .join("");

    $("#cal-content").innerHTML = html;

    // Event accordion
    document.querySelectorAll(".cal-section-header").forEach((header) => {
      header.addEventListener("click", () => {
        const card = header.closest(".cal-section");
        if (!card) return;
        const isOpen = card.classList.contains("is-open");

        // Tutup semua (single-accordion)
        document.querySelectorAll(".cal-section.is-open").forEach((el) => {
          if (el !== card) el.classList.remove("is-open");
        });

        card.classList.toggle("is-open", !isOpen);
      });
    });

    hydrateImages();
    initLightbox();
  }

  // =========================================================
  // HYDRATE IMAGES (fetch manual pakai Bearer → blob URL)
  // =========================================================
  function hydrateImages() {
    const imgs = document.querySelectorAll(".cal-konten img");
    imgs.forEach((img) => {
      // PRIORITAS: data-src (hasil sanitize), fallback ke src (kalau ada)
      const originalSrc =
        img.getAttribute("data-src") || img.getAttribute("src") || "";
      if (!originalSrc) return;

      // Kalau bukan file internal Mentari → resolve sebagai URL biasa
      if (!originalSrc.includes("/api/file/")) {
        if (originalSrc.startsWith("/")) {
          img.src = `${BASE}${originalSrc}`;
        } else {
          img.src = originalSrc;
        }
        return;
      }

      // Placeholder loading di posisi img
      const parent = img.parentNode;
      const placeholder = document.createElement("div");
      placeholder.className = "cal-img-loading";
      placeholder.innerHTML = `<span class="ms">sync</span> Memuat gambar...`;
      parent.insertBefore(placeholder, img);
      img.style.display = "none";

      // Fetch pakai Bearer → blob URL
      fetchImageAsBlobUrl(originalSrc)
        .then((blobUrl) => {
          img.src = blobUrl;
          img.style.display = "";
          placeholder.remove();
        })
        .catch((err) => {
          console.warn("[Calendar] Gagal load gambar:", originalSrc, err);
          placeholder.className = "cal-img-error";
          placeholder.innerHTML = `<span class="ms">broken_image</span> Gambar tidak dapat dimuat`;
        });
    });
  }

  // =========================================================
  // LIGHTBOX
  // =========================================================
  function initLightbox() {
    const lightbox = $("#cal-lightbox");
    const lightboxImg = $("#cal-lightbox-img");
    const closeBtn = $("#cal-lightbox-close");
    if (!lightbox || !lightboxImg) return;

    document.querySelectorAll(".cal-konten img").forEach((img) => {
      img.addEventListener("click", () => {
        if (!img.src || img.style.display === "none") return;
        lightboxImg.src = img.src;
        lightbox.classList.add("is-open");
      });
    });

    const close = () => {
      lightbox.classList.remove("is-open");
      lightboxImg.src = "";
    };

    closeBtn?.addEventListener("click", close);
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) close();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && lightbox.classList.contains("is-open")) close();
    });
  }

  // =========================================================
  // MAIN LOAD
  // =========================================================
  async function load(tahun, force = false) {
    const subtitle = $("#cal-subtitle");
    if (subtitle) subtitle.textContent = `Memuat data ${tahun}...`;

    revokeAllBlobs();

    if (!force) {
      const cached = readCache(tahun);
      if (cached) {
        if (subtitle)
          subtitle.textContent =
            cached.coursename || `Kalender Akademik ${tahun}`;
        renderKalender(cached);
        return;
      }
    }

    if (!authToken) {
      await resolveToken();
    }

    if (!authToken) {
      renderError(
        "Token tidak ditemukan. Login ulang ke Mentari, lalu refresh."
      );
      return;
    }

    renderLoading();
    try {
      const raw = await fetchKalender(tahun);
      if (!raw || !Array.isArray(raw.data)) {
        renderEmpty();
        return;
      }

      writeCache(tahun, raw);
      if (subtitle)
        subtitle.textContent = raw.coursename || `Kalender Akademik ${tahun}`;
      renderKalender(raw);
    } catch (err) {
      console.error("[Calendar] Gagal memuat:", err);
      renderError(`Gagal memuat kalender: ${err.message}`);
    }
  }

  // =========================================================
  // INIT
  // =========================================================
  function init() {
    const select = $("#cal-tahun");
    const refreshBtn = $("#cal-refresh");
    const ls = getStorage();

    let tahun = DEFAULT_TAHUN;
    if (ls) {
      const saved = ls.getItem(TAHUN_KEY);
      if (saved) tahun = saved;
    }

    if (select) {
      if (!Array.from(select.options).some((o) => o.value === tahun)) {
        const opt = document.createElement("option");
        opt.value = tahun;
        opt.textContent = tahun;
        select.appendChild(opt);
      }
      select.value = tahun;
      select.addEventListener("change", () => {
        const val = select.value;
        if (ls) ls.setItem(TAHUN_KEY, val);
        load(val, false);
      });
    }

    if (refreshBtn) {
      refreshBtn.addEventListener("click", () => {
        const val = select ? select.value : tahun;
        clearCache(val);
        refreshBtn.classList.add("is-spinning");
        load(val, true).finally(() => {
          setTimeout(() => refreshBtn.classList.remove("is-spinning"), 400);
        });
      });
    }

    window.addEventListener("beforeunload", revokeAllBlobs);

    load(tahun, false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
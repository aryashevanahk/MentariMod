(function () {
  window.MentariMod = window.MentariMod || {};

  window.MentariMod.utils = {
    // Tema terang/gelap dideteksi dari kecerahan warna latar halaman,
    // supaya tidak bergantung class hasil generate MUI yang bisa berubah.
    isLightTheme() {
      try {
        const bg = getComputedStyle(document.body).backgroundColor;
        const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
        if (m && (m[4] === undefined || parseFloat(m[4]) > 0)) {
          const luminance = (0.299 * m[1] + 0.587 * m[2] + 0.114 * m[3]) / 255;
          return luminance > 0.5;
        }
        return document.querySelector(".css-1yxmbwk") !== null;
      } catch (error) {
        return false;
      }
    },

    // Ubah error teknis menjadi pesan yang bisa ditindaklanjuti pengguna.
    friendlyError(error, context) {
      const status = error && error.status;
      const msg = String((error && error.message) || error || "");
      if (status === 401 || status === 403 || /token|unauthor|forbidden/i.test(msg))
        return "Sesi login sepertinya sudah habis. Muat ulang halaman dan login kembali, lalu coba lagi.";
      if (status === 429 || /rate limit|quota|resource_exhausted/i.test(msg))
        return "Kuota AI sedang habis atau terlalu cepat dipakai. Tunggu sebentar, ganti model, atau ganti API key di Pengaturan.";
      if (status === 400 || /api key|api_key|invalid/i.test(msg))
        return "API key Gemini sepertinya tidak valid. Periksa kembali API key di Pengaturan.";
      if (/failed to fetch|network|load failed/i.test(msg))
        return "Koneksi ke server gagal. Periksa internet kamu, lalu coba lagi.";
      if (status >= 500)
        return "Server sedang bermasalah. Tunggu beberapa saat, lalu coba lagi.";
      return context ? context + " Coba lagi; bila tetap gagal, muat ulang halaman." : "Terjadi kesalahan. Coba lagi; bila tetap gagal, muat ulang halaman.";
    },
    delay(ms) {
      return new Promise((resolve) => setTimeout(resolve, ms));
    },

    // "1.30" berarti 1 menit 30 detik; "2" berarti 2 menit.
    parseMinutesToMs(val) {
      if (!val) return 0;
      const numStr = String(val).trim();
      const num = parseFloat(numStr);
      if (isNaN(num) || num <= 0) return 0;

      if (numStr.includes(".")) {
        const parts = numStr.split(".");
        const mins = parseInt(parts[0], 10) || 0;
        const secsStr = parts[1].padEnd(2, "0").slice(0, 2);
        const secs = parseInt(secsStr, 10) || 0;
        return (mins * 60 + secs) * 1000;
      }
      return Math.round(num * 60 * 1000);
    },

    storage: {
      save(key, data) {
        try {
          localStorage.setItem(key, JSON.stringify(data));
        } catch (error) {}
      },
      get(key) {
        try {
          const data = localStorage.getItem(key);
          return data ? JSON.parse(data) : null;
        } catch (error) {
          return null;
        }
      },
      remove(key) {
        try {
          localStorage.removeItem(key);
        } catch (error) {}
      },
    },
  };
})();

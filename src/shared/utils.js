(function () {
  window.MentariMod = window.MentariMod || {};

  window.MentariMod.utils = {
    // Tema terang MENTARI/my.unpam ditandai class hasil generate MUI ini.
    // Satu tempat untuk memperbaikinya bila class-nya berubah.
    isLightTheme() {
      try {
        return document.querySelector(".css-1yxmbwk") !== null;
      } catch (error) {
        return false;
      }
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

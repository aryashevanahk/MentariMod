(function () {
  window.MentariMod = window.MentariMod || {};
  const config = window.MentariMod.config;

  window.MentariMod.gemini = {
    // API key tersimpan ter-encode base64; kembalikan null bila belum diset.
    // Pesan/UI saat key kosong tetap urusan pemanggil.
    getApiKey() {
      const raw = localStorage.getItem(config.storageKeys.geminiApiKey);
      if (!raw) return null;
      try {
        return atob(raw);
      } catch (error) {
        return raw;
      }
    },

    getModel() {
      const raw =
        localStorage.getItem(config.storageKeys.geminiModel) ||
        config.gemini.defaultModel;
      return raw.replace(/"/g, "");
    },

    updateModelLimit(model, isLimited) {
      try {
        const key = config.storageKeys.geminiModelStats;
        const raw = localStorage.getItem(key);
        const stats = raw ? JSON.parse(raw) : {};
        if (!stats[model]) stats[model] = {};
        stats[model].limited = isLimited ? true : false;
        localStorage.setItem(key, JSON.stringify(stats));
      } catch (error) {}
    },

    updateQuota(headers, options = {}) {
      try {
        const quota = {
          rpm: {
            remaining: parseInt(headers.get("x-ratelimit-remaining-requests")),
            limit: parseInt(headers.get("x-ratelimit-limit-requests")),
          },
          tpm: {
            remaining: parseInt(headers.get("x-ratelimit-remaining-tokens")),
            limit: parseInt(headers.get("x-ratelimit-limit-tokens")),
          },
          updated: Date.now(),
        };
        if (!isNaN(quota.rpm.limit)) {
          localStorage.setItem(
            config.storageKeys.geminiQuota,
            JSON.stringify(quota),
          );
          if (options.dispatchEvent) {
            window.dispatchEvent(
              new CustomEvent("gemini-quota-updated", { detail: quota }),
            );
          }
        }
      } catch (error) {}
    },

    async listModels(apiKey) {
      try {
        const res = await fetch(`${config.urls.geminiModels}?key=${apiKey}`);
        if (!res.ok) return null;
        return res.json();
      } catch (error) {
        return null;
      }
    },
  };
})();

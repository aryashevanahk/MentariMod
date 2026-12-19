(function () {
  window.MentariMod = window.MentariMod || {};
  window.MentariMod.config = Object.freeze({
    version: "1.1.0",
    label: "Mentari Mod v1.1.0",
    urls: Object.freeze({
      mentari: "https://mentari.unpam.ac.id",
      mentariApi: "https://mentari.unpam.ac.id/api",
      myUnpam: "https://my.unpam.ac.id",
      geminiModels:
        "https://generativelanguage.googleapis.com/v1beta/models",
    }),
    gemini: Object.freeze({
      defaultModel: "gemini-2.5-flash-lite",
      fallbackModels: Object.freeze(["gemini-2.5-flash", "gemini-2.0-flash-lite", "gemini-2.0-flash"]),
    }),
    storageKeys: Object.freeze({
      authToken: "mentari_auth_token",
      userInfo: "mentari_user_info",
      courseData: "mentari_course_data",
      lastUpdate: "mentari_last_update",
      geminiEnabled: "gemini_enabled",
      quizDelay: "mentari_quiz_delay",
      geminiModel: "gemini_model",
      geminiQuota: "gemini_quota",
      geminiApiKey: "geminiApiKey",
      geminiModelStats: "gemini_model_stats",
    }),
  });
})();

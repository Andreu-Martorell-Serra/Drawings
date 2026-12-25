(function () {
  const translations = {
    ca: {
      loginTitle: "Inicia sessió",
      loginIntro: "Accedeix als teus dibuixos i continua creant.",
      username: "Nom d'usuari",
      password: "Contrasenya",
      logIn: "Inicia sessió",
      noAccount: "No tens compte?",
      signUp: "Registra't",
      registerTitle: "Crea un compte",
      registerIntro: "Crea el teu espai per dibuixar i desar.",
      alreadyAccount: "Ja tens compte?",
      logInLink: "Inicia sessió",
      language: "Idioma",
      ca: "Català",
      en: "English",
      editorTitle: "Editor de dibuixos",
      history: "Historial",
      bin: "Paperera",
      help: "Ajuda",
      logOut: "Tanca sessió",
      tools: "Eines",
      drawingName: "Nom del dibuix:",
      width: "Amplada:",
      height: "Alçada:"
    },
    en: {
      loginTitle: "Log in",
      loginIntro: "Access your drawings and keep creating.",
      username: "Username",
      password: "Password",
      logIn: "Log in",
      noAccount: "Don't have an account?",
      signUp: "Sign up",
      registerTitle: "Create account",
      registerIntro: "Create your space to draw and save.",
      alreadyAccount: "Already have an account?",
      logInLink: "Log in",
      language: "Language",
      ca: "Català",
      en: "English",
      editorTitle: "Drawing Editor",
      history: "History",
      bin: "Trash",
      help: "Help",
      logOut: "Log out",
      tools: "Tools",
      drawingName: "Drawing name:",
      width: "Width:",
      height: "Height:"
    }
  };
  const saved = localStorage.getItem("drawings-language");
  let language = saved === "en" ? "en" : "ca";
  const t = (key) => translations[language][key] || translations.en[key] || key;
  function apply() {
    document.documentElement.lang = language;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      el.placeholder = t(el.dataset.i18nPlaceholder);
    });
  }
  function setLanguage(next) {
    language = next === "en" ? "en" : "ca";
    localStorage.setItem("drawings-language", language);
    apply();
  }
  window.drawingsI18n = { t, apply, setLanguage, getLanguage: () => language };
  document.addEventListener("DOMContentLoaded", () => {
    apply();
    document.querySelectorAll("[data-language-select]").forEach((select) => {
      select.value = language;
      select.addEventListener("change", () => setLanguage(select.value));
    });
  });
})();

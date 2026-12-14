// Google Analytics. Se activa solo cuando CONFIG.analytics tiene el identificador.
(() => {
  if (!/^G-[A-Z0-9]+$/.test(CONFIG.analytics) || /^(localhost|127\.)/.test(location.hostname)) return;
  window.dataLayer = [];
  window.gtag = function () { dataLayer.push(arguments); };
  gtag("js", new Date());
  // Solo cuenta visitas: sin señales ni datos para publicidad.
  gtag("config", CONFIG.analytics, { allow_google_signals: false, allow_ad_personalization_signals: false });
  const s = document.createElement("script");
  s.async = true;
  s.src = "https://www.googletagmanager.com/gtag/js?id=" + CONFIG.analytics;
  document.head.append(s);
  // Las pantallas son parte de una misma página: cada una se cuenta como evento (ver_resumen, ver_anio...).
  addEventListener("hashchange", () => setTimeout(() => { // espera a que cambie la pantalla
    const p = document.body.dataset.pantalla;
    if (p) gtag("event", "ver_" + p);
  }));
})();

// Pronóstico de Open-Meteo: gratuito para uso no comercial y sin clave.
const Clima = (() => {
  const CODIGOS = {
    0: ["Despejado", "sol"], 1: ["Mayormente despejado", "sol"], 2: ["Parcialmente nublado", "algo"], 3: ["Nublado", "nube"],
    45: ["Niebla", "niebla"], 48: ["Niebla con escarcha", "niebla"],
    51: ["Llovizna débil", "lluvia"], 53: ["Llovizna", "lluvia"], 55: ["Llovizna fuerte", "lluvia"], 56: ["Llovizna helada", "lluvia"], 57: ["Llovizna helada", "lluvia"],
    61: ["Lluvia débil", "lluvia"], 63: ["Lluvia", "lluvia"], 65: ["Lluvia fuerte", "lluvia"], 66: ["Lluvia helada", "lluvia"], 67: ["Lluvia helada", "lluvia"],
    71: ["Nieve débil", "nieve"], 73: ["Nieve", "nieve"], 75: ["Nieve fuerte", "nieve"], 77: ["Nieve", "nieve"], 85: ["Nieve", "nieve"], 86: ["Nieve fuerte", "nieve"],
    80: ["Chaparrones débiles", "lluvia"], 81: ["Chaparrones", "lluvia"], 82: ["Chaparrones fuertes", "lluvia"],
    95: ["Tormentas", "tormenta"], 96: ["Tormentas con granizo", "tormenta"], 99: ["Tormentas con granizo", "tormenta"],
  };
  const VIENTOS = ["norte", "noreste", "este", "sudeste", "sur", "sudoeste", "oeste", "noroeste"];
  const texto = c => (CODIGOS[c] || ["Sin datos"])[0];
  const viento = grados => VIENTOS[Math.round(grados / 45) % 8];

  const nube = `<path class="i-nube" d="M14 33h21a7.5 7.5 0 0 0 .8-15A12 12 0 0 0 13 15.5 8.8 8.8 0 0 0 14 33z"/>`;
  const rayos = Array.from({ length: 8 }, (_, i) => `<path d="M24 3v5" transform="rotate(${i * 45} 24 24)"/>`).join("");
  const DIBUJOS = {
    sol: `<circle class="i-sol" cx="24" cy="24" r="10"/><g class="i-rayo">${rayos}</g>`,
    luna: `<path class="i-sol" d="M30 7a17 17 0 1 0 11 24A15 15 0 0 1 30 7z"/>`,
    algo: `<circle class="i-sol" cx="33" cy="15" r="9"/><g transform="translate(-3 6)">${nube}</g>`,
    algonoche: `<path class="i-sol" d="M34 4a11 11 0 1 0 10 15A10 10 0 0 1 34 4z"/><g transform="translate(-3 6)">${nube}</g>`,
    nube: `<g transform="translate(0 2)">${nube}</g>`,
    niebla: `<g transform="translate(0 -6)">${nube}</g><path class="i-linea" d="M9 34h30M13 41h22"/>`,
    lluvia: `<g transform="translate(0 -5)">${nube}</g><path class="i-gota" d="M16 33l-3 8M25 33l-3 8M34 33l-3 8"/>`,
    tormenta: `<g transform="translate(0 -5)">${nube}</g><path class="i-sol" d="M26 26l-8 11h6l-2 9 9-12h-6l3-8z"/>`,
    nieve: `<g transform="translate(0 -5)">${nube}</g><g class="i-copo"><circle cx="15" cy="37" r="2.5"/><circle cx="24" cy="41" r="2.5"/><circle cx="33" cy="37" r="2.5"/></g>`,
  };
  function icono(codigo, deNoche) {
    let d = (CODIGOS[codigo] || [0, "nube"])[1];
    if (deNoche) d = { sol: "luna", algo: "algonoche" }[d] || d;
    return `<svg class="icono" viewBox="0 0 48 48" aria-hidden="true">${DIBUJOS[d]}</svg>`;
  }

  // Se vuelve a pedir recién a los 30 minutos.
  let pedido = null, cuando = 0;
  function pronostico() {
    if (pedido && Date.now() - cuando < 30 * 60000) return pedido;
    const q = new URLSearchParams({
      latitude: CONFIG.latitud, longitude: CONFIG.longitud, timezone: CONFIG.zona, forecast_days: 7,
      current: "temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,is_day,wind_speed_10m,wind_direction_10m",
      daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max",
    });
    cuando = Date.now();
    pedido = Datos.traer("https://api.open-meteo.com/v1/forecast?" + q).then(t => {
      const { current: c, daily: d } = JSON.parse(t);
      return {
        ahora: { temp: c.temperature_2m, sensacion: c.apparent_temperature, humedad: c.relative_humidity_2m, codigo: c.weather_code, noche: !c.is_day, viento: c.wind_speed_10m, desde: viento(c.wind_direction_10m) },
        dias: d.time.map((f, i) => { const [a, m, dia] = f.split("-").map(Number); return { a, m, d: dia, codigo: d.weather_code[i], max: d.temperature_2m_max[i], min: d.temperature_2m_min[i], mm: d.precipitation_sum[i], prob: d.precipitation_probability_max[i] }; }),
      };
    });
    pedido.catch(() => { pedido = null; });
    return pedido;
  }
  // Foto de la portada según el cielo de este momento.
  const FOTOS = { sol: "despejado", algo: "algo-nublado", nube: "nublado", niebla: "nublado" };
  const foto = (codigo, deNoche) => deNoche ? "noche" : FOTOS[(CODIGOS[codigo] || [0, "nube"])[1]] || "lluvia";
  return { pronostico, icono, texto, foto };
})();

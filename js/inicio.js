// Página de inicio: pronóstico y lluvia caída en lo que va del día.
const grados = v => `${Math.round(v)}°`;
const diaSemana = f => SEMANA[new Date(Date.UTC(f.a, f.m - 1, f.d)).getUTCDay()];
const esperada = mm => !mm ? "0 mm" : mm < 1 ? "menos de 1 mm" : `${Math.round(mm)} mm`;

function inicio() {
  main.innerHTML = `
  <section class="tormenta clima"><div class="ancho">
    <h1>El tiempo en Las Parejas</h1>
    <div id="clima" aria-live="polite"><p class="espera">Buscando el pronóstico…</p></div>
  </div></section>
  <section class="ancho bloque" id="caida" aria-live="polite"></section>
  <section class="ancho bloque"><h2>Lluvia de los últimos 30 días</h2><p id="treinta-texto"></p><div class="grafico" id="treinta"></div></section>`;
  dibujar(pintarTreinta);
  pintarCaida();
  pintarClima();
}

function pintarClima() {
  const lugar = $("#clima");
  Clima.pronostico().then(({ ahora, dias }) => {
    const { hoy } = Datos, i = Math.max(0, dias.findIndex(x => x.a === hoy.a && x.m === hoy.m && x.d === hoy.d));
    const h = dias[i], sig = dias.slice(i + 1);
    const prob = x => x.prob == null ? "" : `${x.prob}%`;
    lugar.innerHTML = `
      <div class="hoy">
        <div class="ahora">${Clima.icono(ahora.codigo, ahora.noche)}
          <div><h2>Ahora</h2><p class="temp">${grados(ahora.temp)}</p><p>${Clima.texto(ahora.codigo)}. Sensación térmica: ${grados(ahora.sensacion)}.</p>
            <p class="nota">Viento: ${Math.round(ahora.viento)} km/h del ${ahora.desde}. Humedad: ${Math.round(ahora.humedad)}%.</p></div></div>
        <div class="previsto"><h2>Pronóstico para hoy, ${diaSemana(h)} ${h.d}</h2>
          <p class="que">${Clima.texto(h.codigo)}</p>
          <dl><div><dt>Máxima</dt><dd>${grados(h.max)}</dd></div><div><dt>Mínima</dt><dd>${grados(h.min)}</dd></div>
            <div><dt>Probabilidad de lluvia</dt><dd>${prob(h) || "sin dato"}</dd></div><div><dt>Lluvia esperada</dt><dd>${esperada(h.mm)}</dd></div></dl></div>
      </div>
      <h2 class="sub">Próximos días</h2>
      <ol class="proximos">${sig.map(x => `<li><h3>${mayus(diaSemana(x))} ${x.d}</h3>${Clima.icono(x.codigo)}
        <p class="que">${Clima.texto(x.codigo)}</p><p class="rango"><b>${grados(x.max)}</b> <span>${grados(x.min)}</span></p>
        <p class="agua">${prob(x) ? `Lluvia: ${prob(x)}` : ""}${x.mm ? `<br>${esperada(x.mm)}` : ""}</p></li>`).join("")}</ol>
      <p class="nota">Pronóstico de <a href="https://open-meteo.com/" rel="noopener">Open-Meteo.com</a>. La lluvia esperada es una estimación; la caída se mide en el pluviómetro.</p>`;
  }).catch(e => {
    console.warn("No se pudo leer el pronóstico.", e);
    lugar.innerHTML = `<p class="espera">El pronóstico no está disponible en este momento. Probá de nuevo en unos minutos.</p>`;
  });
}

// Pluviómetro con el nivel del agua.
function pluviometro(mm) {
  const tope = [25, 50, 100, 150, 250].find(t => mm <= t) || Math.ceil(mm / 100) * 100;
  const alto = 220, y = v => 14 + alto * (1 - v / tope), marcas = [0, 1, 2, 3, 4, 5].map(i => i * tope / 5);
  return `<svg class="pluvio" viewBox="0 0 130 250" role="img" aria-label="Pluviómetro: ${mm} mm">
    <rect class="vidrio" x="12" y="14" width="64" height="${alto}"/>
    ${mm ? `<rect class="nivel" x="12" y="${y(mm)}" width="64" height="${alto - y(mm) + 14}"/>` : ""}
    <path class="borde" d="M6 8q6 2 6 10V${alto + 14}h64V18q0-8 6-10"/>
    ${marcas.map(v => `<path class="marca" d="M62 ${y(v)}h14"/><text class="eje" x="86" y="${y(v) + 4}">${v}</text>`).join("")}</svg>`;
}

// Si el total de hoy ya está en la hoja Lluvias, vale ese, salvo que haya seguido lloviendo.
function lluviaDeHoy() {
  const anotado = Datos.porDia.get(Datos.hoy.n) || 0, parcial = Datos.ahora ? Datos.ahora.mm : 0;
  const cerrado = anotado > 0 && anotado >= parcial;
  return { anotado, parcial, cerrado, mm: cerrado ? anotado : parcial };
}

// Un día por barra, hasta hoy inclusive.
function pintarTreinta() {
  const { hoy } = Datos, deHoy = lluviaDeHoy();
  const dias = Array.from({ length: 30 }, (_, i) => {
    const n = hoy.n - 29 + i, f = Datos.desdeNro(n), esHoy = n === hoy.n;
    return { f, esHoy, mm: esHoy ? deHoy.mm : Datos.porDia.get(n) || 0 };
  });
  const total = Datos.suma(dias.map(x => x.mm)), con = dias.filter(x => x.mm).length;
  const corta = f => `${f.d} de ${MESES[f.m - 1]}`, periodo = `del ${corta(dias[0].f)} al ${corta(hoy)}`;
  $("#treinta-texto").textContent = con ? `${total === 1 ? "Cayó" : "Cayeron"} ${nro(total)} mm en ${plural(con, "día", "días")} de lluvia, ${periodo}.` : `No llovió ${periodo}.`;
  Graficos.barras($("#treinta"), { alto: 280, desdeFin: true,
    titulo: `Lluvia por día, ${periodo}: ${dias.filter(x => x.mm).map(x => `${corta(x.f)}, ${x.mm} mm`).join("; ") || "sin lluvias"}`,
    datos: dias.map(x => ({ et: `${x.f.d} ${MESES_CORTOS[x.f.m - 1]}`, v: x.mm, marca: x.mm > 0,
      globo: `<b>${mayus(diaSemana(x.f))} ${corta(x.f)}</b><span>${x.mm ? x.mm + " mm" : "Sin lluvia"}${x.esHoy && !deHoy.cerrado ? " hasta el momento" : ""}</span>` })) });
}

function pintarCaida() {
  const lugar = $("#caida"), { hoy, ahora } = Datos, hora = Datos.reloj().h;
  if (!lugar) return;
  const { anotado, parcial, cerrado, mm } = lluviaDeHoy();
  const titulo = cerrado ? "Lluvia caída hoy" : `Lluvia caída hoy hasta las ${hora}:00`;
  const detalle = cerrado ? "Es el total registrado para hoy." : !ahora ? "No se pudo leer el dato en este momento. Probá de nuevo en unos minutos."
    : !mm ? "Hoy no llovió hasta el momento." : ahora.medida ? `Última medición: ${ahora.medida}.` : "El día todavía no terminó.";
  const suma = cerrado ? 0 : Math.max(0, parcial - anotado), mes = Datos.mes[hoy.a][hoy.m - 1] + suma, anual = Datos.total[hoy.a] + suma;
  lugar.innerHTML = `<div class="caida">${pluviometro(mm)}
    <div><h2>${titulo}</h2><p class="milimetros">${!ahora && !cerrado ? "Sin dato" : `${nro(mm)} <small>mm</small>`}</p><p>${detalle}</p></div>
    <table class="simple"><tbody><tr><th scope="row">En ${MESES[hoy.m - 1]}<small>Promedio del mes: ${nro(Datos.promedioMes(hoy.m))} mm</small></th><td>${nro(mes)} mm</td></tr>
      <tr><th scope="row">En ${hoy.a}<small>Promedio anual: ${nro(Datos.promedioAnual())} mm</small></th><td>${nro(anual)} mm</td></tr></tbody></table></div>
    <p class="seguir"><a class="boton" href="#resumen">Ver los últimos 3 meses</a> <a class="boton" href="#consultas">Hacer una consulta</a></p>`;
}

// Con la página abierta, el dato y la hora se actualizan cada 5 minutos.
async function refrescar() {
  if (document.hidden || !$("#caida")) return;
  const r = Datos.reloj();
  if (Datos.nroDia(r.a, r.m, r.d) > Datos.hoy.n) return location.reload();
  await Datos.leerAhora();
  if (!$("#caida")) return; // cambió de pantalla mientras se leía
  pintarCaida();
  pintarTreinta();
  pintarClima();
}
setInterval(refrescar, 5 * 60000);
document.addEventListener("visibilitychange", refrescar);

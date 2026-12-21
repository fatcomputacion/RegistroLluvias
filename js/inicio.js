// Página de inicio: pronóstico y lluvia caída en lo que va del día.
const grados = v => `${Math.round(v)}°`;
const diaSemana = f => SEMANA[new Date(Date.UTC(f.a, f.m - 1, f.d)).getUTCDay()];
const esperada = mm => !mm ? "0 mm" : mm < 1 ? "menos de 1 mm" : `${Math.round(mm)} mm`;

function inicio() {
  main.innerHTML = `
  <section class="entrada">
    <div class="foto" id="cielo"></div>
    <div class="ancho">
      <div class="ahora" id="ahora" aria-live="polite"></div>
      <div class="cartel">
        <h1><span>Establecimiento</span> <span>El Chavo</span></h1>
        <p>El tiempo y las lluvias de Las Parejas, Santa Fe.</p>
        <p class="memoria"><a href="#homenaje">En homenaje a Miguel Tamburi y Liliana Giustozzi</a></p>
      </div>
    </div>
  </section>
  <section class="pronostico"><div class="ancho" id="clima" aria-live="polite"><h2>Pronóstico</h2><p class="espera">Buscando el pronóstico…</p></div></section>
  <section class="ancho bloque" id="caida" aria-live="polite"></section>
  <section class="ancho bloque treinta"><h2>Lluvia de los últimos 30 días</h2><p id="treinta-texto"></p><div class="grafico" id="treinta"></div></section>
  <section class="homenaje" id="homenaje">
    <div class="foto">${fotoDe("tranquera", "Una tranquera, un molino y árboles al amanecer en la pampa húmeda", true)}<img class="padres" src="img/homenaje.webp" width="1200" height="1237" alt="Miguel Tamburi y Liliana Giustozzi, abrazados" loading="lazy"></div>
    <div class="ancho"><div>
      <h2>En homenaje a <span>Miguel Tamburi</span> y <span>Liliana Giustozzi</span></h2>
      <p>Mi papá y mi mamá empezaron a anotar las lluvias hace más de 40 años. Hoy las sigo anotando yo, y cada milímetro es una manera de tenerlos cerca.</p>
    </div></div>
  </section>`;
  dibujar(pintarTreinta);
  pintarCaida();
  return pintarClima();
}

// En pantallas verticales se usa el recorte alto de la misma foto.
const fotoDe = (nombre, alt, despues) => `<picture><source media="(max-width: 800px)" srcset="img/${nombre}-alto.webp"><img src="img/${nombre}.webp" alt="${alt}"${despues ? ' loading="lazy"' : ""}></picture>`;
function ponerCielo(nombre) {
  const lugar = $("#cielo");
  if (!lugar || lugar.dataset.foto === nombre) return;
  lugar.dataset.foto = nombre;
  lugar.innerHTML = fotoDe(nombre, "");
}

function pintarClima() {
  return Clima.pronostico().then(({ ahora, dias }) => {
    const lugar = $("#clima");
    if (!lugar) return; // cambió de pantalla mientras se leía
    const { hoy } = Datos, i = Math.max(0, dias.findIndex(x => x.a === hoy.a && x.m === hoy.m && x.d === hoy.d));
    const lista = dias.slice(i), tope = Math.max(30, ...lista.map(x => x.mm || 0));
    const lluvia = x => !x.mm && !x.prob ? "Sin lluvia" : `${x.prob == null ? "" : `<b>${x.prob}%</b> `}${esperada(x.mm)}`;
    ponerCielo(Clima.foto(ahora.codigo, ahora.noche));
    $("#ahora").innerHTML = `<p class="temp">${grados(ahora.temp)}</p>
      <div><p class="que">${Clima.texto(ahora.codigo)}</p><p>Sensación térmica: ${grados(ahora.sensacion)}. Humedad: ${Math.round(ahora.humedad)}%.<br>Viento: ${Math.round(ahora.viento)} km/h del ${ahora.desde}.</p></div>`;
    lugar.innerHTML = `
      <h2>Pronóstico para ${lista.length} días</h2>
      <ol class="dias">${lista.map((x, k) => `<li${k ? "" : ' class="hoy"'}><h3>${k ? "" : "Hoy, "}${k ? mayus(diaSemana(x)) : diaSemana(x)} ${x.d}</h3>${Clima.icono(x.codigo)}
        <p class="que">${Clima.texto(x.codigo)}</p><p class="rango"><span class="oculto">Máxima </span><b>${grados(x.max)}</b> <span class="oculto">Mínima </span><span>${grados(x.min)}</span></p>
        <p class="agua"><span class="oculto">Probabilidad y cantidad de lluvia: </span>${lluvia(x)}</p><div class="tanque" aria-hidden="true"><i style="--k:${k};--v:${((x.mm || 0) / tope).toFixed(3)}"></i></div></li>`).join("")}</ol>
      <p class="nota">El porcentaje es la probabilidad de lluvia, y los milímetros, la cantidad esperada. Pronóstico de <a href="https://open-meteo.com/" rel="noopener">Open-Meteo.com</a>.</p>`;
  }).catch(e => {
    console.warn("No se pudo leer el pronóstico.", e);
    if (!$("#clima")) return;
    ponerCielo("lluvia");
    $("#ahora").innerHTML = "";
    $("#clima").innerHTML = `<h2>Pronóstico</h2><p class="espera">No está disponible en este momento. Probá de nuevo en unos minutos.</p>`;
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
    ${marcas.map(v => `<path class="rayita" d="M62 ${y(v)}h14"/><text class="eje" x="86" y="${y(v) + 4}">${v}</text>`).join("")}</svg>`;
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
  // La hora es la que se anota en la planilla; si no hay, la del reloj.
  const titulo = cerrado ? "Lluvia caída hoy" : `Lluvia caída hoy hasta las ${ahora && ahora.medida || hora + ":00"}`;
  const detalle = cerrado ? "Es el total registrado para hoy." : !ahora ? "No se pudo leer el dato en este momento. Probá de nuevo en unos minutos."
    : !mm ? "Hoy no llovió hasta el momento." : "El día todavía no terminó.";
  const suma = cerrado ? 0 : Math.max(0, parcial - anotado), mes = Datos.mes[hoy.a][hoy.m - 1] + suma, anual = Datos.total[hoy.a] + suma;
  lugar.innerHTML = `<div class="caida">${pluviometro(mm)}
    <div><h2>${titulo}</h2><p class="milimetros${!ahora && !cerrado ? " sin" : ""}">${!ahora && !cerrado ? "Sin dato" : `${nro(mm)} <small>mm</small>`}</p><p>${detalle}</p></div>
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

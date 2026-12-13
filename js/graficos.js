// Gráficos en SVG, sin bibliotecas.
const Graficos = (() => {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const nro = v => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ".");
  const globo = document.getElementById("globo");

  function mostrarGlobo(html, x, y) {
    globo.innerHTML = html; globo.hidden = false;
    const r = globo.getBoundingClientRect();
    globo.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, x - r.width / 2)) + "px";
    globo.style.top = (y - r.height - 14 < 8 ? y + 18 : y - r.height - 14) + "px";
  }
  const ocultarGlobo = () => { globo.hidden = true; };
  addEventListener("scroll", ocultarGlobo, { passive: true });

  // Coloca el SVG y traduce la posición del puntero a coordenadas del dibujo.
  function montar(el, W, H, interior, titulo, alMover, alTocar) {
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(titulo)}">${interior}</svg>`;
    const svg = el.firstChild;
    const punto = e => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
    const mover = e => { const h = alMover(...punto(e), svg); h ? mostrarGlobo(h, e.clientX, e.clientY) : ocultarGlobo(); };
    svg.addEventListener("pointermove", mover);
    svg.addEventListener("pointerdown", mover);
    // Con el dedo, el dato queda a la vista después de levantarlo.
    svg.addEventListener("pointerleave", e => { if (e.pointerType !== "touch") { ocultarGlobo(); alMover(-99, -99, svg); } });
    if (alTocar) { svg.style.cursor = "pointer"; svg.addEventListener("click", e => alTocar(...punto(e), e.pointerType === "touch")); }
  }
  let papel = false;
  const enPapel = v => { papel = v; };
  const ancho = el => papel ? (el.closest(".tres") ? 280 : el.closest(".dos") ? 480 : 720) : Math.max(280, Math.round(el.clientWidth || 800));

  function escala(max) {
    const paso = [10, 20, 25, 50, 100, 200, 250, 500, 1000].find(p => max / p <= 5) || 2000;
    const tope = Math.max(paso, Math.ceil(max / paso) * paso);
    return { tope, marcas: Array.from({ length: Math.round(tope / paso) + 1 }, (_, i) => i * paso) };
  }
  const ejeY = (marcas, y, iz, der) => marcas.map(v => `<line class="guia" x1="${iz}" x2="${der}" y1="${y(v)}" y2="${y(v)}"/><text class="eje" x="${iz - 8}" y="${y(v) + 4}" text-anchor="end">${nro(v)}</text>`).join("");

  // Barra con el extremo redondeado y la base recta.
  function barra(x, y, w, h, clase, haciaAbajo) {
    if (h <= 0) return "";
    const r = Math.min(4, w / 2, h);
    return haciaAbajo
      ? `<path class="${clase}" d="M${x} ${y}h${w}v${h - r}q0 ${r} ${-r} ${r}h${-(w - 2 * r)}q${-r} 0 ${-r} ${-r}z"/>`
      : `<path class="${clase}" d="M${x} ${y + h}v${-(h - r)}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - r}z"/>`;
  }

  // datos: [{ et, v, clase, ref, marca, globo }]. media: { v, texto }
  function barras(el, { datos, media, titulo, alto = 300, alTocar, desdeFin }) {
    const W = ancho(el), H = alto, iz = 44, de = 12, ar = 26, ab = 28;
    const { tope, marcas } = escala(Math.max(...datos.map(d => Math.max(d.v, d.ref || 0)), media ? media.v : 0));
    const y = v => ar + (H - ar - ab) * (1 - v / tope);
    const banda = (W - iz - de) / datos.length, g = Math.max(2, Math.min(24, banda - Math.max(2, banda * .28)));
    const cada = Math.ceil((Math.max(...datos.map(d => d.et.length)) * 7.5 + 6) / banda);
    let s = ejeY(marcas, y, iz, W - de);
    datos.forEach((d, i) => {
      const x = iz + banda * (i + .5);
      s += barra(x - g / 2, y(d.v), g, y(0) - y(d.v), "dato " + (d.clase || ""));
      if (d.ref != null) s += `<line class="ref" x1="${x - banda * .42}" x2="${x + banda * .42}" y1="${y(d.ref)}" y2="${y(d.ref)}"/>`;
      if ((desdeFin ? datos.length - 1 - i : i) % cada === 0) s += `<text class="eje" x="${x}" y="${H - 8}" text-anchor="middle">${d.et}</text>`;
      if (d.marca) s += `<text class="valor" x="${x}" y="${y(d.v) - 7}" text-anchor="middle">${nro(d.v)}</text>`;
    });
    if (media) s += `<line class="ref" x1="${iz}" x2="${W - de}" y1="${y(media.v)}" y2="${y(media.v)}"/>`;
    const cual = px => { const i = Math.floor((px - iz) / banda); return px >= iz && datos[i] ? i : -1; };
    montar(el, W, H, s, titulo, px => { const i = cual(px); return i < 0 ? null : datos[i].globo; },
      alTocar && (px => { const i = cual(px); if (i >= 0) alTocar(i); }));
  }

  // Los días del mes: la lluvia cae desde la línea superior.
  function mesQueCae(el, { dias, tope, titulo, globoDia }) {
    const W = ancho(el), H = 190, ar = 22, banda = W / dias.length, g = Math.min(14, banda - 2);
    let s = `<line class="cielo" x1="0" x2="${W}" y1="${ar}" y2="${ar}"/>`;
    dias.forEach((d, i) => {
      const x = banda * (i + .5), h = d.mm / tope * (H - ar - 22), fin = i + 1 === dias.length;
      if (d.mm) s += barra(x - g / 2, ar, g, h, "gota" + (d.ultima ? " ultima" : ""), true) + `<text class="mm" x="${x}" y="${ar + h + 16}" text-anchor="middle">${d.mm}</text>`;
      if (i === 0 || i === 9 || i === 19 || fin) s += `<text class="dia" x="${i === 0 ? 0 : fin ? W : x}" y="13" text-anchor="${i === 0 ? "start" : fin ? "end" : "middle"}">${i + 1}</text>`;
    });
    montar(el, W, H, s, titulo, px => { const i = Math.floor(px / banda); return dias[i] && !dias[i].futuro ? globoDia(i + 1, dias[i].mm) : null; });
  }

  // series: [{ nombre, valores (por posición en el año), clase }]
  function lineas(el, { series, titulo, etiquetaDia, alto = 340 }) {
    const W = ancho(el), H = alto, iz = 48, de = 8, ar = 14, ab = 28;
    const { tope, marcas } = escala(Math.max(...series.flatMap(s => s.valores)));
    const x = i => iz + (W - iz - de) * i / 365, y = v => ar + (H - ar - ab) * (1 - v / tope);
    let s = ejeY(marcas, y, iz, W - de);
    MESES_CORTOS.forEach((m, i) => { s += `<text class="eje" x="${x(Datos.posicion(i + 1, 15))}" y="${H - 8}" text-anchor="middle">${W < 480 ? m[0].toUpperCase() : m}</text>`; });
    for (const z of series) s += `<path class="linea ${z.clase}" d="M${z.valores.map((v, i) => x(i).toFixed(1) + " " + y(v).toFixed(1)).join("L")}"/>`;
    for (const z of series) if (z.clase !== "media") { const k = z.valores.length - 1; s += `<circle class="punta ${z.clase}" cx="${x(k)}" cy="${y(z.valores[k])}" r="5"/>`; }
    s += `<line class="cursor" y1="${ar}" y2="${H - ab}" x1="-99" x2="-99" visibility="hidden"/>`;
    montar(el, W, H, s, titulo, (px, py, svg) => {
      const i = Math.round((px - iz) / (W - iz - de) * 365), c = svg.querySelector(".cursor"), ok = i >= 0 && i < 366;
      c.setAttribute("visibility", ok ? "visible" : "hidden");
      if (!ok) return null;
      c.setAttribute("x1", x(i)); c.setAttribute("x2", x(i));
      return `<b>Hasta el ${etiquetaDia(i)}</b>` + series.filter(z => z.valores[i] != null).map(z => `<span><i class="clave ${z.clase}"></i>${esc(z.nombre)}: ${nro(z.valores[i])} mm</span>`).join("");
    });
  }

  // Cada lluvia registrada: una fila por año, un círculo por día de lluvia.
  function campo(el, { registros, anios, titulo, globoDia, alTocar }) {
    const W = ancho(el), chico = W < 600, iz = 40, de = 12, ar = 26, paso = chico ? 11 : 15, H = ar + paso * anios.length + 14;
    const x = p => iz + (W - iz - de) * p / 365, y = a => ar + paso * (a - anios[0] + .5);
    const radio = mm => Math.max(1.2, Math.sqrt(mm) * (chico ? .62 : .9));
    let s = MESES_CORTOS.map((m, i) => { const a = x(Datos.posicion(i + 1, 1)); return `<line class="guia" x1="${a}" x2="${a}" y1="${ar - 4}" y2="${H}"/><text class="eje" x="${a + 4}" y="14">${chico ? m[0].toUpperCase() : m}</text>`; }).join("");
    for (const a of anios) if (a % 5 === 0 || a === anios[0] && a % 5 < 4) s += `<text class="eje" x="${iz - 8}" y="${y(a) + 4}" text-anchor="end">${a}</text>`;
    const puntos = registros.map(r => ({ r, x: x(Datos.posicion(r.m, r.d)), y: y(r.a) }));
    s += puntos.map(p => `<circle class="charco" cx="${p.x.toFixed(1)}" cy="${p.y}" r="${radio(p.r.mm).toFixed(1)}"/>`).join("") + `<circle class="anillo" r="0"/>`;
    const cerca = (px, py) => { let m = null, dm = 14 * 14; for (const p of puntos) { const d = (p.x - px) ** 2 + (p.y - py) ** 2; if (d < dm) { dm = d; m = p; } } return m; };
    montar(el, W, H, s, titulo, (px, py, svg) => {
      const p = cerca(px, py), c = svg.querySelector(".anillo");
      c.setAttribute("r", p ? radio(p.r.mm) + 2.5 : 0);
      if (p) { c.setAttribute("cx", p.x); c.setAttribute("cy", p.y); }
      return p ? globoDia(p.r) : null;
    }, (px, py, dedo) => { const a = anios[Math.floor((py - ar) / paso)]; if (a && !dedo) alTocar(a); });
  }

  return { enPapel, barras, mesQueCae, lineas, campo, nro, ocultarGlobo };
})();

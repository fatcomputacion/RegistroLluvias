// Tarjeta para compartir el resultado de una consulta.
// Se dibuja en el navegador del visitante: la fecha de nacimiento no sale de ahí hasta que decide compartirla.
const Compartir = (() => {
  const W = 1080, H = 1350, M = 80;
  const SITIO = "https://fatcomputacion.com.ar/lluvias/";
  const logo = new Image(); logo.src = "img/burro.svg?v=2";
  const letra = (px, titulo) => titulo ? `700 ${px}px "Barlow Condensed", sans-serif` : `600 ${px}px Barlow, sans-serif`;

  // datos: { seco, renglones: [[texto, tamaño máximo, esTitulo]], lema, frase, pagina, titulo, archivo }
  function dibujar(lienzo, { seco, renglones, lema }) {
    const c = lienzo.getContext("2d"), alto = H - 270;
    c.fillStyle = seco ? "#F2BE4B" : "#14587D"; c.fillRect(0, 0, W, H);
    if (seco) { // sol
      c.fillStyle = "#FFD98A"; c.beginPath(); c.arc(W - 120, 150, 330, 0, 7); c.fill();
    } else { // gotas
      c.strokeStyle = "#2A7FAE"; c.lineWidth = 9; c.lineCap = "round"; c.beginPath();
      for (let f = 0; f < 10; f++) for (let k = 0; k < 8; k++) {
        const x = k * 150 + (f % 2) * 75 + 20, y = f * 120 - 30 + (k * 37) % 50;
        c.moveTo(x, y); c.lineTo(x - 18, y + 54);
      }
      c.stroke();
    }
    // Cada renglón se achica hasta entrar en el ancho; después el conjunto se centra en el alto.
    const medir = (texto, px, titulo) => { c.font = letra(px, titulo); return Math.min(px, Math.floor(px * (W - 2 * M) / c.measureText(texto).width)); };
    const l = renglones.map(([texto, px, titulo]) => { const t = medir(texto, px, titulo); return { texto, t, titulo, paso: t * (titulo ? 1.06 : 1.4) }; });
    let y = (alto - l.reduce((s, x) => s + x.paso, 0)) / 2;
    c.fillStyle = seco ? "#14241A" : "#FFFFFF"; c.textBaseline = "alphabetic";
    for (const x of l) { y += x.paso; c.font = letra(x.t, x.titulo); c.fillText(x.texto, M, y - x.t * .15); }
    c.fillStyle = "#17301F"; c.fillRect(0, alto, W, 270);
    if (logo.naturalWidth) c.drawImage(logo, M, H - 205, 140, 140);
    c.fillStyle = "#FFFFFF"; c.font = letra(60, true); c.fillText(lema, M + 175, H - 140);
    c.font = letra(34); c.fillText("fatcomputacion.com.ar/lluvias", M + 175, H - 85);
  }

  // Completa el lugar con la vista previa y los botones.
  async function montar(lugar, datos) {
    const enlace = SITIO + datos.pagina;
    lugar.innerHTML = `<canvas width="${W}" height="${H}" role="img" aria-label="Tarjeta con el resultado para compartir"></canvas>
      <div><h2>${datos.titulo}</h2><p class="como"></p>
      <p class="botones"><button type="button" class="boton" data-imagen disabled>Preparando…</button>
        <a class="boton" data-red="facebook" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(enlace)}">Facebook</a>
        <a class="boton" data-red="whatsapp" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`${datos.frase} ${enlace}`)}">WhatsApp</a></p>
      <p class="estado" role="status"></p></div>`;
    const lienzo = lugar.querySelector("canvas"), boton = lugar.querySelector("[data-imagen]"), estado = lugar.querySelector(".estado");
    const contar = red => window.gtag?.("event", "share", { method: red }); // solo la red, nunca la fecha
    lugar.querySelectorAll("[data-red]").forEach(a => a.addEventListener("click", () => contar(a.dataset.red)));

    await Promise.allSettled([document.fonts.load(letra(100, true)), document.fonts.load(letra(40)), logo.decode()]);
    dibujar(lienzo, datos);
    // La imagen queda lista de antemano: el celular solo deja compartir en el momento del toque.
    const blob = await new Promise(r => lienzo.toBlob(r, "image/png"));
    if (!blob || !boton.isConnected) return;
    const archivo = new File([blob], `${datos.archivo}.png`, { type: "image/png" });
    const tactil = matchMedia("(pointer: coarse)").matches && !!navigator.canShare?.({ files: [archivo] });
    // El navegador interno de Facebook e Instagram no deja compartir ni guardar archivos.
    if (!tactil && /FBAN|FBAV|Instagram/.test(navigator.userAgent)) {
      boton.remove();
      lugar.querySelector(".como").textContent = "Para guardar la imagen, abrí esta página en Chrome o Safari desde el menú de arriba, o sacale una captura.";
      return;
    }
    boton.textContent = tactil ? "Compartir imagen" : "Descargar imagen";
    lugar.querySelector(".como").textContent = tactil
      ? "Tocá Compartir imagen y elegí Instagram, Facebook o la aplicación que quieras."
      : "Descargá la imagen para subirla a Instagram o Facebook.";
    boton.disabled = false;
    boton.onclick = async () => {
      estado.textContent = "";
      if (tactil) {
        try { await navigator.share({ files: [archivo] }); contar("imagen"); return; }
        catch (e) { if (e.name === "AbortError") return; } // cerró el menú; con otro error, se descarga
      }
      const a = document.createElement("a"), url = URL.createObjectURL(blob);
      a.href = url; a.download = archivo.name; document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      estado.textContent = "La imagen quedó en tus descargas.";
      contar("descarga");
    };
  }
  return { montar };
})();

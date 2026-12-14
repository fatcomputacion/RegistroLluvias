// Tarjeta para compartir el resultado del día de nacimiento.
// Se dibuja en el navegador del visitante: la fecha no se manda a ningún lado hasta que decide compartirla.
const Compartir = (() => {
  const W = 1080, H = 1350, M = 80;
  const ENLACE = "https://fatcomputacion.com.ar/lluvias/nacimiento/";
  const logo = new Image(); logo.src = "img/burro.svg?v=2";
  const letra = (px, titulo) => titulo ? `700 ${px}px "Barlow Condensed", sans-serif` : `600 ${px}px Barlow, sans-serif`;

  function dibujar(lienzo, { mm, dia, lugar }) {
    const c = lienzo.getContext("2d"), tinta = mm ? "#FFFFFF" : "#14241A";
    c.fillStyle = mm ? "#14587D" : "#F2BE4B"; c.fillRect(0, 0, W, H);
    if (mm) { // gotas
      c.strokeStyle = "#2A7FAE"; c.lineWidth = 9; c.lineCap = "round"; c.beginPath();
      for (let f = 0; f < 10; f++) for (let k = 0; k < 8; k++) {
        const x = k * 150 + (f % 2) * 75 + 20, y = f * 120 - 30 + (k * 37) % 50;
        c.moveTo(x, y); c.lineTo(x - 18, y + 54);
      }
      c.stroke();
    } else { // sol
      c.fillStyle = "#FFD98A"; c.beginPath(); c.arc(W - 120, 150, 330, 0, 7); c.fill();
    }
    // Achica la letra hasta que el renglón entre en el ancho.
    const renglon = (texto, y, px, titulo) => {
      c.font = letra(px, titulo);
      const ancho = c.measureText(texto).width;
      if (ancho > W - 2 * M) c.font = letra(Math.floor(px * (W - 2 * M) / ancho), titulo);
      c.fillText(texto, M, y);
    };
    c.fillStyle = tinta; c.textBaseline = "alphabetic";
    renglon("El día que nací", 300, 130, true);
    if (mm) { renglon(mm === 1 ? "llovió" : "llovieron", 440, 130, true); renglon(`${Graficos.nro(mm)} mm`, 770, 380, true); }
    else { renglon("no llovió", 590, 270, true); }
    renglon(dia[0].toUpperCase() + dia.slice(1), mm ? 890 : 730, 46);
    renglon(`en ${lugar}`, mm ? 952 : 792, 46);
    c.fillStyle = "#17301F"; c.fillRect(0, H - 270, W, 270);
    if (logo.naturalWidth) c.drawImage(logo, M, H - 205, 140, 140);
    c.fillStyle = "#FFFFFF"; c.font = letra(60, true); c.fillText("¿Llovió el día que naciste?", M + 175, H - 140);
    c.font = letra(34); c.fillText("fatcomputacion.com.ar/lluvias", M + 175, H - 85);
  }

  // Completa el lugar con la vista previa y los botones.
  async function montar(lugar, datos) {
    const frase = `El día que nací, ${datos.dia}, ${datos.mm ? `${datos.mm === 1 ? "llovió" : "llovieron"} ${Graficos.nro(datos.mm)} mm` : "no llovió"} en ${datos.lugar}. ¿Y el día que naciste vos?`;
    lugar.innerHTML = `<canvas width="${W}" height="${H}" role="img" aria-label="Tarjeta con el resultado para compartir"></canvas>
      <div><h2>Compartí tu resultado</h2><p class="como"></p>
      <p class="botones"><button type="button" class="boton" data-imagen disabled>Preparando…</button>
        <a class="boton" data-red="facebook" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(ENLACE)}">Facebook</a>
        <a class="boton" data-red="whatsapp" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`${frase} ${ENLACE}`)}">WhatsApp</a></p>
      <p class="estado" role="status"></p></div>`;
    const lienzo = lugar.querySelector("canvas"), boton = lugar.querySelector("[data-imagen]"), estado = lugar.querySelector(".estado");
    const contar = red => window.gtag?.("event", "share", { method: red }); // solo la red, nunca la fecha
    lugar.querySelectorAll("[data-red]").forEach(a => a.addEventListener("click", () => contar(a.dataset.red)));

    await Promise.allSettled([document.fonts.load(letra(100, true)), document.fonts.load(letra(40)), logo.decode()]);
    dibujar(lienzo, datos);
    // La imagen queda lista de antemano: el celular solo deja compartir en el momento del toque.
    const blob = await new Promise(r => lienzo.toBlob(r, "image/png"));
    if (!blob || !boton.isConnected) return;
    const archivo = new File([blob], "el-dia-que-naci.png", { type: "image/png" });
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

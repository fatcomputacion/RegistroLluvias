// Formulario de sugerencias. El envío lo hace sugerencias.php.
(() => {
  const abrir = document.getElementById("sug-abrir"), form = document.getElementById("sug-form");
  const texto = form.elements.texto, boton = form.querySelector("[type=submit]"), estado = document.getElementById("sug-estado");
  const FALLA = "No se pudo enviar en este momento. Probá más tarde.";
  let permiso = null, pedido = 0;

  const pedirPermiso = () => {
    pedido = Date.now();
    permiso = fetch("sugerencias.php", { cache: "no-store" }).then(r => r.json());
    permiso.catch(() => {}); // el aviso se muestra recién al enviar
  };
  const decir = (mensaje, mal) => { estado.textContent = mensaje; estado.classList.toggle("mal", !!mal); };

  abrir.onclick = () => {
    form.hidden = !form.hidden;
    abrir.setAttribute("aria-expanded", !form.hidden);
    if (form.hidden) return;
    decir("");
    pedirPermiso();
    texto.focus();
  };
  texto.oninput = () => { if (estado.textContent) decir(""); };

  form.onsubmit = async e => {
    e.preventDefault();
    if (texto.value.trim().length < 5) { decir("Escribí tu sugerencia antes de enviar.", true); return texto.focus(); }
    boton.disabled = true;
    decir("Enviando…");
    try {
      if (Date.now() - pedido > 100 * 60000) pedirPermiso(); // quedó abierto mucho tiempo
      const falta = 4000 - (Date.now() - pedido);
      if (falta > 0) await new Promise(r => setTimeout(r, falta));
      const { hora, firma } = await permiso;
      const r = await fetch("sugerencias.php", { method: "POST", body: new URLSearchParams({ texto: texto.value, web: form.elements.web.value, hora, firma }) });
      const d = await r.json();
      if (d.ok) { form.reset(); decir("¡Gracias! Tu sugerencia ya fue enviada."); }
      else decir(d.mensaje || FALLA, true);
      if (r.status === 403) pedirPermiso();
    } catch (err) {
      console.warn("No se pudo enviar la sugerencia.", err);
      decir(FALLA, true);
      pedirPermiso();
    }
    boton.disabled = false;
  };
})();

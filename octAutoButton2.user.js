// ==UserScript==
// @name         autoExportOct_button_2
// @namespace    http://tampermonkey.net/
// @version      1.8
// @description  Exporta automaticamente las capturas de oct
// @author       You
// @match        http://localhost:8082/IMAGEnet/*
// @match        http://192.168.50.212:8082/IMAGEnet/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=50.212
// @grant        none
// ==/UserScript==

(function () {
  "use strict";

  const EXPIRATION = new Date("2027-07-01T00:00:00");
  if (new Date() >= EXPIRATION) {
    console.warn("Script expired.");
    return;
  }

  const EXAM_PATH = "/IMAGEnet/Exam";
  const BUTTON_ID = "buttonAutoExport";
  const ICON_COLOR = "#e76c0c";

  function delay(ms = 1000) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  // Espera hasta que obtener() devuelva algo, o falla al pasar el límite
  async function esperar(obtener, descripcion, limite = 10000) {
    const fin = Date.now() + limite;
    while (Date.now() < fin) {
      const el = obtener();
      if (el) return el;
      await delay(200);
    }
    throw new Error(`No apareció: ${descripcion}`);
  }

  async function pulsar(selector, pausa = 500) {
    const boton = await esperar(() => {
      const el = document.querySelector(selector);
      const visible = el && el.getClientRects().length > 0;
      return visible && !el.classList.contains("disabled") ? el : null;
    }, selector);
    boton.click();
    console.log(`Clic en ${selector}`);
    await delay(pausa);
  }

  function simularDobleClick(elemento) {
    elemento.dispatchEvent(
      new MouseEvent("dblclick", {
        bubbles: true,
        cancelable: true,
        view: window,
        button: 0,
        buttons: 1,
        clientX: 100,
        clientY: 100,
      })
    );
  }

  const miniaturas = () =>
    [...document.querySelectorAll("#thumbnailListSlide li")];

  async function clickMacular() {
    let exportadas = 0;
    // Se releen las miniaturas en cada vuelta por si la página las redibuja
    for (let i = 0; i < miniaturas().length; i++) {
      const mini = miniaturas()[i];
      if (!/radial|macula/i.test(mini.textContent)) continue;

      console.log(`Macular: ${mini.textContent.trim()}`);
      simularDobleClick(mini);
      await delay(1000);
      await pulsar("#buttonMultiScan_12");
      await pulsar("#buttonExport");
      await pulsar("#buttonExportScreenShot");
      await pulsar("#buttonExport");
      await pulsar("#buttonExportFunduscolor", 1000);
      exportadas++;
    }
    return exportadas;
  }

  async function clickPapilar() {
    const discos = miniaturas().filter((m) => /disc/i.test(m.textContent));
    if (discos.length === 0) return false;

    discos.forEach((d) => d.click());
    await delay(1000);
    await pulsar("#buttonOUView", 1000);
    await pulsar("#buttonReport", 1000);
    await pulsar("#buttonExport");
    return true;
  }

  async function ejecutar() {
    const anterior = miniaturas()[0];
    const examen = await esperar(
      () => document.querySelector("#dataList ul li"),
      "lista de exámenes"
    );
    simularDobleClick(examen);
    await esperar(
      () => miniaturas()[0] && miniaturas()[0] !== anterior,
      "miniaturas nuevas"
    );
    await delay(1000);

    const maculares = await clickMacular();
    const papilar = await clickPapilar();
    alert(
      `Exportación terminada.\nMaculares: ${maculares}. Papilar: ${papilar ? "sí" : "no"}.`
    );
  }

  let procesando = false;

  async function iniciarAutoExport() {
    if (procesando) {
      console.log("Ya hay una exportación en curso.");
      return;
    }

    procesando = true;
    actualizarEstadoBoton(true);
    try {
      await ejecutar();
    } catch (err) {
      console.error("Error durante la exportación automática:", err);
      alert(`La exportación se detuvo. ${err.message}\nRevisa qué se llegó a exportar.`);
    } finally {
      procesando = false;
      actualizarEstadoBoton(false);
    }
  }

  function actualizarEstadoBoton(ocupado) {
    const boton = document.getElementById(BUTTON_ID);
    if (!boton) return;
    boton.classList.toggle("disabled", ocupado);
    boton.title = ocupado ? "Exportando..." : "Auto Export";
  }

  function crearBoton() {
    const boton = document.createElement("div");
    boton.id = BUTTON_ID;
    boton.className = "grayButton common";
    boton.title = "Auto Export";
    boton.style.cssText = `
      cursor: pointer;
      width: 47px;
      min-width: 24px;
      height: 33px;
      min-height: 24px;
      flex-shrink: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    `;
    boton.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" style="width:24px;height:24px;flex-shrink:0;display:block;"><polygon points="6,4 20,12 6,20" fill="${ICON_COLOR}"></polygon></svg>`;

    boton.addEventListener("click", (e) => {
      e.stopPropagation();
      iniciarAutoExport();
    });

    return boton;
  }

  function esPaginaExam() {
    return window.location.pathname.startsWith(EXAM_PATH);
  }

  function sincronizarBoton() {
    const existente = document.getElementById(BUTTON_ID);
    const mainMenu = document.querySelector("#mainMenu");

    if (!esPaginaExam() || !mainMenu) {
      if (existente) existente.remove();
      return;
    }

    if (!existente) {
      mainMenu.appendChild(crearBoton());
      // Si el menú se redibuja durante una exportación, conserva el estado
      actualizarEstadoBoton(procesando);
      console.log("Botón AutoExport insertado en #mainMenu.");
    }
  }

  sincronizarBoton();
  setInterval(sincronizarBoton, 1000);

  document.addEventListener("keydown", (e) => {
    if (e.key === "F6" && e.altKey && esPaginaExam()) {
      iniciarAutoExport();
    }
  });
})();

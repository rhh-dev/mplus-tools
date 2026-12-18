// ==UserScript==
// @name         Pioa autocompletado
// @namespace    http://tampermonkey.net/
// @version      1.0.0
// @description  Completa pioa clicanco el h del modal
// @author       Tu Nombre
// @match        https://mplus.rahhal.com/mplus/app/dashboard
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
  "use strict";

  function getUsuario() {
    const k = "!dyCqDqJvn-wK0#e";
    const raw = localStorage.getItem("mplus-data");
    if (!raw) return null;
    const dec = String.fromCharCode(...raw.match(/.{1,2}/g).map((h, i) => parseInt(h, 16) ^ k.charCodeAt(i % k.length) % 255));
    return JSON.parse(dec).trader ?? null;
  }
  const usuario = getUsuario();
  if (!usuario || usuario.id != 31) return;
  //document.title += ' ·';
  $('app-footer h5').first().append(' ✓');
// Importar PIOA desde XML (interfaz nueva)
// Flujo: clic en la cabecera del modal (si contiene "PIOA") -> elegir XML -> rellena el textarea con "OD / OI"
// No requiere jQuery. Funciona aunque el modal se cree después de cargar el script.


  const NS = "http://www.joia.or.jp/standardized/namespaces/TM";

  // Devuelve "OD / OI" o null si el XML no tiene bloque TM
  function leerPioa(xml) {
    const xmlDoc = new DOMParser().parseFromString(xml, "text/xml");

    const tmMeasure = Array.from(
      xmlDoc.getElementsByTagNameNS(NS, "Measure")
    ).find((m) => m.getAttribute("type") === "TM");
    if (!tmMeasure) return null;

    const tmNode = tmMeasure.getElementsByTagNameNS(NS, "TM")[0];
    if (!tmNode) return null;

    // Promedio de PIO en mmHg de un ojo ("R" o "L"), redondeado
    const getPromedio = (lado) => {
      const eye = tmNode.getElementsByTagNameNS(NS, lado)[0];
      const avg = eye?.getElementsByTagNameNS(NS, "Average")[0];
      const iop = avg?.getElementsByTagNameNS(NS, "IOP_mmHg")[0];
      return iop ? Math.round(parseFloat(iop.textContent)) : "N/A";
    };

    return `${getPromedio("R")} / ${getPromedio("L")}`;
  }

  function importarXml(textarea) {
    const inputFile = document.createElement("input");
    inputFile.type = "file";
    inputFile.accept = ".xml,text/xml";

    inputFile.onchange = async () => {
      const file = inputFile.files[0];
      if (!file) return;

      const resultado = leerPioa(await file.text());
      if (resultado === null) {
        console.warn("El XML no contiene datos de tonometría (TM)");
        return;
      }

      textarea.value = resultado;
      // Avisa a la aplicación de que el valor ha cambiado
      textarea.dispatchEvent(new Event("input", { bubbles: true }));
      textarea.dispatchEvent(new Event("change", { bubbles: true }));
    };

    inputFile.click();
  }

  // Delegado en document y en fase de captura, por si la ventana detiene la propagación
  document.addEventListener(
    "click",
    (e) => {
      const cabecera = e.target.closest("#edit-record .headline");
      if (!cabecera || !cabecera.textContent.includes("PIOA")) return;

      const textarea = cabecera
        .closest(".edit-record")
        ?.querySelector('textarea[name="message"]');
      if (textarea) importarXml(textarea);
    },
    true
  );

})();

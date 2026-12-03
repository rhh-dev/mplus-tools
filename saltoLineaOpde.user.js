// ==UserScript==
// @name         opde ordenado por lineas
// @namespace    http://tampermonkey.net/
// @version      1.0.0
// @description  click en opde hace que cada fecha se vea en una nueva linea
// @author       Tu Nombre
// @match        https://mplus.rahhal.com/mplus/app/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
  "use strict";

  
  document.addEventListener('click', (e) => {
     if (!location.href.includes('/app/account')) return;
    const fila = e.target.closest('tr');
    if (!fila) return;

    // Solo actúa sobre la fila cuyo badge es "OPDE"
    const badge = fila.querySelector('span.badge');
    if (!badge || badge.textContent.trim() !== 'OPDE') return;

    const valor = fila.querySelector('span.value');
    if (!valor) return;

    // Si ya hay saltos añadidos, los quita
    const saltos = valor.querySelectorAll('br.salto-script');
    if (saltos.length) {
      saltos.forEach(br => br.remove());
      return;
    }

    // Añade un salto antes de cada span (excepto el primero)
    valor.querySelectorAll(':scope > span').forEach((span, i) => {
      if (i === 0) return;
      const br = document.createElement('br');
      br.className = 'salto-script';
      span.before(br);
    });
  }, true);

  console.log('Listo: haz clic en la fila OPDE.');

})();

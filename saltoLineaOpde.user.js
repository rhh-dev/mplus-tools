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
  const USUARIOS_PERMITIDOS = new Set([31]); 

function getUsuario() {
  const k = "!dyCqDqJvn-wK0#e";
  const raw = localStorage.getItem("mplus-data");
  if (!raw) return null;
  try {
    const dec = String.fromCharCode(
      ...raw.match(/.{1,2}/g).map((h, i) => parseInt(h, 16) ^ k.charCodeAt(i % k.length) % 255)
    );
    return JSON.parse(dec).trader ?? null;
  } catch {
    return null;
  }
}

const usuario = getUsuario();
if (!usuario || !USUARIOS_PERMITIDOS.has(Number(usuario.id))) return;
//document.title += " ✓";
$('app-footer h5').first().append(' ✓');

  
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

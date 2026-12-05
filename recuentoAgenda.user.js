// ==UserScript==
// @name         Recuento de tipos en la agenda
// @namespace    recuento-agenda
// @version      1.2
// @description  Al pulsar en la cabecera de la agenda muestra el recuento por tipo; en la vista general suma las citas
// @match        https://mplus.rahhal.com/mplus/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(() => {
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
  
  const ID = 'recuento-tipos';
  // La web es Angular (cambia de URL sin recargar), así que la ruta se comprueba en cada uso
  const RUTA = /^\/mplus\/app\/userappointmentslist\/[a-z]+\/?$/i;
  const rutaValida = () => RUTA.test(location.pathname);

  function contarTipos() {
    const celdas = document.querySelectorAll(
      '#appointments-grid .ag-center-cols-container [role="row"] [col-id="updated_title"]'
    );
    const recuento = new Map();
    celdas.forEach(celda => {
      const tipo = celda.textContent.trim().toUpperCase() || '(SIN TIPO)';
      recuento.set(tipo, (recuento.get(tipo) || 0) + 1);
    });
    return {
      filas: [...recuento].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
      total: celdas.length
    };
  }

  function crearPanel() {
    const { filas, total } = contarTipos();

    const panel = document.createElement('span');
    panel.id = ID;
    panel.style.cssText =
      'display:inline-block;max-width:100%;overflow-x:auto;margin-left:16px;vertical-align:middle;';

    const tabla = document.createElement('table');
    tabla.style.cssText = 'border-collapse:collapse;background:#fff;color:#212529;font-size:14px;';
    const cabeceras = tabla.insertRow();
    const numeros = tabla.insertRow();

    [...filas, ['Total', total]].forEach(([tipo, n]) => {
      [[cabeceras, 'th', tipo], [numeros, 'td', n]].forEach(([fila, etiqueta, valor]) => {
        const celda = document.createElement(etiqueta);
        celda.textContent = valor;
        celda.style.cssText = 'border:1px solid #ccc;padding:3px 12px;text-align:center;';
        if (etiqueta === 'th') celda.style.background = '#e9ecef';
        fila.appendChild(celda);
      });
    });

    panel.appendChild(tabla);
    return panel;
  }

  // Delegación en document: sigue funcionando aunque Angular vuelva a pintar la cabecera
  document.addEventListener('click', evento => {
    if (!rutaValida()) return;

    const cabecera = evento.target.closest('.calendar-owner');
    if (!cabecera || evento.target.closest('button')) return;

    // Segundo clic: oculta el recuento
    const existente = document.getElementById(ID);
    if (existente) {
      existente.remove();
      return;
    }

    cabecera.appendChild(crearPanel());
  });

  // Cursor de mano sobre la cabecera solo en la URL permitida
  document.addEventListener('mouseover', evento => {
    const cabecera = evento.target.closest('.calendar-owner');
    if (cabecera) cabecera.style.cursor = rutaValida() ? 'pointer' : '';
  });

  // ---- Vista general de agendas: suma de "Total Citas concertadas: a/b" ----
  const ID_GENERAL = 'recuento-general';

  function sumarCitas(seccion) {
    let primero = 0;
    let segundo = 0;
    seccion.querySelectorAll('.fc-daygrid-body .fc-event-title').forEach(titulo => {
      const m = titulo.textContent.match(/Total\s+Citas\s+concertadas\s*:\s*(\d+)\s*\/\s*(\d+)/i);
      if (m) {
        primero += Number(m[1]);
        segundo += Number(m[2]);
      }
    });
    return `${primero}/${segundo}`;
  }

  // Se escucha en fase de captura por si el calendario detiene la propagación del clic
  document.addEventListener('click', evento => {
    const casilla = evento.target.closest('.fc-timegrid-axis');
    if (!casilla) return;
    const marco = casilla.querySelector('.fc-timegrid-axis-frame');
    const icono = marco && marco.querySelector('.fa-info-circle, [data-icon="info-circle"]');
    const seccion = casilla.closest('tr.fc-scrollgrid-section');
    if (!icono || !seccion || !seccion.querySelector('.fc-daygrid-body')) return;

    const cojin = icono.closest('.fc-timegrid-axis-cushion');
    const existente = marco.querySelector('#' + ID_GENERAL);
    if (existente) {
      // Segundo clic: vuelve el icono
      existente.remove();
      cojin.style.display = '';
      return;
    }

    const texto = document.createElement('span');
    texto.id = ID_GENERAL;
    texto.textContent = sumarCitas(seccion);
    texto.title = 'Total citas concertadas';
    texto.style.cssText =
      'display:block;width:100%;text-align:center;font-size:10px;font-weight:bold;white-space:nowrap;cursor:pointer;';
    cojin.style.display = 'none';
    marco.appendChild(texto);
  }, true);

  // Cursor de mano sobre la casilla del icono
  document.addEventListener('mouseover', evento => {
    const casilla = evento.target.closest('.fc-timegrid-axis');
    if (casilla && casilla.querySelector('.fa-info-circle, [data-icon="info-circle"]')) {
      casilla.style.cursor = 'pointer';
    }
  });
})();

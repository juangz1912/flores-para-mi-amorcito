/* Página del regalo: proyecta las nubes de puntos a caracteres,
   las anima y cambia de ramo. */
(function () {
  var FUENTE = "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', 'DejaVu Sans Mono', monospace";
  var errorEl = document.getElementById("error");

  function mostrarError(msg) {
    errorEl.hidden = false;
    errorEl.textContent = msg;
  }

  window.addEventListener("error", function (e) {
    mostrarError("Revisa config.js (comas y comillas).\n" + (e.message || "error"));
  });

  if (typeof CONFIG === "undefined" || typeof Flores === "undefined") {
    mostrarError("No se pudo leer config.js o flowers.js.");
    return;
  }
  if (!CONFIG.escenas || !CONFIG.escenas.length) {
    mostrarError("En config.js, escenas tiene que ser una lista con al menos un ramo.");
    return;
  }

  var params = new URLSearchParams(location.search);
  var reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fijo = params.get("fijo") === "1" || reducir;
  var indice = Math.max(0, (parseInt(params.get("escena") || "1", 10) || 1) - 1);
  if (indice >= CONFIG.escenas.length) indice = 0;

  var canvas = document.getElementById("ramo");
  var ctx = canvas.getContext("2d", { alpha: false });
  var copy = document.querySelector(".copy");
  var encimaEl = document.getElementById("encima");
  var tituloEl = document.getElementById("titulo");
  var subEl = document.getElementById("subtitulo");
  var contadorEl = document.getElementById("contador");
  var pista = document.getElementById("pista");
  var cartaEl = document.getElementById("carta");
  var galeriaEl = document.getElementById("galeria");
  var botonSonido = document.getElementById("sonido");
  var cartaReloj = 0;
  var cartaLista = false;
  var puntosEl = document.getElementById("puntos");

  var nubes = [];
  var bins = [];
  var layout = null;
  var fase = fijo ? "reposo" : "crecer";
  var t0 = 0;
  var growCongelado = 1;
  var binAnterior = null;
  var textoListo = false;
  var timer = 0;
  var audio = null;
  var fotoOk = false;
  var downX = null;
  var ultimoFrame = 0;
  var ultimoMs = 0;
  var puntero = null;
  var fraseInicio = 0;
  var fraseArmando = false;
  var revelados = [];
  var RAMPA_FOTO = [".", ":", "+", "*", "x", "#", "@", "O"];

  function hash(a, b, c) {
    var n = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul((c || 0) | 0, 1442695041);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return (n ^ (n >>> 16)) >>> 0;
  }

  function clamp01(t) {
    return t < 0 ? 0 : t > 1 ? 1 : t;
  }

  function ease(t) {
    t = clamp01(t);
    return 1 - Math.pow(1 - t, 3);
  }

  function configurado(valor, marca) {
    if (valor == null) return false;
    var v = String(valor).trim();
    return v !== "" && v !== marca;
  }

  function rellenar(texto) {
    var crudo = String(CONFIG.nombreDeElla || "").trim();
    var minus = crudo ? crudo.charAt(0).toLowerCase() + crudo.slice(1) : "";
    var mayus = minus ? minus.charAt(0).toUpperCase() + minus.slice(1) : "";
    return String(texto == null ? "" : texto).replace(/\{nombre\}/g, function (_match, offset, src) {
      var antes = src.slice(0, offset).replace(/\{aniversario\}/g, " ").replace(/\s+$/, "");
      if (!antes || /[.!?…\n¿¡]$/.test(antes)) return mayus;
      return minus;
    }).split("{aniversario}").join(CONFIG.aniversario || "");
  }

  function ponerLineas(el, texto) {
    var lineas = String(texto || "").split("\n");
    while (el.firstChild) el.removeChild(el.firstChild);
    for (var i = 0; i < lineas.length; i++) {
      if (i) el.appendChild(document.createElement("br"));
      el.appendChild(document.createTextNode(lineas[i]));
    }
  }

  function sumarMeses(fecha, meses) {
    var d = new Date(fecha.getTime());
    var dia = d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth() + meses);
    var ultimo = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(dia, ultimo));
    return d;
  }

  function leerFecha(s) {
    if (!s || String(s).trim() === "FECHA_INICIO") return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?$/.exec(String(s).trim());
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3], m[4] ? +m[4] : 0, m[5] ? +m[5] : 0, 0, 0);
    if (d.getFullYear() !== +m[1] || d.getMonth() !== +m[2] - 1 || d.getDate() !== +m[3]) return null;
    return d;
  }

  var fechaInicio = leerFecha(CONFIG.fechaInicio);

  function tiempoJuntos(desde, ahora) {
    if (!desde || ahora < desde) return null;
    var totalMeses = (ahora.getFullYear() - desde.getFullYear()) * 12 + (ahora.getMonth() - desde.getMonth());
    if (sumarMeses(desde, totalMeses) > ahora) totalMeses--;
    if (totalMeses < 0) totalMeses = 0;
    var ancla = sumarMeses(desde, totalMeses);
    var ms = ahora.getTime() - ancla.getTime();
    if (ms < 0) ms = 0;
    var dias = Math.floor(ms / 86400000);
    ms -= dias * 86400000;
    var horas = Math.floor(ms / 3600000);
    ms -= horas * 3600000;
    var minutos = Math.floor(ms / 60000);
    var segundos = Math.floor((ms - minutos * 60000) / 1000);
    return {
      y: Math.floor(totalMeses / 12),
      mo: totalMeses % 12,
      d: dias,
      h: horas,
      mi: minutos,
      s: segundos
    };
  }

  function plural(n, uno, varios) {
    return n === 1 ? uno : varios;
  }

  function unirPartes(partes) {
    if (!partes.length) return "";
    if (partes.length === 1) return partes[0];
    return partes.slice(0, -1).join(", ") + " y " + partes[partes.length - 1];
  }

  function textoTiempo(t) {
    var fecha = unirPartes([
      t.y + " " + plural(t.y, "año", "años"),
      t.mo + " " + plural(t.mo, "mes", "meses"),
      t.d + " " + plural(t.d, "día", "días")
    ]);
    var reloj = unirPartes([
      t.h + " " + plural(t.h, "hora", "horas"),
      t.mi + " " + plural(t.mi, "minuto", "minutos"),
      t.s + " " + plural(t.s, "segundo", "segundos")
    ]);
    return fecha + "\n" + reloj;
  }

  function actualizarContador() {
    if (!fechaInicio) {
      contadorEl.textContent = "";
      return;
    }
    var t = tiempoJuntos(fechaInicio, new Date());
    contadorEl.textContent = t ? textoTiempo(t) : "";
  }

  function aplicarTexto() {
    var escena = CONFIG.escenas[indice];
    encimaEl.textContent = rellenar(escena.encima || "");
    ponerLineas(tituloEl, rellenar(escena.titulo || ""));
    subEl.textContent = rellenar(escena.subtitulo || "");
    actualizarContador();
    var botones = puntosEl.querySelectorAll("button");
    for (var i = 0; i < botones.length; i++) {
      if (i === indice) botones[i].setAttribute("aria-current", "true");
      else botones[i].removeAttribute("aria-current");
    }
    presentarEscena(escena);
  }

  function detenerCarta() {
    clearInterval(cartaReloj);
    cartaEl.classList.remove("escribiendo");
  }

  function terminarCarta() {
    detenerCarta();
    cartaEl.textContent = CONFIG.mensaje || "";
    cartaLista = true;
    programar();
  }

  function escribirCarta() {
    var full = String(CONFIG.mensaje || "");
    var i = 0;
    cartaLista = false;
    cartaEl.textContent = "";
    cartaEl.classList.add("escribiendo");
    clearInterval(cartaReloj);
    cartaReloj = setInterval(function () {
      i += 1;
      cartaEl.textContent = full.slice(0, i);
      if (i >= full.length) terminarCarta();
    }, reducir ? 6 : 18);
  }

  function tintar(r, g, b) {
    return "rgb(" + ((r * 0.84 + 244 * 0.16) | 0) + "," + ((g * 0.84 + 236 * 0.16) | 0) + "," + ((b * 0.84 + 214 * 0.16) | 0) + ")";
  }

  function muestrearFoto(img) {
    var ancho = img.clientWidth || 160;
    var cols = Math.max(16, Math.min(ancho < 180 ? 24 : 32, Math.round(ancho / 6)));
    var ratio = (img.naturalHeight && img.naturalWidth) ? img.naturalHeight / img.naturalWidth : 4 / 3;
    var rows = Math.max(18, Math.min(40, Math.round(cols * ratio)));
    var off = document.createElement("canvas");
    off.width = cols;
    off.height = rows;
    var octx = off.getContext("2d", { willReadFrequently: true });
    octx.drawImage(img, 0, 0, cols, rows);
    var data = octx.getImageData(0, 0, cols, rows).data;
    var celdas = [];
    for (var y = 0; y < rows; y++) {
      for (var x = 0; x < cols; x++) {
        var i = (y * cols + x) * 4;
        var luz = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
        var orden = (x / cols) * 0.78 + ((hash(x, y, 3) % 100) / 100) * 0.22;
        celdas.push({
          x: x,
          y: y,
          ch: RAMPA_FOTO[Math.max(0, Math.min(RAMPA_FOTO.length - 1, Math.round(luz * (RAMPA_FOTO.length - 1))))],
          color: tintar(data[i], data[i + 1], data[i + 2]),
          orden: orden
        });
      }
    }
    return { cols: cols, rows: rows, celdas: celdas };
  }

  function pintarFoto(canvas, datos, avance) {
    var cw = 8;
    var ch = 11;
    if (canvas.width !== datos.cols * cw) canvas.width = datos.cols * cw;
    if (canvas.height !== datos.rows * ch) canvas.height = datos.rows * ch;
    var g = canvas.getContext("2d");
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.font = "bold 11px ui-monospace, Menlo, Consolas, monospace";
    g.textAlign = "center";
    g.textBaseline = "middle";
    var lista = datos.celdas;
    for (var i = 0; i < lista.length; i++) {
      var celda = lista[i];
      var vida = (celda.orden - (avance - 0.16)) / 0.16;
      if (vida <= 0) continue;
      g.globalAlpha = vida > 1 ? 1 : vida;
      g.fillStyle = "#100e0c";
      g.fillRect(celda.x * cw, celda.y * ch, cw, ch);
      g.fillStyle = celda.color;
      g.fillText(celda.ch, celda.x * cw + cw / 2, celda.y * ch + ch / 2);
    }
    g.globalAlpha = 1;
  }

  function cachearFoto(img, canvas) {
    if (canvas._muestreada) return;
    canvas._muestreada = true;
    var datos = muestrearFoto(img);
    canvas._ascii = datos;
    if (fijo || reducir) {
      canvas.style.visibility = "hidden";
      return;
    }
    pintarFoto(canvas, datos, 0);
    if (document.body.classList.contains("escena-fotos")) {
      canvas.style.visibility = "visible";
      revelados.push({ canvas: canvas, inicio: performance.now(), dur: 2600 });
    }
  }

  function iniciarRevelado() {
    revelados = [];
    var lienzos = galeriaEl.querySelectorAll("canvas");
    if (fijo || reducir) {
      for (var n = 0; n < lienzos.length; n++) lienzos[n].style.visibility = "hidden";
      return;
    }
    var ahora = performance.now();
    for (var i = 0; i < lienzos.length; i++) {
      var c = lienzos[i];
      var img = c.previousElementSibling;
      if (img && img.complete && img.naturalWidth) c._ascii = muestrearFoto(img);
      if (!c._ascii) continue;
      c.style.visibility = "visible";
      pintarFoto(c, c._ascii, 0);
      revelados.push({ canvas: c, inicio: ahora + i * 180, dur: 2600 });
    }
  }

  function pasoRevelado(now) {
    if (!revelados.length) return;
    var sigue = [];
    for (var i = 0; i < revelados.length; i++) {
      var item = revelados[i];
      var datos = item.canvas._ascii;
      if (!datos) continue;
      var t = clamp01((now - item.inicio) / item.dur);
      pintarFoto(item.canvas, datos, t);
      if (t < 1) sigue.push(item);
      else item.canvas.style.visibility = "hidden";
    }
    revelados = sigue;
  }

  function presentarEscena(escena) {
    document.body.classList.remove("escena-carta", "escena-fotos", "escena-frase");
    cartaEl.hidden = true;
    galeriaEl.hidden = true;
    cartaEl.classList.remove("visible");
    galeriaEl.classList.remove("visible");
    if (escena.tipo === "carta") {
      document.body.classList.add("escena-carta");
      cartaEl.hidden = false;
      requestAnimationFrame(function () { cartaEl.classList.add("visible"); });
      if (fijo || reducir) {
        detenerCarta();
        cartaEl.textContent = CONFIG.mensaje || "";
        cartaLista = true;
      } else if (!cartaLista) {
        escribirCarta();
      }
    } else {
      detenerCarta();
      cartaLista = false;
    }
    if (escena.tipo === "recuerdos") {
      document.body.classList.add("escena-fotos");
      galeriaEl.hidden = false;
      requestAnimationFrame(function () { galeriaEl.classList.add("visible"); });
      iniciarRevelado();
    }
    if (escena.tipo === "frase") {
      document.body.classList.add("escena-frase");
      if (!fraseArmando) {
        fraseInicio = 0;
        fraseArmando = true;
      }
    } else {
      fraseArmando = false;
      fraseInicio = 0;
    }
  }

  function construirGaleria() {
    var fotos = CONFIG.fotos || [];
    for (var i = 0; i < fotos.length; i++) {
      var f = fotos[i];
      var fig = document.createElement("figure");
      fig.className = "polaroid";
      fig.style.setProperty("--giro", f.giro || "0deg");
      var marco = document.createElement("div");
      marco.className = "marco";
      var img = document.createElement("img");
      img.alt = f.texto || "Foto";
      var lienzo = document.createElement("canvas");
      lienzo.setAttribute("aria-hidden", "true");
      marco.appendChild(img);
      marco.appendChild(lienzo);
      (function (imagen, lienzoFoto) {
        imagen.addEventListener("load", function () { cachearFoto(imagen, lienzoFoto); });
        imagen.src = f.src;
        if (imagen.complete && imagen.naturalWidth) cachearFoto(imagen, lienzoFoto);
      })(img, lienzo);
      var cap = document.createElement("figcaption");
      cap.textContent = f.texto || "";
      fig.appendChild(marco);
      fig.appendChild(cap);
      galeriaEl.appendChild(fig);
    }
  }

  function opcionesDe(escena) {
    return { foto: !!(escena.mostrarFoto && configurado(CONFIG.foto, "FOTO")) };
  }

  function asegurar(i) {
    if (!nubes[i]) {
      var escena = CONFIG.escenas[i];
      if (escena.tipo === "carta" || escena.tipo === "recuerdos") {
        nubes[i] = { puntos: [], margen: { minX: -1, maxX: 1, minY: -1, maxY: 1 } };
      } else if (escena.tipo === "frase") {
        nubes[i] = { frase: true, puntos: [], margen: { minX: -1, maxX: 1, minY: -1, maxY: 1 } };
      } else {
        var nube = Flores.generar(escena.ramo, opcionesDe(escena));
        if (!nube) throw new Error("Ramo desconocido: " + escena.ramo);
        nubes[i] = nube;
      }
    }
    return nubes[i];
  }

  function medir() {
    var rect = canvas.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var ancho = Math.max(1, Math.round(rect.width * dpr));
    var alto = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== ancho) canvas.width = ancho;
    if (canvas.height !== alto) canvas.height = alto;
    var copyR = copy.getBoundingClientRect();
    var footR = document.querySelector(".foot").getBoundingClientRect();
    var zonaCss = footR.top - copyR.bottom;
    if (!(zonaCss > 80)) zonaCss = rect.height * 0.62;
    var filasRamo = rect.width < 540 ? 82 : rect.width < 1100 ? 80 : 92;
    var fontPx = Math.round((zonaCss * dpr) / filasRamo / 1.02);
    var minimo = Math.round((rect.width < 540 ? 5.4 : 7) * dpr);
    var maximo = Math.round(12 * dpr);
    fontPx = Math.max(minimo, Math.min(maximo, fontPx));
    ctx.font = fontPx + "px " + FUENTE;
    var medido = ctx.measureText("M").width || fontPx * 0.6;
    var charW = medido;
    var charH = Math.round(fontPx * 1.02);
    return {
      dpr: dpr,
      ancho: ancho,
      alto: alto,
      cssW: rect.width || 1,
      cssH: rect.height || 1,
      charW: charW,
      charH: charH,
      cols: Math.max(16, Math.floor(ancho / charW)),
      rows: Math.max(16, Math.floor(alto / charH)),
      fontPx: fontPx
    };
  }

  function zonaFlor(L) {
    var copyR = copy.getBoundingClientRect();
    var footR = document.querySelector(".foot").getBoundingClientRect();
    var escalaX = L.ancho / L.cssW;
    var escalaY = L.alto / L.cssH;
    var top = copyR.bottom * escalaY + L.charH * 0.15;
    var bottom = footR.top * escalaY - L.charH * 0.15;
    if (!(bottom > top + L.charH * 8)) {
      top = L.alto * 0.22;
      bottom = L.alto * 0.9;
    }
    return { top: top, bottom: bottom, left: L.ancho * 0.04, right: L.ancho * 0.96 };
  }

  function partirFrase(texto, g, maxW) {
    var palabras = String(texto || "").split(/\s+/);
    var lineas = [];
    var actual = "";
    for (var i = 0; i < palabras.length; i++) {
      var prueba = actual ? actual + " " + palabras[i] : palabras[i];
      if (g.measureText(prueba).width > maxW && actual) {
        lineas.push(actual);
        actual = palabras[i];
      } else {
        actual = prueba;
      }
    }
    if (actual) lineas.push(actual);
    return lineas.length ? lineas : [""];
  }

  function muestrearFrase(texto) {
    if (muestrearFrase.cache && muestrearFrase.cache.key === texto) return muestrearFrase.cache;
    var w = 560;
    var h = 260;
    var c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    var g = c.getContext("2d", { willReadFrequently: true });
    g.clearRect(0, 0, w, h);
    g.fillStyle = "#fff";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "italic 700 78px Georgia, 'Times New Roman', serif";
    var corte = texto.indexOf(",");
    var lineas;
    if (corte > 0 && corte < texto.length - 2) {
      lineas = [texto.slice(0, corte + 1).trim(), texto.slice(corte + 1).trim()];
    } else {
      lineas = partirFrase(texto, g, w - 24);
    }
    var tam = 78;
    while (tam > 46) {
      g.font = "italic 700 " + tam + "px Georgia, 'Times New Roman', serif";
      var cabe = true;
      for (var q = 0; q < lineas.length; q++) {
        if (g.measureText(lineas[q]).width > w - 20) cabe = false;
      }
      if (cabe) break;
      tam -= 4;
    }
    var lh = tam + 10;
    var y0 = h / 2 - ((lineas.length - 1) * lh) / 2;
    for (var n = 0; n < lineas.length; n++) g.fillText(lineas[n], w / 2, y0 + n * lh);
    var data = g.getImageData(0, 0, w, h).data;
    var paso = 3;
    var crudos = [];
    var minX = w, minY = h, maxX = 0, maxY = 0;
    for (var y = 0; y < h; y += paso) {
      for (var x = 0; x < w; x += paso) {
        if (data[(y * w + x) * 4 + 3] < 120) continue;
        crudos.push({ x: x, y: y });
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
    if (crudos.length > 1400) {
      var salto = Math.ceil(crudos.length / 1100);
      var recorte = [];
      for (var k = 0; k < crudos.length; k += salto) recorte.push(crudos[k]);
      crudos = recorte;
    }
    var bw = Math.max(1, maxX - minX);
    var bh = Math.max(1, maxY - minY);
    var pts = [];
    for (var i = 0; i < crudos.length; i++) {
      pts.push({ nx: (crudos[i].x - minX) / bw, ny: (crudos[i].y - minY) / bh });
    }
    muestrearFrase.cache = { key: texto, pts: pts, aspect: bw / bh };
    return muestrearFrase.cache;
  }

  function crearBinFrase(L) {
    var texto = rellenar(CONFIG.fraseFinal || "Te amo, {nombre}");
    var muestra = muestrearFrase(texto);
    var zona = zonaFlor(L);
    var availW = Math.max(1, zona.right - zona.left);
    var availH = Math.max(1, zona.bottom - zona.top);
    var aspect = muestra.aspect || 3;
    var tope = L.cssW < 700 ? L.charH * 16 : Math.min(availH * 0.52, L.alto * 0.36);
    var maxH = Math.min(availH * 0.62, tope);
    var maxW = availW * 0.88;
    var drawW = Math.min(maxW, maxH * aspect);
    var drawH = drawW / aspect;
    var ox = zona.left + (availW - drawW) / 2;
    var oy = zona.top + (availH - drawH) / 2;
    var colores = ["#f4efe4", "#e4c98a", "#f8d7c4", "#fff8ee", "#f0c0cc"];
    var signos = ["*", "+", "x", "#", "@", "o"];
    var lejos = Math.max(L.ancho, L.alto);
    var cells = [];
    var pts = muestra.pts;
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i];
      var x = ox + p.nx * drawW;
      var y = oy + p.ny * drawH;
      var ang = (hash(i, 5, 9) % 628) / 100;
      var radio = lejos * (0.28 + (hash(i, 2, 4) % 100) / 180);
      cells.push({
        col: (hash(i, 1, 1) % L.cols),
        row: (hash(i, 3, 2) % L.rows),
        x: x,
        y: y,
        sx: x + Math.cos(ang) * radio,
        sy: y + Math.sin(ang) * radio,
        delay: hash(i, 8, 6) % 720,
        z: 1,
        pal: "cream",
        sh: 4,
        b: 0,
        salt: i * 13,
        ch: signos[i % signos.length],
        color: colores[i % colores.length],
        frase: true
      });
    }
    return { cells: cells, rows: L.rows, frase: true };
  }

  function crearBin(i) {
    var L = layout;
    var nube = asegurar(i);
    if (nube.frase) return crearBinFrase(L);
    var zona = zonaFlor(L);
    var m = nube.margen;
    var availW = Math.max(1, zona.right - zona.left);
    var availH = Math.max(1, zona.bottom - zona.top);
    var scale = Math.min(availW / (m.maxX - m.minX), availH / (m.maxY - m.minY));
    var drawW = (m.maxX - m.minX) * scale;
    var drawH = (m.maxY - m.minY) * scale;
    var ox = zona.left + (availW - drawW) / 2;
    var oy = zona.top + (availH - drawH) / 2;
    var mejor = new Map();
    var pts = nube.puntos;
    for (var n = 0; n < pts.length; n++) {
      var p = pts[n];
      var px = ox + (p.x - m.minX) * scale;
      var py = oy + (m.maxY - p.y) * scale;
      var col = Math.round(px / L.charW);
      var row = Math.round(py / L.charH);
      if (col < 1 || row < 1 || col >= L.cols - 1 || row >= L.rows - 1) continue;
      var key = row * L.cols + col;
      var prev = mejor.get(key);
      if (prev && prev.z >= p.z) continue;
      mejor.set(key, p);
    }
    var cells = new Array(mejor.size);
    var k = 0;
    mejor.forEach(function (p, key) {
      var col = key % L.cols;
      var row = (key / L.cols) | 0;
      cells[k++] = {
        col: col,
        row: row,
        x: col * L.charW + L.charW * 0.5,
        y: row * L.charH + L.charH * 0.5,
        z: p.z,
        pal: p.pal,
        sh: p.sh,
        b: p.b,
        salt: p.salt,
        ch: p.ch,
        color: Flores.colorDe(p.pal, p.sh)
      };
    });
    cells.sort(function (a, b) {
      if (a.color < b.color) return -1;
      if (a.color > b.color) return 1;
      return a.row - b.row;
    });
    return { cells: cells, rows: L.rows };
  }

  function binDe(i) {
    if (!bins[i]) bins[i] = crearBin(i);
    return bins[i];
  }

  function reconstruir() {
    layout = medir();
    bins = [];
    ctx.font = layout.fontPx + "px " + FUENTE;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    binDe(indice);
  }

  function programar() {
    clearTimeout(timer);
    var escena = CONFIG.escenas[indice];
    if (escena && escena.tipo === "carta" && !cartaLista) return;
    var s = Number(escena && escena.segundos != null ? escena.segundos : CONFIG.segundosPorEscena);
    if (!s || fijo) return;
    timer = setTimeout(function () { irA(indice + 1); }, s * 1000);
  }

  function crecimiento(now) {
    if (fijo || fase !== "crecer") return 1;
    return ease((now - t0) / (reducir ? 1 : 3200));
  }

  function progreso(now) {
    if (fase !== "disolver") return 0;
    return ease((now - t0) / (reducir ? 280 : 1400));
  }

  function balanceo(row, rows, now) {
    if (reducir) return { x: 0, y: 0 };
    var h = 1 - row / Math.max(1, rows - 1);
    h = h * h;
    var t = now * 0.001;
    var onda = Math.sin(t * 1.12) * 0.68 + Math.sin(t * 0.53 + 1.2) * 0.32;
    return {
      x: onda * h * layout.charW * 1.2,
      y: Math.sin(t * 0.82 + 0.5) * h * layout.charH * 0.16
    };
  }

  function factorPuntero(now) {
    if (!puntero) return 0;
    if (puntero.activo) return 1;
    var k = 1 - (now - puntero.suelto) / 560;
    if (k <= 0) {
      puntero = null;
      return 0;
    }
    return k * k;
  }

  function empujon(x, y, now) {
    var f = factorPuntero(now);
    if (!f || !puntero) return { x: 0, y: 0, cerca: 0 };
    var dx = x - puntero.x;
    var dy = y - puntero.y;
    var dist = Math.hypot(dx, dy) || 1;
    var radio = (layout.charW || 10) * 10;
    if (dist > radio) return { x: 0, y: 0, cerca: 0 };
    var cerca = (1 - dist / radio) * f;
    var mag = (layout.charW || 10) * 3.4 * cerca * cerca;
    return { x: (dx / dist) * mag, y: (dy / dist) * mag, cerca: cerca };
  }

  function lugarCelda(cell, now) {
    if (cell.sx == null || fijo || reducir) return { x: cell.x, y: cell.y };
    if (!fraseInicio) fraseInicio = now;
    var t = clamp01((now - fraseInicio - cell.delay) / 1500);
    var e = 1 - Math.pow(1 - t, 3);
    return {
      x: cell.sx + (cell.x - cell.sx) * e,
      y: cell.sy + (cell.y - cell.sy) * e
    };
  }

  function caracter(cell, now, scramble) {
    if (reducir && !scramble) return cell.ch;
    var frame = (now / (scramble ? 55 : 160)) | 0;
    var n = hash(cell.salt ^ cell.col, cell.row, frame);
    if (!scramble && n % 7 !== 0) return cell.ch;
    var set = Flores.SETS[scramble ? 2 : Math.max(0, Math.min(5, cell.sh))];
    return set[n % set.length];
  }

  function pintarCeldas(bin, now, modo, p, tope) {
    var cells = bin.cells;
    var last = "";
    for (var i = 0; i < cells.length; i++) {
      var cell = cells[i];
      if ((modo === "normal" || modo === "sale") && cell.b > tope) continue;
      var order = (hash(cell.col, cell.row, 11) % 1000) / 1000;
      if (modo === "sale" && order <= p) continue;
      if (modo === "entra" && order > p) continue;
      var scramble = false;
      if (!reducir && modo === "sale" && order < p + 0.2) scramble = true;
      if (!reducir && modo === "entra" && order > p - 0.16) scramble = true;
      var recien = modo === "normal" && tope < 1 && (tope - cell.b) < 0.14;
      var brillo = !reducir && !scramble && Math.sin(now * 0.0024 + cell.col * 0.41 + cell.row * 0.23) > 0.965;
      var color = scramble
        ? Flores.tenueDe(cell.pal, cell.sh)
        : recien || brillo
          ? Flores.claroDe(cell.pal, cell.sh)
          : cell.color;
      if (color !== last) {
        ctx.fillStyle = color;
        last = color;
      }
      var mueve = balanceo(cell.row, bin.rows, now);
      var sitio = lugarCelda(cell, now);
      var empuje = empujon(cell.x, cell.y, now);
      if (empuje.cerca > 0.5 && !scramble && !cell.frase) color = Flores.claroDe(cell.pal, cell.sh);
      if (color !== last) {
        ctx.fillStyle = color;
        last = color;
      }
      var px = sitio.x + mueve.x + empuje.x;
      var py = sitio.y + mueve.y + empuje.y;
      var signo = caracter(cell, now, scramble);
      if (cell.frase && !reducir) {
        ctx.globalAlpha = 0.28;
        ctx.fillStyle = "#fff1d4";
        ctx.fillText(signo, px, py);
        ctx.globalAlpha = 1;
        ctx.fillStyle = color;
        last = color;
      }
      ctx.fillText(signo, px, py);
    }
  }

  function pintar(now) {
    if (!layout) return;
    ctx.font = layout.fontPx + "px " + FUENTE;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    var tPintar = performance.now();
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, layout.ancho, layout.alto);

    var grow = crecimiento(now);
    var p = progreso(now);

    if (fase === "crecer" && grow >= 1) {
      fase = "reposo";
      programar();
    }
    if (fase === "disolver" && p >= 1) {
      binAnterior = null;
      fase = "reposo";
      if (!textoListo) {
        aplicarTexto();
        copy.classList.remove("fuera");
        textoListo = true;
      }
      programar();
      p = 1;
    }
    if (fase === "disolver" && !textoListo && now - t0 > 460) {
      aplicarTexto();
      copy.classList.remove("fuera");
      textoListo = true;
    }

    if (binAnterior && fase === "disolver") {
      pintarCeldas(binAnterior, now, "sale", p, growCongelado);
      pintarCeldas(binDe(indice), now, "entra", p, 1);
    } else {
      pintarCeldas(binDe(indice), now, "normal", 0, grow);
    }
    ultimoMs = performance.now() - tPintar;
  }

  function cuadro(now) {
    requestAnimationFrame(cuadro);
    if (now - ultimoFrame < 32) return;
    ultimoFrame = now;
    pintar(now);
    pasoRevelado(now);
  }

  function irA(dest) {
    if (fase === "disolver") return;
    var total = CONFIG.escenas.length;
    dest = ((dest % total) + total) % total;
    if (CONFIG.escenas[indice].tipo === "carta" && !cartaLista && dest === (indice + 1) % total) {
      terminarCarta();
      return;
    }
    if (dest === indice && fase === "reposo") return;
    var now = performance.now();
    growCongelado = crecimiento(now);
    if (growCongelado < 0.08) growCongelado = 1;
    binAnterior = binDe(indice);
    indice = dest;
    binDe(indice);
    fase = "disolver";
    t0 = now;
    textoListo = false;
    copy.classList.add("fuera");
    clearTimeout(timer);
    pista.classList.add("quiet");
  }

  function construirPuntos() {
    for (var i = 0; i < CONFIG.escenas.length; i++) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", "Ramo " + (i + 1));
      (function (n) {
        b.addEventListener("pointerup", function (e) {
          e.stopPropagation();
          irA(n);
        });
      })(i);
      puntosEl.appendChild(b);
    }
  }

  function prepararFoto() {
    construirGaleria();
  }

  function idYoutube(valor) {
    var s = String(valor || "").trim();
    return /^[A-Za-z0-9_-]{11}$/.test(s) ? s : "";
  }

  function prepararSonido() {
    var datos = CONFIG.cancion;
    var idPrincipal = datos && typeof datos === "object" ? idYoutube(datos.youtubeId) : "";
    var idRespaldo = datos && typeof datos === "object" ? idYoutube(datos.respaldo) : "";
    if (!idPrincipal) return;
    var iframe = document.getElementById("yt-musica");
    var idActual = idPrincipal;
    var intentoRespaldo = false;
    var ready = false;
    var quiereSonar = false;
    var sonando = false;
    var gestoUsado = false;
    var avisoListo = 0;
    var escucharTimer = 0;
    var reintentos = [];

    botonSonido.hidden = false;
    botonSonido.setAttribute("aria-label", (datos.titulo || "Música") + ". Pausar o reanudar");
    marcar(false);

    function urlDe(id) {
      var q = [
        "enablejsapi=1",
        "playsinline=1",
        "loop=1",
        "playlist=" + id,
        "rel=0",
        "modestbranding=1",
        "controls=0",
        "disablekb=1",
        "fs=0"
      ];
      if (location.origin && location.origin !== "null") {
        q.push("origin=" + encodeURIComponent(location.origin));
      }
      return "https://www.youtube-nocookie.com/embed/" + id + "?" + q.join("&");
    }

    function orden(func, args) {
      if (!iframe.contentWindow) return;
      iframe.contentWindow.postMessage(JSON.stringify({
        event: "command",
        func: func,
        args: args || []
      }), "*");
    }

    function marcar(activo) {
      sonando = !!activo;
      botonSonido.classList.toggle("encendido", sonando);
      botonSonido.setAttribute("aria-pressed", sonando ? "true" : "false");
    }

    function escuchar() {
      if (!iframe.contentWindow) return;
      iframe.contentWindow.postMessage(JSON.stringify({
        event: "listening",
        id: iframe.id
      }), "*");
    }

    function empezarAEscuchar() {
      clearInterval(escucharTimer);
      escuchar();
      escucharTimer = setInterval(function () {
        if (ready) {
          clearInterval(escucharTimer);
          return;
        }
        escuchar();
      }, 250);
    }

    function limpiarReintentos() {
      for (var i = 0; i < reintentos.length; i++) clearTimeout(reintentos[i]);
      reintentos = [];
    }

    function enviarPlay() {
      orden("unMute", []);
      orden("setVolume", [100]);
      orden("playVideo", []);
    }

    function programarReintentos() {
      limpiarReintentos();
      [300, 1000].forEach(function (ms) {
        reintentos.push(setTimeout(function () {
          if (quiereSonar && !sonando) enviarPlay();
        }, ms));
      });
    }

    function pedirPlay() {
      quiereSonar = true;
      if (ready) enviarPlay();
      programarReintentos();
    }

    function marcarListo() {
      if (ready) return;
      ready = true;
      clearInterval(escucharTimer);
      clearTimeout(avisoListo);
      if (quiereSonar) {
        enviarPlay();
        programarReintentos();
      }
    }

    function usarRespaldo() {
      if (intentoRespaldo || !idRespaldo || idRespaldo === idActual) return;
      intentoRespaldo = true;
      idActual = idRespaldo;
      montar(idActual);
    }

    function montar(id) {
      ready = false;
      clearTimeout(avisoListo);
      iframe.src = urlDe(id);
      avisoListo = setTimeout(function () {
        if (!ready) usarRespaldo();
      }, 8000);
    }

    function aplicarEstado(estado) {
      if (estado === 1) {
        marcar(true);
        limpiarReintentos();
      } else if (estado === 2) {
        marcar(false);
      } else if (estado === 0 && quiereSonar) {
        orden("seekTo", [0, true]);
        orden("playVideo", []);
      }
    }

    function alGesto(e) {
      if (e.target && e.target.closest && e.target.closest("#sonido")) return;
      if (gestoUsado && !(quiereSonar && !sonando)) return;
      gestoUsado = true;
      pedirPlay();
    }

    iframe.addEventListener("load", empezarAEscuchar);

    window.addEventListener("message", function (e) {
      if (!e.origin || e.origin.indexOf("youtube") === -1) return;
      var data = e.data;
      if (typeof data === "string") {
        try { data = JSON.parse(data); } catch (err) { return; }
      }
      if (!data || !data.event) return;
      if (data.event === "onReady" || data.event === "infoDelivery" || data.event === "onStateChange") {
        marcarListo();
      }
      if (data.event === "onError") {
        usarRespaldo();
        return;
      }
      var estado = null;
      if (data.event === "infoDelivery" && data.info && typeof data.info.playerState === "number") {
        estado = data.info.playerState;
      } else if (data.event === "onStateChange") {
        estado = typeof data.info === "number" ? data.info : null;
      }
      if (estado !== null) aplicarEstado(estado);
    });

    botonSonido.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      e.stopPropagation();
      gestoUsado = true;
      if (!quiereSonar || !sonando) pedirPlay();
      else {
        quiereSonar = false;
        limpiarReintentos();
        orden("pauseVideo", []);
        marcar(false);
      }
    });
    botonSonido.addEventListener("pointerup", function (e) {
      e.preventDefault();
      e.stopPropagation();
    });
    botonSonido.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
    });

    window.addEventListener("pointerdown", alGesto, true);
    window.addEventListener("touchend", alGesto, true);
    window.addEventListener("click", alGesto, true);

    montar(idActual);
  }

  if (CONFIG.nombreDeElla && CONFIG.nombreDeElla !== "NOMBRE_DE_ELLA") {
    var tal = String(CONFIG.nombreDeElla).trim();
    document.title = "Para " + tal.charAt(0).toLowerCase() + tal.slice(1);
  }

  construirPuntos();
  prepararFoto();
  prepararSonido();
  aplicarTexto();
  reconstruir();
  t0 = performance.now();
  if (fijo) {
    programar();
    copy.classList.remove("fuera");
  } else {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (fase !== "disolver") copy.classList.remove("fuera");
      });
    });
  }

  pintar(performance.now());
  requestAnimationFrame(cuadro);

  if (params.get("debug") === "1") {
    window.__ramo = function () {
      return {
        celdas: binDe(indice).cells.length,
        columnas: layout.cols,
        filas: layout.rows,
        fuente: layout.fontPx,
        fase: fase,
        ms: Math.round(ultimoMs * 10) / 10
      };
    };
  }
  setInterval(actualizarContador, 1000);

  setTimeout(function () {
    for (var i = 0; i < CONFIG.escenas.length; i++) {
      try { asegurar(i); } catch (e) { mostrarError(e.message); }
    }
  }, 80);

  var resizeTimer = 0;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(reconstruir, 120);
  });

  function coordsPuntero(clientX, clientY) {
    var r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) {
      soltarPuntero();
      return;
    }
    puntero = {
      x: (clientX - r.left) * (canvas.width / r.width),
      y: (clientY - r.top) * (canvas.height / r.height),
      activo: true,
      suelto: 0
    };
  }

  function soltarPuntero() {
    if (puntero && puntero.activo) {
      puntero.activo = false;
      puntero.suelto = performance.now();
    }
  }

  canvas.addEventListener("pointermove", function (e) {
    coordsPuntero(e.clientX, e.clientY);
  }, { passive: true });
  canvas.addEventListener("pointerleave", soltarPuntero);
  canvas.addEventListener("pointercancel", soltarPuntero);
  canvas.addEventListener("touchmove", function (e) {
    if (!e.touches || !e.touches.length) return;
    coordsPuntero(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });
  window.addEventListener("pointerup", soltarPuntero, { passive: true });
  window.addEventListener("touchend", soltarPuntero, { passive: true });

  document.body.addEventListener("pointerdown", function (e) {
    if (e.target.closest && e.target.closest("button")) return;
    downX = e.clientX;
  });

  document.body.addEventListener("pointerup", function (e) {
    if (e.target.closest && e.target.closest("button")) return;
    if (downX == null) return;
    var dx = e.clientX - downX;
    downX = null;
    pista.classList.add("quiet");
    if (dx > 70) irA(indice - 1);
    else irA(indice + 1);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight" || e.key === " " || e.key === "Enter") {
      e.preventDefault();
      pista.classList.add("quiet");
      irA(indice + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      pista.classList.add("quiet");
      irA(indice - 1);
    }
  });
})();

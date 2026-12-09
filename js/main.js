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
  var foto = document.getElementById("foto");
  var botonSonido = document.getElementById("sonido");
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
    return String(texto == null ? "" : texto)
      .split("{nombre}").join(CONFIG.nombreDeElla || "")
      .split("{aniversario}").join(CONFIG.aniversario || "");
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

  function textoTiempo(t) {
    var partes = [];
    if (t.y > 0) partes.push(t.y + " " + plural(t.y, "año", "años"));
    if (t.mo > 0) partes.push(t.mo + " " + plural(t.mo, "mes", "meses"));
    partes.push(t.d + " " + plural(t.d, "día", "días"));
    var base = partes.length < 2 ? partes[0] : partes.slice(0, -1).join(", ") + " y " + partes[partes.length - 1];
    function p(n) { return (n < 10 ? "0" : "") + n; }
    return base + "  ·  " + p(t.h) + ":" + p(t.mi) + ":" + p(t.s);
  }

  function actualizarContador() {
    var escena = CONFIG.escenas[indice];
    if (!escena || !escena.mostrarContador || !fechaInicio) {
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
    if (fotoOk && escena.mostrarFoto) {
      foto.hidden = false;
      foto.classList.add("visible");
      colocarFoto();
    } else {
      foto.classList.remove("visible");
    }
  }

  function colocarFoto() {
    var copyR = copy.getBoundingClientRect();
    var footR = document.querySelector(".foot").getBoundingClientRect();
    var y = (copyR.bottom + footR.top) / 2 + 8;
    foto.style.top = y + "px";
  }

  function opcionesDe(escena) {
    return { foto: !!(escena.mostrarFoto && configurado(CONFIG.foto, "FOTO")) };
  }

  function asegurar(i) {
    if (!nubes[i]) {
      var escena = CONFIG.escenas[i];
      var nube = Flores.generar(escena.ramo, opcionesDe(escena));
      if (!nube) throw new Error("Ramo desconocido: " + escena.ramo);
      nubes[i] = nube;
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

  function crearBin(i) {
    var L = layout;
    var nube = asegurar(i);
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
    colocarFoto();
  }

  function programar() {
    clearTimeout(timer);
    var s = Number(CONFIG.segundosPorEscena);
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
      ctx.fillText(caracter(cell, now, scramble), cell.x + mueve.x, cell.y + mueve.y);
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
  }

  function irA(dest) {
    if (fase === "disolver") return;
    dest = (dest + CONFIG.escenas.length) % CONFIG.escenas.length;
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
    if (!configurado(CONFIG.foto, "FOTO")) return;
    foto.alt = CONFIG.nombreDeElla && CONFIG.nombreDeElla !== "NOMBRE_DE_ELLA"
      ? "Foto de " + CONFIG.nombreDeElla
      : "Foto";
    foto.addEventListener("load", function () {
      fotoOk = true;
      if (CONFIG.escenas[indice].mostrarFoto) {
        foto.hidden = false;
        requestAnimationFrame(function () { foto.classList.add("visible"); });
        colocarFoto();
      }
    });
    foto.addEventListener("error", function () {
      fotoOk = false;
      foto.hidden = true;
    });
    foto.src = CONFIG.foto;
  }

  function prepararSonido() {
    if (!configurado(CONFIG.cancion, "CANCION")) return;
    botonSonido.hidden = false;
    botonSonido.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    botonSonido.addEventListener("pointerup", function (e) {
      e.stopPropagation();
      if (!audio) {
        audio = new Audio(CONFIG.cancion);
        audio.loop = true;
        var vol = Number(CONFIG.volumenCancion);
        audio.volume = isNaN(vol) ? 0.55 : Math.max(0, Math.min(1, vol));
      }
      if (audio.paused) {
        audio.play().then(function () {
          botonSonido.classList.add("encendido");
          botonSonido.textContent = "Pausa";
        }).catch(function () {
          botonSonido.textContent = "No se pudo";
        });
      } else {
        audio.pause();
        botonSonido.classList.remove("encendido");
        botonSonido.textContent = "Escuchar";
      }
    });
  }

  if (CONFIG.nombreDeElla && CONFIG.nombreDeElla !== "NOMBRE_DE_ELLA") {
    document.title = "Para " + CONFIG.nombreDeElla;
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

/* Ramas de flores hechas con nubes de puntos.
   Cada punto se proyecta luego a un carácter de la cuadrícula. */
var Flores = (function () {
  var PASO = 0.011;

  var PAL = {
    red: ["#5c1014", "#9e1a22", "#d4202a", "#ff3b3b", "#ff7a72", "#ffd0cc"],
    crimson: ["#6a1024", "#a31838", "#d4204c", "#ff3868", "#ff8aa4", "#ffd0da"],
    wine: ["#4c1020", "#7a1830", "#a82040", "#d03058", "#ee7090", "#ffc8d4"],
    pink: ["#8c1d52", "#c42a72", "#ef4b96", "#ff73b5", "#ffb3d6", "#ffe4f1"],
    blush: ["#a05060", "#d07888", "#f0a0aa", "#ffc4c8", "#ffe0e2", "#fff6f6"],
    magenta: ["#6e1878", "#a020b0", "#d24adf", "#e86ef0", "#f5b0ff", "#fde8ff"],
    lavender: ["#4c2c86", "#6e42b4", "#9060d4", "#b488ea", "#d4b8f6", "#f3e8ff"],
    gold: ["#a06808", "#d5920a", "#f5b81e", "#ffd23a", "#ffe98a", "#fff8d0"],
    lemon: ["#8a8a10", "#c4c41a", "#efe448", "#fff56a", "#fff7a8", "#fffde0"],
    cream: ["#b08958", "#e0c99a", "#f0ddb8", "#f8edd4", "#fff6e8", "#ffffff"],
    white: ["#bdb6ac", "#d8d2c8", "#eee8e0", "#f7f4ef", "#fffcf8", "#ffffff"],
    leaf: ["#0e4a1c", "#176b28", "#1f8a36", "#2ea84a", "#8ed9a0", "#e5f8ea"],
    leaf2: ["#1a4014", "#2d641c", "#3e8c28", "#5cb03c", "#b4dc78", "#f0f8d8"],
    leaf3: ["#0c3c30", "#145c40", "#1c7a54", "#2a9a6c", "#7dccaa", "#e4f8f0"],
    stem: ["#0c3014", "#16481c", "#1e5c26", "#2e7834", "#4e9454", "#8cbc88"],
    anther: ["#2a1008", "#6e2c12", "#a34818", "#d46828", "#eea060", "#ffe0c0"],
    throat: ["#3d4a14", "#5c7020", "#8a9a30", "#c2cc58", "#e4eea0", "#f8ffd4"],
    pistil: ["#5a6830", "#808c40", "#b0bc60", "#dce4a0", "#f0f6d0", "#fcfff0"],
    seed: ["#1a0c06", "#3a1c0c", "#5c3012", "#7a4418", "#a86b28", "#e0b070"],
    seed2: ["#2a1608", "#4e2a10", "#6e4018", "#946020", "#c48a40", "#f0d0a0"]
  };

  var SETS = [
    ["@", "#", "%", "&", "8"],
    ["#", "%", "@", "*", "O"],
    ["*", "#", "+", "x", "O"],
    ["*", "+", "#", "o", "x"],
    ["*", "+", "o", "#", "x"],
    ["+", "*", "o", "x", ":"]
  ];

  var SEMILLAS = ["o", "@", "*", ".", "O", "+"];

  function clamp(v, a, b) {
    return v < a ? a : v > b ? b : v;
  }

  function mix(a, b, t) {
    var pa = parseInt(a.slice(1), 16);
    var pb = parseInt(b.slice(1), 16);
    var ar = (pa >> 16) & 255, ag = (pa >> 8) & 255, ab = pa & 255;
    var br = (pb >> 16) & 255, bg = (pb >> 8) & 255, bb = pb & 255;
    function h(v) {
      var n = clamp(Math.round(v), 0, 255).toString(16);
      return n.length === 1 ? "0" + n : n;
    }
    return "#" + h(ar + (br - ar) * t) + h(ag + (bg - ag) * t) + h(ab + (bb - ab) * t);
  }

  var CLARO = {};
  var TENUE = {};
  Object.keys(PAL).forEach(function (k) {
    CLARO[k] = PAL[k].map(function (c) { return mix(c, "#ffffff", 0.5); });
    TENUE[k] = PAL[k].map(function (c) { return mix(c, "#000000", 0.62); });
  });

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function rngDe(nombre) {
    var seed = 2166136261;
    for (var i = 0; i < nombre.length; i++) {
      seed ^= nombre.charCodeAt(i);
      seed = Math.imul(seed, 16777619);
    }
    return mulberry32(seed || 1);
  }

  function glifo(sombra, salt) {
    var set = SETS[clamp(sombra, 0, 5)];
    return set[Math.abs(salt) % set.length];
  }

  function colorDe(pal, sh) {
    var tabla = PAL[pal] || PAL.red;
    return tabla[clamp(sh, 0, 5)];
  }

  function claroDe(pal, sh) {
    var tabla = CLARO[pal] || CLARO.red;
    return tabla[clamp(sh, 0, 5)];
  }

  function tenueDe(pal, sh) {
    var tabla = TENUE[pal] || TENUE.red;
    return tabla[clamp(sh, 0, 5)];
  }

  function push(pts, x, y, z, pal, sombra, nacer, rng, ch) {
    var j = rng() < 0.78 ? 0 : rng() < 0.5 ? -1 : 1;
    var sh = clamp((sombra | 0) + j, 0, 5);
    if (sombra >= 3) sh = Math.max(sombra - 1, sh);
    var salt = (rng() * 4096) | 0;
    pts.push({
      x: x,
      y: y,
      z: z,
      pal: pal,
      sh: sh,
      b: clamp(nacer, 0, 1),
      salt: salt,
      ch: ch || glifo(sh, salt)
    });
  }

  function transformar(spec) {
    var sc = spec.s || 1;
    var yaw = spec.yaw || 0;
    var pitch = spec.pitch || 0;
    var roll = spec.roll || 0;
    var cy = Math.cos(yaw), sy = Math.sin(yaw);
    var cx = Math.cos(pitch), sx = Math.sin(pitch);
    var cr = Math.cos(roll), sr = Math.sin(roll);
    var ox = spec.x || 0, oy = spec.y || 0, oz = spec.z || 0;
    return function (x, y, z) {
      x *= sc;
      y *= sc;
      z *= sc;
      var x1 = x * cr - y * sr;
      var y1 = x * sr + y * cr;
      var z1 = z;
      var x2 = x1 * cy + z1 * sy;
      var z2 = -x1 * sy + z1 * cy;
      var y2 = y1;
      var y3 = y2 * cx - z2 * sx;
      var z3 = y2 * sx + z2 * cx;
      return { x: x2 + ox, y: y3 + oy, z: z3 + oz };
    };
  }

  function pasos(largoMundo) {
    return Math.max(2, Math.round(largoMundo / PASO));
  }

  function perfilLirio(u) {
    var subir = Math.sin(Math.min(1, u * 2.2) * Math.PI * 0.5);
    var panza = Math.sin(Math.PI * Math.pow(u, 0.85));
    var punta = Math.pow(1 - u, 0.38);
    var cuerpo = (0.18 * subir + 0.82 * panza) * (0.22 + 0.78 * punta);
    var base = 0.16 * (1 - u);
    return Math.max(cuerpo, base);
  }

  function garganta(pal) {
    if (pal === "cream" || pal === "white" || pal === "blush" || pal === "lemon" || pal === "gold") {
      return "throat";
    }
    return pal;
  }

  function addDisco(pts, lugar, x, y, z, r, pal, sombra, nacer, rng, sc) {
    var rm = r * (sc || 1);
    var n = pasos(rm * 2);
    for (var i = 0; i <= n; i++) {
      for (var j = 0; j <= n; j++) {
        var u = (i / n) * 2 - 1;
        var v = (j / n) * 2 - 1;
        if (u * u + v * v > 1) continue;
        var pos = lugar(x + u * r, y + v * r, z);
        var edge = u * u + v * v;
        push(pts, pos.x, pos.y, pos.z, pal, sombra + (edge > 0.72 ? 1 : 0), nacer, rng);
      }
    }
  }

  function addLirio(pts, spec, rng) {
    var lugar = transformar(spec);
    var sc = spec.s || 1;
    for (var p = 0; p < 6; p++) {
      var externo = p % 2 === 0;
      var ang = (p / 6) * Math.PI * 2;
      var alongX = Math.sin(ang);
      var alongY = Math.cos(ang);
      var acrossX = Math.cos(ang);
      var acrossY = -Math.sin(ang);
      var len = externo ? 0.58 : 0.47;
      var ancho = externo ? 0.27 : 0.19;
      var reflex = externo ? 0.42 : 0.16;
      var nu = pasos(len * sc);
      for (var i = 0; i <= nu; i++) {
        var u = i / nu;
        var half = perfilLirio(u) * ancho;
        var nv = Math.max(2, pasos(half * 2 * sc));
        var curl = reflex * Math.pow(u, 1.45);
        for (var j = 0; j <= nv; j++) {
          var v = (j / nv) * 2 - 1;
          var x = v * half;
          var y = u * len - curl * len * 0.28;
          var z = (externo ? 0.01 : 0.08) + (1 - u) * 0.06 * (1 - v * v) - curl * 0.2;
          var xr = alongX * y + acrossX * x;
          var yr = alongY * y + acrossY * x;
          var pos = lugar(xr, yr, z);
          var edge = Math.abs(v);
          var sombra = 4;
          if (edge > 0.82) sombra = 5;
          if (edge < 0.12 && u > 0.2 && u < 0.84) sombra = 3;
          if (u > 0.9) sombra = 5;
          if (!externo) sombra = Math.max(2, sombra - 1);
          var pal = u < 0.14 ? garganta(spec.pal) : spec.pal;
          if (u < 0.14 && pal === spec.pal) sombra = 2;
          var nacer = 0.4 + (externo ? 0.05 : 0) + u * 0.5;
          push(pts, pos.x, pos.y, pos.z, pal, sombra, nacer, rng);
        }
      }
    }

    addDisco(pts, lugar, 0, 0, 0.1, 0.07, garganta(spec.pal), 2, 0.72, rng, 1);

    for (var s = 0; s < 6; s++) {
      var a = (s / 6) * Math.PI * 2 + 0.32;
      var pasosFil = pasos(0.16 * sc);
      for (var t = 0; t <= pasosFil; t++) {
        var q = t / pasosFil;
        var rad = 0.018 + q * 0.055;
        var posF = lugar(Math.cos(a) * rad, Math.sin(a) * rad, 0.12 + q * 0.12);
        push(pts, posF.x, posF.y, posF.z, "anther", q > 0.72 ? 1 : 3, 0.8 + q * 0.18, rng, q > 0.8 ? "@" : "+");
      }
      addDisco(pts, lugar, Math.cos(a) * 0.08, Math.sin(a) * 0.08, 0.25, 0.02, "anther", 1, 0.92, rng, 1);
    }

    var pasosP = pasos(0.16 * sc);
    for (var k = 0; k <= pasosP; k++) {
      var q2 = k / pasosP;
      var posP = lugar(0.004, 0, 0.14 + q2 * 0.16);
      push(pts, posP.x, posP.y, posP.z, "pistil", 3, 0.84 + q2 * 0.14, rng, "|");
    }
    addDisco(pts, lugar, 0, 0, 0.32, 0.028, "pistil", 4, 0.96, rng, 1);
  }

  function addCapullo(pts, spec, rng) {
    var lugar = transformar(spec);
    var sc = spec.s || 1;
    var len = 0.42;
    var nu = pasos(len * sc);
    for (var i = 0; i <= nu; i++) {
      var u = i / nu;
      var rad = 0.085 * Math.sin(Math.PI * Math.pow(u, 0.65)) * (1.05 - u * 0.35);
      var circ = Math.max(PASO * 2, Math.PI * 2 * rad * sc);
      var nv = Math.max(5, Math.round(circ / PASO));
      for (var j = 0; j < nv; j++) {
        var a = (j / nv) * Math.PI * 2;
        var pos = lugar(Math.cos(a) * rad, u * len - 0.06, Math.sin(a) * rad);
        var pal = u > 0.58 ? spec.pal : "leaf";
        var sombra = u > 0.75 ? 4 : u > 0.58 ? 3 : 2;
        push(pts, pos.x, pos.y, pos.z, pal, sombra, 0.28 + u * 0.4, rng);
      }
    }
  }

  function addRosa(pts, spec, rng) {
    var lugar = transformar(spec);
    var sc = spec.s || 1;
    var capas = [
      { n: 7, rad: 0.2, rx: 0.155, ry: 0.2, z: 0.0, sh: 3 },
      { n: 6, rad: 0.12, rx: 0.13, ry: 0.16, z: 0.06, sh: 3 },
      { n: 5, rad: 0.06, rx: 0.1, ry: 0.12, z: 0.11, sh: 2 },
      { n: 4, rad: 0.02, rx: 0.07, ry: 0.08, z: 0.16, sh: 1 }
    ];
    for (var li = 0; li < capas.length; li++) {
      var L = capas[li];
      for (var p = 0; p < L.n; p++) {
        var ang = (p / L.n) * Math.PI * 2 + li * 0.55;
        var ca = Math.cos(ang), sa = Math.sin(ang);
        var cx = ca * L.rad;
        var cy = sa * L.rad;
        var nu = pasos(L.ry * 2 * sc);
        var nv = pasos(L.rx * 2 * sc);
        for (var i = 0; i <= nu; i++) {
          var u = (i / nu) * 2 - 1;
          for (var j = 0; j <= nv; j++) {
            var v = (j / nv) * 2 - 1;
            var borde = u * u * 0.92 + v * v;
            if (borde > 1) continue;
            var lx = u * L.ry;
            var ly = v * L.rx;
            var x = cx + lx * ca - ly * sa;
            var y = cy + lx * sa + ly * ca;
            var z = L.z + (1 - borde) * 0.04 - borde * 0.05;
            var pos = lugar(x, y, z);
            var sombra = L.sh;
            if (borde > 0.72) sombra += 2;
            else if (borde > 0.45) sombra += 1;
            if (u < -0.35) sombra -= 1;
            var nacer = 0.36 + li * 0.1 + (u + 1) * 0.08;
            push(pts, pos.x, pos.y, pos.z, spec.pal, sombra, nacer, rng);
          }
        }
      }
    }

    var dorado = Math.PI * (3 - Math.sqrt(5));
    var N = Math.round(520 * sc * sc + 90);
    for (var i = 0; i < N; i++) {
      var r = 0.07 * Math.sqrt((i + 0.5) / N);
      var a = i * dorado;
      var posC = lugar(Math.cos(a) * r, Math.sin(a) * r, 0.22);
      push(pts, posC.x, posC.y, posC.z, spec.pal, r < 0.03 ? 0 : 1, 0.82, rng, SEMILLAS[i % SEMILLAS.length]);
    }
  }

  function addTulipan(pts, spec, rng) {
    var lugar = transformar(spec);
    var sc = spec.s || 1;
    var len = spec.h || 0.75;
    var open = spec.open == null ? 0.8 : spec.open;
    for (var p = 0; p < 6; p++) {
      var externo = p % 2 === 0;
      var ang = (p / 6) * Math.PI * 2;
      var c = Math.cos(ang), s = Math.sin(ang);
      var luz = 0.4 + 0.6 * Math.max(0, c);
      var nu = pasos(len * sc);
      var anchoMax = (externo ? 0.2 : 0.15) * (0.72 + 0.28 * open);
      for (var i = 0; i <= nu; i++) {
        var u = i / nu;
        var perfil = Math.sin(Math.PI * Math.pow(u, 0.8)) * Math.pow(1 - u, 0.2);
        var half = anchoMax * Math.max(perfil, u < 0.15 ? 0.35 : 0);
        var cup = (0.03 + 0.11 * Math.sin(u * Math.PI * 0.85)) * open;
        if (u > 0.78) cup += (u - 0.78) * 0.18 * open;
        var nv = Math.max(2, pasos(half * 2 * sc));
        for (var j = 0; j <= nv; j++) {
          var v = (j / nv) * 2 - 1;
          var xLocal = v * half;
          var y = u * len;
          var zLocal = cup * (1 - Math.abs(v) * 0.25);
          var x = xLocal * c + zLocal * s;
          var z = -xLocal * s + zLocal * c;
          var pos = lugar(x, y, z);
          var edge = Math.abs(v);
          var sombra = 2 + Math.round(luz * 2);
          if (edge > 0.75) sombra += 1;
          if (u > 0.88) sombra += 1;
          var pal = u < 0.08 ? "leaf" : spec.pal;
          push(pts, pos.x, pos.y, pos.z, pal, sombra, 0.38 + u * 0.55, rng);
        }
      }
    }
  }

  function addGirasol(pts, spec, rng) {
    var lugar = transformar(spec);
    var sc = spec.s || 1;
    var R = 0.3;
    var dorado = Math.PI * (3 - Math.sqrt(5));
    var N = Math.round(1700 * sc * sc + 200);
    for (var i = 0; i < N; i++) {
      var r = R * Math.sqrt((i + 0.5) / N);
      var a = i * dorado;
      var pos = lugar(Math.cos(a) * r, Math.sin(a) * r, 0.06);
      var t = r / R;
      var pal = i % 8 === 0 || t < 0.16 ? "seed" : "seed2";
      var sombra = t > 0.78 ? 4 : t > 0.45 ? 3 : 2;
      push(pts, pos.x, pos.y, pos.z, pal, sombra, 0.5 + t * 0.25, rng, SEMILLAS[i % 4]);
    }

    var capas = [
      { n: 28, largo: 0.5, ancho: 0.075, z: 0, rot: 0 },
      { n: 24, largo: 0.4, ancho: 0.06, z: 0.05, rot: 0.13 }
    ];
    for (var li = 0; li < capas.length; li++) {
      var L = capas[li];
      for (var p = 0; p < L.n; p++) {
        var ang = L.rot + (p / L.n) * Math.PI * 2;
        var ca = Math.cos(ang), sa = Math.sin(ang);
        var nu = pasos(L.largo * sc);
        for (var ii = 0; ii <= nu; ii++) {
          var u = ii / nu;
          var half = L.ancho * Math.sin(Math.PI * Math.pow(u, 0.75)) * (1 - u * 0.15);
          var nv = Math.max(2, pasos(half * 2 * sc));
          for (var jj = 0; jj <= nv; jj++) {
            var v = (jj / nv) * 2 - 1;
            var along = R * 0.9 + u * L.largo;
            var across = v * half;
            var posP = lugar(along * ca - across * sa, along * sa + across * ca, L.z + (1 - Math.abs(v)) * 0.03);
            var edge = Math.abs(v);
            var sombra = u < 0.18 ? 2 : u > 0.78 ? 5 : 3;
            if (edge > 0.7) sombra = Math.min(5, sombra + 1);
            push(pts, posP.x, posP.y, posP.z, spec.pal || "gold", sombra, 0.32 + u * 0.45, rng);
          }
        }
      }
    }
  }

  function addHoja(pts, spec, rng) {
    var len = spec.len;
    var ang = spec.ang;
    var ca = Math.cos(ang), sa = Math.sin(ang);
    var px = -sa, py = ca;
    var nu = pasos(len);
    var pal = spec.pal || "leaf";
    var b0 = spec.b0 == null ? 0.08 : spec.b0;
    var b1 = spec.b1 == null ? 0.48 : spec.b1;
    for (var i = 0; i <= nu; i++) {
      var t = i / nu;
      var perfil = Math.sin(Math.PI * Math.pow(t, 0.7)) * Math.pow(1 - t * 0.08, 1);
      var diente = 1 + 0.07 * Math.sin(t * 26);
      var half = spec.wid * perfil * diente;
      if (half < 0.004) continue;
      var nv = Math.max(2, pasos(half * 2));
      var curva = Math.sin(t * Math.PI) * (spec.curve || 0);
      var along = t * len;
      for (var j = 0; j <= nv; j++) {
        var v = (j / nv) * 2 - 1;
        var across = v * half + curva;
        var x = spec.x + along * ca + across * px;
        var y = spec.y + along * sa + across * py;
        var edge = Math.abs(v);
        var vena = Math.exp(-v * v * 20);
        var sombra = 3;
        if (vena > 0.62) sombra = 1;
        else if (edge > 0.78) sombra = 4;
        if (t > 0.8) sombra = Math.min(5, sombra + 1);
        var z = (spec.z || 0.4) + (1 - edge) * 0.03;
        var nacer = b0 + t * (b1 - b0);
        push(pts, x, y, z, pal, sombra, nacer, rng);
      }
    }
  }

  function addTallo(pts, desde, hasta, spec, rng) {
    var ctrl = spec.ctrl;
    var largo = Math.hypot(hasta.x - desde.x, hasta.y - desde.y);
    var nu = pasos(largo);
    var grosor = spec.thick || 0.026;
    for (var i = 0; i <= nu; i++) {
      var t = i / Math.max(1, nu);
      var u = 1 - t;
      var x = u * u * desde.x + 2 * u * t * ctrl.x + t * t * hasta.x;
      var y = u * u * desde.y + 2 * u * t * ctrl.y + t * t * hasta.y;
      var t2 = Math.min(1, t + 0.03);
      var u2 = 1 - t2;
      var x2 = u2 * u2 * desde.x + 2 * u2 * t2 * ctrl.x + t2 * t2 * hasta.x;
      var y2 = u2 * u2 * desde.y + 2 * u2 * t2 * ctrl.y + t2 * t2 * hasta.y;
      var tx = x2 - x, ty = y2 - y;
      var mag = Math.hypot(tx, ty) || 1;
      var nx = -ty / mag, ny = tx / mag;
      var nv = Math.max(2, pasos(grosor * 2));
      for (var j = 0; j <= nv; j++) {
        var v = (j / nv) * 2 - 1;
        var sombra = v < -0.25 ? 1 : v > 0.45 ? 3 : 2;
        var nacer = 0.02 + t * 0.34;
        push(
          pts,
          x + nx * v * grosor,
          y + ny * v * grosor,
          spec.z || 0.02,
          "stem",
          sombra,
          nacer,
          rng
        );
      }
    }
  }

  function addTallos(pts, flores, rng, yBase, inset) {
    for (var i = 0; i < flores.length; i++) {
      var f = flores[i];
      var separacion = (i - (flores.length - 1) / 2) * 0.03;
      var desde = { x: separacion * 0.35, y: yBase };
      var hasta = { x: f.x + (f.dx || 0), y: f.y - (inset || 0.02) };
      var ctrl = {
        x: f.x * 0.42 + separacion,
        y: (desde.y + hasta.y) * 0.5
      };
      addTallo(pts, desde, hasta, { ctrl: ctrl, thick: f.stem || 0.024, z: 0.04 }, rng);
    }
  }

  function abanico(pts, rng, spec) {
    var hojas = spec.hojas;
    for (var i = 0; i < hojas.length; i++) {
      var h = hojas[i];
      addHoja(pts, {
        x: h.x == null ? spec.x : h.x,
        y: h.y == null ? spec.y : h.y,
        ang: h.ang,
        len: h.len,
        wid: h.wid,
        curve: h.curve || 0,
        z: h.z == null ? 0.55 : h.z,
        pal: h.pal || "leaf",
        b0: 0.1,
        b1: 0.5
      }, rng);
    }
  }

  function addFlorChica(pts, spec, rng) {
    var R = 0.062 * (spec.s || 1);
    var petals = 5;
    var pal = spec.pal || "pink";
    for (var p = 0; p < petals; p++) {
      var ang = (spec.rot || 0) + (p / petals) * Math.PI * 2;
      var cx = spec.x + Math.cos(ang) * R * 0.62;
      var cy = spec.y + Math.sin(ang) * R * 0.62;
      var n = Math.max(2, pasos(R * 1.5));
      for (var i = 0; i <= n; i++) {
        for (var j = 0; j <= n; j++) {
          var u = (i / n) * 2 - 1;
          var v = (j / n) * 2 - 1;
          if (u * u + v * v > 1) continue;
          var edge = u * u + v * v;
          push(
            pts,
            cx + u * R * 0.78,
            cy + v * R * 0.78,
            (spec.z || 0.3) + (1 - edge) * 0.01,
            pal,
            edge > 0.62 ? 4 : 3,
            spec.b == null ? 0.55 : spec.b,
            rng
          );
        }
      }
    }
    var cN = Math.max(2, pasos(R));
    for (var a = 0; a <= cN; a++) {
      for (var b = 0; b <= cN; b++) {
        var u2 = (a / cN) * 2 - 1;
        var v2 = (b / cN) * 2 - 1;
        if (u2 * u2 + v2 * v2 > 1) continue;
        push(pts, spec.x + u2 * R * 0.34, spec.y + v2 * R * 0.34, (spec.z || 0.3) + 0.03, "gold", 4, spec.b == null ? 0.7 : spec.b + 0.1, rng, "*");
      }
    }
  }

  function puntoCorazon(t) {
    var s = Math.sin(t);
    var x = 16 * s * s * s;
    var y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    return { x: x / 15.2, y: (y + 2.4) / 15.2 };
  }

  function escenaLirios(rng) {
    var pts = [];
    var flores = [
      { x: -0.72, y: 0.08, s: 0.52, yaw: -0.55, pitch: 0.22, roll: 0.35, pal: "lemon", z: 0.04 },
      { x: 0.76, y: 0.1, s: 0.5, yaw: 0.58, pitch: 0.18, roll: -0.4, pal: "gold", z: 0.05 },
      { x: -0.38, y: 0.38, s: 0.64, yaw: -0.22, pitch: 0.1, roll: 0.55, pal: "pink", z: 0.18 },
      { x: 0.42, y: 0.36, s: 0.6, yaw: 0.3, pitch: 0.08, roll: -0.35, pal: "magenta", z: 0.2 },
      { x: 0.04, y: 0.16, s: 0.88, yaw: 0.03, pitch: -0.05, roll: 0.12, pal: "red", z: 0.38 },
      { x: 0.52, y: -0.18, s: 0.54, yaw: 0.36, pitch: 0.06, roll: 0.8, pal: "crimson", z: 0.44 },
      { x: -0.46, y: -0.12, s: 0.58, yaw: -0.28, pitch: 0.05, roll: -0.15, pal: "lavender", z: 0.42 },
      { x: 0.02, y: -0.36, s: 0.92, yaw: -0.02, pitch: 0.08, roll: 0.02, pal: "cream", z: 0.66 }
    ];
    for (var i = 0; i < flores.length; i++) addLirio(pts, flores[i], rng);
    addCapullo(pts, { x: -0.62, y: 0.52, s: 0.55, yaw: -0.25, pitch: -0.7, roll: 0.2, pal: "pink", z: 0.22 }, rng);
    addCapullo(pts, { x: 0.7, y: 0.5, s: 0.5, yaw: 0.3, pitch: -0.6, roll: -0.2, pal: "red", z: 0.22 }, rng);
    addTallos(pts, flores, rng, -1.02, 0.02);
    abanico(pts, rng, {
      x: 0,
      y: -0.86,
      hojas: [
        { ang: Math.PI * 0.98, len: 0.48, wid: 0.09, curve: 0.1, pal: "leaf", z: 0.5 },
        { ang: Math.PI * 0.8, len: 0.62, wid: 0.1, curve: 0.08, pal: "leaf2", z: 0.58 },
        { ang: Math.PI * 0.66, len: 0.5, wid: 0.08, curve: -0.04, pal: "leaf", z: 0.78 },
        { ang: Math.PI * 0.5, len: 0.36, wid: 0.07, curve: 0.02, pal: "leaf3", z: 0.88 },
        { ang: Math.PI * 0.34, len: 0.46, wid: 0.08, curve: 0.04, pal: "leaf", z: 0.8 },
        { ang: Math.PI * 0.18, len: 0.6, wid: 0.1, curve: -0.08, pal: "leaf2", z: 0.56 },
        { ang: Math.PI * 0.04, len: 0.42, wid: 0.075, curve: -0.1, pal: "leaf3", z: 0.48 }
      ]
    });
    return pts;
  }

  function escenaRosas(rng) {
    var pts = [];
    var flores = [
      { x: -0.5, y: 0.2, s: 0.62, yaw: -0.35, pitch: 0.16, roll: 0.2, pal: "crimson", z: 0.1 },
      { x: 0.52, y: 0.18, s: 0.6, yaw: 0.38, pitch: 0.14, roll: -0.3, pal: "pink", z: 0.12 },
      { x: 0.0, y: 0.3, s: 0.52, yaw: 0.04, pitch: 0.22, roll: 0.5, pal: "blush", z: 0.08 },
      { x: -0.24, y: 0.0, s: 0.72, yaw: -0.1, pitch: 0.02, roll: 0.1, pal: "red", z: 0.32 },
      { x: 0.28, y: -0.02, s: 0.68, yaw: 0.16, pitch: 0.02, roll: -0.15, pal: "wine", z: 0.34 },
      { x: 0.0, y: -0.32, s: 0.78, yaw: 0.0, pitch: -0.04, roll: 0.12, pal: "cream", z: 0.56 }
    ];
    for (var i = 0; i < flores.length; i++) addRosa(pts, flores[i], rng);
    addTallos(pts, flores.map(function (f) {
      return { x: f.x, y: f.y - f.s * 0.3, stem: 0.022 };
    }), rng, -0.92, 0);
    abanico(pts, rng, {
      x: 0,
      y: -0.9,
      hojas: [
        { ang: Math.PI * 0.95, len: 0.42, wid: 0.08, curve: 0.08, pal: "leaf", z: 0.5 },
        { ang: Math.PI * 0.76, len: 0.55, wid: 0.09, curve: 0.05, pal: "leaf2", z: 0.62 },
        { ang: Math.PI * 0.55, len: 0.38, wid: 0.07, curve: -0.02, pal: "leaf3", z: 0.8 },
        { ang: Math.PI * 0.28, len: 0.52, wid: 0.09, curve: -0.06, pal: "leaf2", z: 0.58 },
        { ang: Math.PI * 0.08, len: 0.4, wid: 0.07, curve: -0.08, pal: "leaf", z: 0.48 }
      ]
    });
    return pts;
  }

  function escenaTulipanes(rng) {
    var pts = [];
    var flores = [
      { x: -0.7, y: -0.02, s: 1, h: 0.58, open: 0.7, yaw: -0.5, pitch: 0.05, roll: 0.1, pal: "gold", z: 0.12 },
      { x: -0.32, y: 0.08, s: 1, h: 0.74, open: 0.82, yaw: -0.18, pitch: 0, pal: "pink", z: 0.22 },
      { x: 0.05, y: 0.16, s: 1, h: 0.88, open: 0.76, yaw: 0.06, pitch: -0.04, pal: "red", z: 0.26 },
      { x: 0.4, y: 0.05, s: 1, h: 0.7, open: 0.88, yaw: 0.28, pitch: 0.04, pal: "crimson", z: 0.24 },
      { x: 0.72, y: -0.06, s: 1, h: 0.56, open: 0.64, yaw: 0.48, pitch: 0.08, pal: "lavender", z: 0.14 },
      { x: -0.02, y: -0.2, s: 1, h: 0.66, open: 0.9, yaw: -0.04, pitch: 0.02, pal: "white", z: 0.48 }
    ];
    for (var i = 0; i < flores.length; i++) addTulipan(pts, flores[i], rng);
    addTallos(pts, flores, rng, -1.2, 0);
    abanico(pts, rng, {
      x: 0,
      y: -1.08,
      hojas: [
        { ang: Math.PI * 0.9, len: 0.85, wid: 0.05, curve: 0.16, pal: "leaf", z: 0.55 },
        { ang: Math.PI * 0.72, len: 1.05, wid: 0.055, curve: 0.08, pal: "leaf2", z: 0.62 },
        { ang: Math.PI * 0.52, len: 0.7, wid: 0.045, curve: -0.04, pal: "leaf3", z: 0.72 },
        { ang: Math.PI * 0.28, len: 1.0, wid: 0.055, curve: -0.1, pal: "leaf2", z: 0.58 },
        { ang: Math.PI * 0.1, len: 0.72, wid: 0.045, curve: -0.14, pal: "leaf", z: 0.5 }
      ]
    });
    return pts;
  }

  function escenaGirasoles(rng) {
    var pts = [];
    var flores = [
      { x: -0.62, y: 0.22, s: 0.7, yaw: -0.45, pitch: 0.18, roll: 0.1, pal: "gold", z: 0.1 },
      { x: 0.66, y: 0.16, s: 0.64, yaw: 0.5, pitch: 0.14, roll: -0.2, pal: "lemon", z: 0.12 },
      { x: 0.02, y: -0.12, s: 1.08, yaw: 0.02, pitch: -0.12, roll: 0.05, pal: "gold", z: 0.42 }
    ];
    for (var i = 0; i < flores.length; i++) addGirasol(pts, flores[i], rng);
    addTallos(pts, flores.map(function (f) {
      return { x: f.x, y: f.y - f.s * 0.2, stem: 0.03 };
    }), rng, -1.12, 0);
    abanico(pts, rng, {
      x: 0,
      y: -0.95,
      hojas: [
        { ang: Math.PI * 0.92, len: 0.85, wid: 0.16, curve: 0.12, pal: "leaf", z: 0.55 },
        { ang: Math.PI * 0.72, len: 0.95, wid: 0.18, curve: 0.05, pal: "leaf2", z: 0.7 },
        { ang: Math.PI * 0.52, len: 0.7, wid: 0.15, curve: -0.04, pal: "leaf", z: 0.78 },
        { ang: Math.PI * 0.32, len: 0.9, wid: 0.17, curve: -0.08, pal: "leaf2", z: 0.66 },
        { ang: Math.PI * 0.12, len: 0.75, wid: 0.14, curve: -0.12, pal: "leaf3", z: 0.5 }
      ]
    });
    return pts;
  }

  function poligonoCorazon() {
    var poly = [];
    for (var i = 0; i < 220; i++) poly.push(puntoCorazon((i / 220) * Math.PI * 2));
    return poly;
  }

  function dentroDePoligono(x, y, poly) {
    var dentro = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var yi = poly[i].y, yj = poly[j].y;
      var xi = poly[i].x, xj = poly[j].x;
      if (((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / ((yj - yi) || 1e-9) + xi)) {
        dentro = !dentro;
      }
    }
    return dentro;
  }

  function escenaCorazon(rng, conFoto) {
    var pts = [];
    var pals = ["red", "pink", "crimson", "blush", "magenta", "wine", "cream"];
    var poly = poligonoCorazon();
    var muestras = 120;
    for (var i = 0; i < muestras; i++) {
      var t = (i / muestras) * Math.PI * 2;
      var a = puntoCorazon(t);
      var b = puntoCorazon(t + 0.012);
      var tx = b.x - a.x, ty = b.y - a.y;
      var mag = Math.hypot(tx, ty) || 1;
      var nx = ty / mag, ny = -tx / mag;
      if (nx * a.x + ny * (a.y - 0.02) < 0) { nx = -nx; ny = -ny; }
      for (var k = 0; k < 2; k++) {
        var x = a.x + nx * (k === 0 ? 0.02 : -0.08);
        var y = a.y + ny * (k === 0 ? 0.02 : -0.08);
        if (conFoto && x * x + (y - 0.06) * (y - 0.06) < 0.05) continue;
        addFlorChica(pts, {
          x: x,
          y: y,
          s: k === 0 ? 1.15 : 0.85,
          pal: pals[(i + k * 2) % pals.length],
          rot: i * 0.8,
          z: 0.45,
          b: clamp(0.15 + (0.9 - y) * 0.4, 0.08, 0.95)
        }, rng);
      }
    }

    for (var y = -1.12; y <= 1.12; y += 0.016) {
      for (var x = -1.2; x <= 1.2; x += 0.016) {
        if (!dentroDePoligono(x, y, poly)) continue;
        if (conFoto && x * x + (y - 0.05) * (y - 0.05) < 0.05) continue;
        var idx = Math.abs((x * 48) | 0) + Math.abs((y * 31) | 0);
        push(
          pts, x, y, 0.08,
          pals[idx % pals.length],
          3 + (idx % 3 === 0 ? 1 : 0),
          clamp(0.2 + (0.95 - y) * 0.45, 0.05, 1),
          rng,
          SEMILLAS[idx % SEMILLAS.length]
        );
      }
    }
    for (var y2 = -1.05; y2 <= 1.0; y2 += 0.11) {
      for (var x2 = -1.1; x2 <= 1.1; x2 += 0.11) {
        if (!dentroDePoligono(x2, y2, poly)) continue;
        if (conFoto && x2 * x2 + (y2 - 0.05) * (y2 - 0.05) < 0.07) continue;
        addFlorChica(pts, {
          x: x2,
          y: y2,
          s: 0.85,
          pal: pals[Math.abs((x2 * 9 + y2 * 5) | 0) % pals.length],
          rot: x2 * 5 + y2,
          z: 0.28,
          b: clamp(0.3 + (0.85 - y2) * 0.4, 0.1, 0.95)
        }, rng);
      }
    }

    var acentos = [
      { t: 0.5, s: 0.34, pal: "red" },
      { t: Math.PI * 2 - 0.5, s: 0.34, pal: "pink" },
      { t: Math.PI, s: 0.38, pal: "wine" }
    ];
    for (var q = 0; q < acentos.length; q++) {
      var pt = puntoCorazon(acentos[q].t);
      addRosa(pts, { x: pt.x, y: pt.y, s: acentos[q].s, z: 0.72, pal: acentos[q].pal, roll: q }, rng);
    }

    abanico(pts, rng, {
      x: 0,
      y: -1.02,
      hojas: [
        { ang: Math.PI * 0.85, len: 0.45, wid: 0.08, curve: 0.1, pal: "leaf", z: 0.3 },
        { ang: Math.PI * 0.2, len: 0.45, wid: 0.08, curve: -0.1, pal: "leaf2", z: 0.3 },
        { ang: Math.PI * 0.55, len: 0.32, wid: 0.07, curve: 0.02, pal: "leaf3", z: 0.25 }
      ]
    });
    return pts;
  }

  function margen(pts) {
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i];
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    var dx = (maxX - minX) * 0.04;
    var dy = (maxY - minY) * 0.05;
    return { minX: minX - dx, maxX: maxX + dx, minY: minY - dy, maxY: maxY + dy };
  }

  function generar(ramo, opciones) {
    var rng = rngDe(String(ramo));
    var pts = null;
    if (ramo === "lirios") pts = escenaLirios(rng);
    else if (ramo === "rosas") pts = escenaRosas(rng);
    else if (ramo === "tulipanes") pts = escenaTulipanes(rng);
    else if (ramo === "girasoles") pts = escenaGirasoles(rng);
    else if (ramo === "corazon") pts = escenaCorazon(rng, !!(opciones && opciones.foto));
    if (!pts) return null;
    return { puntos: pts, margen: margen(pts) };
  }

  return {
    generar: generar,
    colorDe: colorDe,
    claroDe: claroDe,
    tenueDe: tenueDe,
    glifo: glifo,
    SETS: SETS
  };
})();

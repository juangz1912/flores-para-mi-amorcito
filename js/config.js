/* ============================================================
   REGALO — edita solo este archivo.
   Cambia los textos entre comillas. No borres las comas.
   Si la página se queda en negro, suele faltar una coma
   o sobrar unas comillas.

   {nombre} se escribe como en medio de una frase
   ("mi amorcito"). Si va al inicio, la página pone la mayúscula.
   {aniversario} se cambia por la frase de abajo.
   ============================================================ */

var CONFIG = {
  // Como lo dices en medio de una frase. Ejemplo: "mi amorcito"
  nombreDeElla: "mi amorcito",

  // El día en que empezaron. 12 de octubre de 2024.
  // El 12 de diciembre de 2026 cumple 2 años y 2 meses.
  fechaInicio: "2024-10-12",

  aniversario: "2 años y 2 meses",

  // Segundos que cada ramo permanece quieto antes de pasar al siguiente.
  // La carta espera a terminar de escribirse y luego usa su propio tiempo.
  segundosPorEscena: 12,

  // Música de fondo, por el reproductor de YouTube (sin archivos ni scripts externos).
  // Cambia youtubeId si quieres otra canción. respaldo se usa si esa no se puede reproducir.
  // El celular no deja que suene sola: arranca con el primer toque. volumenCancion va de 0 a 1.
  cancion: {
    titulo: "Out of My Mind — Ye",
    youtubeId: "mimgWuGJKqE",
    respaldo: "xJy1bCLx_Kc"
  },
  volumenCancion: 0.55,

  // Última escena: los caracteres se juntan hasta formar esta frase.
  // {nombre} se escribe en minúscula en medio de la oración.
  fraseFinal: "Te amo, {nombre}",

  mensaje: "Mi amorcito, felices meses. Aunque ya van 11 meses que estamos a distancia, quiero que sepas que mi amor por ti sigue intacto. Espero que logremos seguir creciendo juntos y mejorar este equipo con mucho amor. Ya casi vuelves, y espero que todas tus metas se cumplan y se hagan realidad.",

  /* Fotos ya reducidas, en assets/fotos/.
     giro es la inclinación del polaroid.
     ascii: true dibuja esa foto primero con caracteres
     y después aparece la foto de verdad. */
  fotos: [
    { src: "assets/fotos/cena.jpg", texto: "La cena del crucero", giro: "-4deg" },
    { src: "assets/fotos/cubierta.jpg", texto: "Atardecer en cubierta", giro: "3deg" },
    { src: "assets/fotos/cartagena.jpg", texto: "Cartagena desde el barco", giro: "-2.5deg", ascii: true },
    { src: "assets/fotos/picnic.jpg", texto: "Tu cumpleaños", giro: "3.5deg" }
  ],

  /* ramo: lirios, rosas, tulipanes, girasoles, corazon.
     tipo "carta" es la lectura. tipo "recuerdos" son las fotos.
     \n dentro del título baja de línea.
     segundos, si está, reemplaza a segundosPorEscena en esa escena. */
  escenas: [
    {
      ramo: "lirios",
      encima: "",
      titulo: "¿Quién necesita flores\ncuando puedes programarlas?",
      subtitulo: "Para {nombre}",
      mostrarContador: false
    },
    {
      ramo: "rosas",
      encima: "desde el 12 de octubre",
      titulo: "{aniversario}",
      subtitulo: "aunque haya un mar en medio",
      mostrarContador: true
    },
    {
      ramo: "tulipanes",
      encima: "",
      titulo: "Once meses lejos",
      subtitulo: "y sigues siendo mi lugar",
      mostrarContador: false
    },
    {
      ramo: "girasoles",
      encima: "",
      titulo: "Ya casi vuelves",
      subtitulo: "esta vez el abrazo se queda",
      mostrarContador: false
    },
    {
      ramo: "corazon",
      encima: "",
      titulo: "Te quiero, {nombre}",
      subtitulo: "Felices {aniversario}",
      mostrarContador: true
    },
    {
      tipo: "carta",
      encima: "léelo despacio",
      titulo: "",
      subtitulo: "",
      segundos: 20
    },
    {
      tipo: "recuerdos",
      encima: "",
      titulo: "Esto no se lo llevó\nla distancia",
      subtitulo: "",
      segundos: 16
    },
    {
      tipo: "frase",
      encima: "",
      titulo: "",
      subtitulo: "",
      segundos: 18
    }
  ]
};

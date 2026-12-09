/* ============================================================
   REGALO — edita solo este archivo.
   Cambia los textos entre comillas. No borres las comas.
   Si la página se queda en negro, suele faltar una coma
   o sobrar unas comillas.
   ============================================================ */

var CONFIG = {
  // El nombre de ella. Ejemplo: "Valentina"
  nombreDeElla: "NOMBRE_DE_ELLA",

  // El día en que empezaron, en formato AAAA-MM-DD.
  // También puedes poner la hora: AAAA-MM-DDTHH:MM
  // Ejemplo: "2024-10-08" o "2024-10-08T21:30"
  // Déjalo como "FECHA_INICIO" si todavía no quieres el contador.
  fechaInicio: "FECHA_INICIO",

  // La frase del aniversario. Aparece donde escribas {aniversario}.
  aniversario: "2 años y 2 meses",

  // Segundos que cada ramo permanece quieto antes de pasar al siguiente.
  // No cuenta la animación de aparición. 0 = solo avanza al tocar.
  segundosPorEscena: 12,

  // Foto opcional, en la misma carpeta que index.html.
  // Ejemplo: "foto.jpg"   Déjalo en "" si no quieres foto.
  foto: "",

  // Canción opcional, en mp3 u ogg, en la misma carpeta.
  // Ejemplo: "cancion.mp3"   El navegador no deja que suene sola:
  // aparecerá un botón para ponerla.
  cancion: "",

  // Volumen de la canción, de 0 a 1.
  volumenCancion: 0.55,

  /* Cada escena es un ramo y sus frases.
     ramo puede ser: "lirios", "rosas", "tulipanes", "girasoles" o "corazon".
     En los textos puedes usar {nombre} y {aniversario}.
     Un \n dentro del título parte la frase en dos líneas.
     mostrarContador: true enseña el tiempo juntos, si fechaInicio es válida.
     mostrarFoto: true enseña la foto en el centro, si configuraste una. */
  escenas: [
    {
      ramo: "lirios",
      encima: "",
      titulo: "¿Quién necesita flores\ncuando puedes programarlas?",
      subtitulo: "Para {nombre}",
      mostrarContador: false,
      mostrarFoto: false
    },
    {
      ramo: "rosas",
      encima: "hoy cumplimos",
      titulo: "{aniversario}",
      subtitulo: "y pienso quedarme",
      mostrarContador: true,
      mostrarFoto: false
    },
    {
      ramo: "tulipanes",
      encima: "",
      titulo: "Gracias por quedarte",
      subtitulo: "en los días buenos y en los otros",
      mostrarContador: false,
      mostrarFoto: false
    },
    {
      ramo: "girasoles",
      encima: "",
      titulo: "Contigo, el tiempo\nse siente corto",
      subtitulo: "y la vida, enorme",
      mostrarContador: false,
      mostrarFoto: false
    },
    {
      ramo: "corazon",
      encima: "",
      titulo: "Te quiero, {nombre}",
      subtitulo: "Felices {aniversario}",
      mostrarContador: true,
      mostrarFoto: true
    }
  ]
};

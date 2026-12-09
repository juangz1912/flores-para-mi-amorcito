# Un ramo que no se marchita

Una página para regalar: ramos de flores dibujados solo con caracteres, sobre fondo negro. Pasa de lirios a rosas, tulipanes, girasoles y un corazón. Todo el texto personal está en un solo archivo.

No usa librerías, ni fuentes de internet, ni nada que haya que instalar. El código es de esta carpeta.

## Abrirla en la computadora

Haz doble clic en `index.html`. Se abre en el navegador.

También puedes, desde esta carpeta, arrancar un servidor mínimo:

```bash
python3 -m http.server 8000
```

Y entrar a [http://127.0.0.1:8000](http://127.0.0.1:8000).

## Qué editar

Solo `js/config.js`. Ahí está:

- `nombreDeElla` — cámbialo por su nombre. Donde veas `{nombre}` en los textos, se pone solo.
- `fechaInicio` — el día en que empezaron, como `2024-10-08`. Si pones la hora, `2024-10-08T21:30`. Mientras siga diciendo `FECHA_INICIO`, no aparece el contador.
- `aniversario` — la frase fija, por ejemplo `2 años y 2 meses`. Se usa donde escribas `{aniversario}`.
- `segundosPorEscena` — cuánto descansa cada ramo antes de cambiar. `0` lo deja solo manual.
- `foto` — el nombre de una imagen en esta misma carpeta, por ejemplo `foto.jpg`. Vacío si no quieres foto. Sale en la última escena.
- `cancion` — un archivo `mp3` u `ogg` en esta misma carpeta. Aparece un botón: el navegador no deja que la música arranque sola.
- `escenas` — los cinco mensajes. Puedes reescribirlos. `\n` dentro del título baja de línea. `ramo` puede ser `lirios`, `rosas`, `tulipanes`, `girasoles` o `corazon`.

No quites las comas ni las comillas. Si la página se queda negra, el aviso de abajo suele decir qué falló.

Para verla en el celular hace falta publicarla, o estar en la misma red y abrir `http://LA-IP-DE-TU-COMPUTADORA:8000` mientras corre el servidor de arriba.

## Publicarla gratis

La forma más simple, sin cuenta de pago:

1. Entra a [https://app.netlify.com/drop](https://app.netlify.com/drop).
2. Arrastra esta carpeta (la que contiene `index.html`).
3. Netlify te da un enlace. Ese enlace es el regalo. Ábrelo en el iPhone.

Otra opción es GitHub Pages: sube la carpeta a un repositorio, en Settings → Pages elige la rama `main` y la carpeta raíz. En un minuto queda en `https://tu-usuario.github.io/el-repo/`.

Si la publicas, cualquiera con el enlace puede leer el nombre, los mensajes y la foto. No pongas contraseñas ni nada que no quieras compartir.

## Cómo se recorre

Toca o haz clic para el siguiente ramo. Desliza a la derecha, o pulsa la flecha izquierda, para volver. Los puntos de abajo saltan a un ramo concreto. Las flores crecen al abrir la página, se mecen un poco y los caracteres parpadean. Entre un ramo y otro, los caracteres se disuelven.

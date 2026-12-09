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

- `nombreDeElla` — escríbelo como en medio de una frase (`mi amorcito`). La página pone la mayúscula si va al inicio. `{nombre}` se reemplaza solo.
- `fechaInicio` — el día en que empezaron, `2024-10-12`. El contador de abajo suma años, meses, días, horas, minutos y segundos, y se mueve cada segundo.
- `aniversario` — la frase fija. Se usa donde escribas `{aniversario}`.
- `fraseFinal` — el texto que arman los caracteres en la última escena. `{nombre}` se reemplaza solo.
- `mensaje` — la carta. Se escribe sola en su escena. Un toque la termina.
- `fotos` — la lista de la galería, en `assets/fotos/`. Cada foto entra hecha de caracteres y se disuelve en la imagen.
- `cancion` — la música de fondo. `youtubeId` es el video; `respaldo` se usa si ese no suena. Arranca con el primer toque. El botón ♪ pausa y sigue.
- `escenas` — los mensajes. `\n` dentro del título baja de línea. `ramo` puede ser `lirios`, `rosas`, `tulipanes`, `girasoles` o `corazon`. `tipo: "carta"` es la lectura, `tipo: "recuerdos"` las fotos y `tipo: "frase"` la frase final.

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

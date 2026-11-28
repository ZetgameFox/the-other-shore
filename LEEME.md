# The Other Shore: lector web

Una página web que muestra la novela como un libro: se pasa de página deslizando el dedo o tocando los bordes de la pantalla.

## Qué hay en esta carpeta

| Archivo | Para qué sirve |
| --- | --- |
| `index.html` | La página |
| `estilo.css` | El aspecto: colores, letra y portada |
| `lector.js` | Lo que hace funcionar el libro. Al principio están el título, el subtítulo y el autor por si los quieres cambiar |
| `capitulos/` | Los capítulos publicados: `01.txt`, `02.txt`, `03.txt`… |
| `.nojekyll` | Archivo vacío que GitHub necesita para servir bien la web. No lo borres |

## Publicar un capítulo nuevo

1. Copia el siguiente archivo de la carpeta `capitulos-pendientes` (por ejemplo `02.txt`) dentro de `capitulos/`.
2. Haz commit y push.
3. Al minuto o dos ya aparece en la web. El enlace sigue siendo el mismo.

La página busca `01.txt`, `02.txt`, `03.txt`… en orden y se para en el primer número que falte. Por eso no hace falta tocar ningún otro archivo, pero tampoco hay que saltarse números.

## Formato de los capítulos

Son texto normal, en el mismo formato que el manuscrito:

- `## Capítulo 5`: el título del capítulo
- `# Segunda parte`: va encima del título y crea una página de "parte"
- `*Boston, 17:12 · Roma, 23:12*`: las líneas en cursiva justo debajo del título salen como cabecera del capítulo
- `*cursiva*` y `**negrita**`
- `---`: salto de escena
- `**Giulia:** *mensaje*`: se muestra como un mensaje de móvil (burbujas; los de `**Yo:**` salen a la derecha)
- `[juego]` en una línea sola, justo antes de unos mensajes: esos mensajes salen como el chat del videojuego
- `*Owen*` o `*Giulia*` en una línea sola: cambio de narrador (cambia el color de la escena)

El color y el dibujo de cada capítulo salen solos: azul y rascacielos para Boston, terracota y cúpula para Roma, dorado y avión cuando están de viaje.

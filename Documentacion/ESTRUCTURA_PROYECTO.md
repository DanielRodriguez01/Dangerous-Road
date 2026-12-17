# ESTRUCTURA DEL PROYECTO — DANGEROUS ROAD

## 1. Tecnologías

El proyecto se desarrollará utilizando:

- HTML5.
- CSS3.
- JavaScript puro (Vanilla JavaScript).
- HTML5 Canvas para representar los elementos gráficos y la acción del juego.

No se utilizarán frameworks como React ni motores de videojuegos externos.



El objetivo es mantener un proyecto liviano, sencillo de mantener y compatible con navegadores modernos.

## 2. Estructura general de carpetas

La estructura prevista para el proyecto será:
```css
JuegoAutos2D/
│
├── index.html
│
├── src/
│   ├── js/
│   │   ├── main.js
│   │   ├── Game.js
│   │   ├── Car.js
│   │   ├── Road.js
│   │   └── Obstacles.js
│   │
│   ├── css/
│   │   └── styles.css
│   │
│   └── assets/
│       ├── images/
│       └── sounds/
│
├── Documentacion/
│   ├── IDEA_GENERAL.md
│   ├── MECANICAS.md
│   ├── DISENO_VISUAL.md
│   └── ESTRUCTURA_PROYECTO.md
│
├── Prompts/
│
├── AGENTS.md
└── README.md
```

Esta estructura representa la organización inicial acordada. Podrá ampliarse en el futuro únicamente cuando exista una necesidad concreta y se haya aprobado el cambio.

## 3. Archivos principales

### index.html

Será el punto de entrada del juego.



Contendrá la estructura HTML necesaria para mostrar el juego y cargar los archivos CSS y JavaScript.

### main.js

Será el punto de inicio de JavaScript.



Se encargará de inicializar el juego y conectar los componentes principales.

### Game.js

Contendrá la lógica general del juego.



Será responsable de coordinar el funcionamiento de los distintos componentes y administrar el estado de la partida.

### Car.js

Contendrá la lógica relacionada con el automóvil del jugador.



Se encargará de su movimiento y de los aspectos propios del vehículo.

### Road.js

Contendrá la representación y el funcionamiento de la carretera.



Se encargará del desplazamiento visual del escenario y de los elementos correspondientes a la ruta.

### Obstacles.js

Contendrá la lógica relacionada con los obstáculos y las provisiones.



Se encargará de su representación y comportamiento dentro del juego.

### styles.css

Contendrá los estilos visuales de la interfaz y los elementos HTML del proyecto.

## 4. Recursos gráficos y sonidos

Dentro de `src/assets/` se almacenarán los recursos necesarios para el juego.



**images/**



Se utilizará para guardar imágenes, sprites, fondos y otros elementos gráficos.



**sounds/**



Se utilizará para guardar efectos de sonido y música del juego.

## 5. Documentación

La carpeta `Documentacion/` contendrá los documentos que describen el proyecto, sus mecánicas, su diseño visual y su organización técnica.

## 6. Prompts

La carpeta `Prompts/` se utilizará para guardar instrucciones importantes destinadas a Codex y otros registros relacionados con el trabajo asistido por IA.

## 7. Organización y mantenimiento

Se buscará mantener el código organizado y separado según la responsabilidad de cada componente.



Antes de incorporar nuevos archivos, carpetas o tecnologías, se deberá evaluar si realmente son necesarios.



No se deberán realizar modificaciones estructurales importantes sin autorización previa.

## 8. Consideraciones

- El proyecto debe mantenerse liviano.
- Se utilizará JavaScript puro.
- No se incorporarán dependencias externas sin autorización.
- Se evitará concentrar toda la lógica del juego en un único archivo.
- La estructura deberá permitir futuras ampliaciones.
- El diseño deberá contemplar dispositivos móviles, tablets y computadoras.
- La orientación principal del juego será horizontal (Landscape).

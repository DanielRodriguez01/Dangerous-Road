# 🚗 Dangerous Road

**Videojuego 2D de conducción y supervivencia desarrollado con JavaScript y HTML5 Canvas.**

Dangerous Road es un videojuego de supervivencia ambientado en una ciudad devastada por un tornado. El jugador debe conducir un automóvil a través de carreteras peligrosas, esquivando obstáculos, administrando los recursos del vehículo y tratando de llegar a un refugio.

El proyecto está desarrollado desde cero utilizando tecnologías web, sin motores de videojuegos ni frameworks externos.

---

## 🎮 Características principales

- **Conducción 2D Top-Down:** perspectiva desde arriba, con desplazamiento lateral del vehículo.
- **Entorno dinámico:** carreteras, edificios y escenarios que representan una ciudad devastada.
- **Obstáculos variados:** piedras, escombros, ramas, árboles arrancados, vehículos abandonados, pozos y socavones.
- **Sistema de daños:** impactos que afectan la integridad y el comportamiento del automóvil.
- **Deterioro visual:** abolladuras y suciedad acumulada en la carrocería.
- **Sistema de combustible:** consumo progresivo y fugas provocadas por daños en el tanque.
- **Provisiones:** objetos que permiten recuperar recursos durante el recorrido.
- **Progresión por niveles:** dificultad y duración crecientes.
- **Sistema de oportunidades:** permite reintentar sin perder todo el progreso.
- **Efectos visuales:** colisiones, salpicaduras, partículas y animaciones.
- **Sistema de pausa:** permite detener y reanudar la partida.

## 🕹️ Mecánicas de juego

El objetivo es sobrevivir al recorrido y llegar al refugio.

Durante la partida, el jugador debe:

- Esquivar obstáculos y evitar colisiones.
- Administrar la vida y el combustible del automóvil.
- Evitar daños estructurales excesivos.
- Recoger provisiones para recuperar recursos.
- Adaptarse a las condiciones cada vez más peligrosas de la carretera.

Los impactos pueden provocar daños acumulativos que afectan tanto la apariencia como el comportamiento del vehículo.

## 🛠️ Tecnologías utilizadas

| Tecnología | Utilización |
|---|---|
| HTML5 | Estructura del juego. |
| CSS3 | Estilos y adaptación visual. |
| JavaScript (Vanilla JS) | Lógica, mecánicas y comportamiento del juego. |
| HTML5 Canvas | Renderizado de escenarios, vehículo, obstáculos y efectos visuales. |
| Git | Control de versiones. |
| GitHub | Repositorio y publicación del código. |

## 🎮 Controles

### PC

| Tecla | Acción |
|---|---|
| ← / A | Mover el vehículo hacia la izquierda. |
| → / D | Mover el vehículo hacia la derecha. |
| ESPACIO | Pausar o reanudar la partida. |

### Dispositivos móviles

El juego contempla controles táctiles para facilitar la conducción en pantallas móviles.

## 📊 Estado del desarrollo

**Proyecto en desarrollo activo.**

Actualmente se encuentran implementados los sistemas principales de conducción, obstáculos, colisiones, daños, combustible, provisiones, progresión y reintentos.

El proyecto contempla una progresión de tres niveles y una etapa final de supervivencia frente al tornado.

Las próximas etapas de desarrollo incluyen completar el tercer nivel, la secuencia final y continuar mejorando los efectos visuales y la experiencia de juego.

## 📁 Estructura del proyecto

```text
Dangerous-Road/
│
├── index.html
├── README.md
├── AGENTS.md
│
├── Documentacion/
│   ├── IDEA_GENERAL.md
│   ├── MECANICAS.md
│   ├── DISENO_VISUAL.md
│   └── ESTRUCTURA_PROYECTO.md
│
├── Prompts/
│
└── src/
    ├── css/
    │   └── styles.css
    │
    ├── js/
    │   ├── main.js
    │   ├── Game.js
    │   ├── Car.js
    │   ├── Road.js
    │   └── Obstacles.js
    │
    └── assets/
        ├── images/
        └── sounds/
```

## ▶️ Cómo ejecutar el proyecto

No requiere instalar dependencias ni configurar un servidor backend.

1. Clonar el repositorio:

```bash
git clone https://github.com/DanielRodriguez01/Dangerous-Road.git
```

2. Abrir la carpeta del proyecto en Visual Studio Code.

3. Ejecutar `index.html` utilizando una extensión como Live Server.

4. Abrir el juego en el navegador.

## 👨‍💻 Autor

**Daniel Rodriguez**

Desarrollador en formación, interesado en el desarrollo de software y videojuegos.

- GitHub: [DanielRodriguez01](https://github.com/DanielRodriguez01)
- Proyecto: [Dangerous Road](https://github.com/DanielRodriguez01/Dangerous-Road)

---

*Dangerous Road — Sobrevivir al camino es solo el comienzo.*
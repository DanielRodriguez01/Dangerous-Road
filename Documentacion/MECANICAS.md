# DANGEROUS ROAD
## Documento de mecánicas del videojuego

### 1. Movimiento del automóvil

El jugador controlará un automóvil que permanecerá ubicado en la parte inferior de la pantalla.

El vehículo podrá desplazarse lateralmente hacia la izquierda y hacia la derecha.

No podrá abandonar los límites de la carretera.

El movimiento será libre dentro del espacio horizontal disponible, sin limitarse exclusivamente a cambiar de un carril a otro.

La carretera se desplazará continuamente para generar la sensación de avance.

### 2. Controles

El videojuego deberá permitir jugar tanto en dispositivos móviles como en computadoras.

**Dispositivos móviles:**
- Botón táctil izquierdo: desplazar el automóvil hacia la izquierda.
- Botón táctil derecho: desplazar el automóvil hacia la derecha.

**Computadoras:**
- Flecha izquierda: desplazar el automóvil hacia la izquierda.
- Flecha derecha: desplazar el automóvil hacia la derecha.
- Tecla A: desplazar el automóvil hacia la izquierda.
- Tecla D: desplazar el automóvil hacia la derecha.
- Tecla ESC: pausar el juego.

Los controles táctiles y los controles de teclado deberán funcionar de manera independiente según el dispositivo utilizado.

### 3. Carretera y desplazamiento

Durante los recorridos normales, la carretera tendrá tres carriles.

El automóvil permanecerá en la parte inferior de la pantalla mientras la carretera y los obstáculos se desplazan hacia el jugador.

La carretera deberá dar la sensación de movimiento continuo.

El vehículo siempre deberá mantenerse dentro de los límites de la calzada.

Los laterales mostrarán elementos de una ciudad afectada por el tornado, como edificios, árboles, postes eléctricos y carteles de tránsito.

### 4. Obstáculos

Los obstáculos aparecerán aleatoriamente durante el recorrido.

Podrán aparecer individualmente o en combinaciones que obliguen al jugador a realizar maniobras para evitarlos.

Se contemplan dos categorías:

**4.1. Obstáculos comunes**

- Ramas.
- Piedras.
- Escombros.
- Carteles de tránsito.
- Árboles caídos.
- Vehículos abandonados.
- Otros objetos provenientes de la destrucción de la ciudad.

Al colisionar con ellos, el automóvil perderá una cantidad determinada de puntos de vida.

**4.2. Obstáculos peligrosos**

- Cráteres.
- Pozos.
- Socavones.

Estos obstáculos tendrán consecuencias más graves y podrán provocar la pérdida total de los puntos de vida.

Su frecuencia de aparición será baja, especialmente durante los dos primeros niveles.

Los daños actuales de los obstáculos se conservan sin cambios. Los charcos peligrosos introducidos en el nivel 2 causarán un daño equivalente al del obstáculo con menor daño vigente: actualmente, 8 puntos, igual que una piedra.

Valores de daño vigentes por colisión:

- Piedra: 8 puntos.
- Rama: 10 puntos.
- Escombros: 12 puntos.
- Tronco: 15 puntos.
- Bache: 15 puntos.
- Vehículo abandonado: 25 puntos.
- Socavón: 100 puntos.
- Charco peligroso: 8 puntos, equivalente a una piedra.

### 5. Sistema de vida

El automóvil comenzará la partida con 100 puntos de vida.

Cada colisión reducirá la vida según la peligrosidad del obstáculo.

La vida restante se conservará al pasar de un nivel al siguiente.

Si los puntos de vida llegan a cero, la partida finalizará y se mostrará la pantalla de derrota.

### 6. Provisiones y recuperación de vida

Durante los recorridos podrán aparecer provisiones de manera aleatoria.

Su frecuencia de aparición será menor que la de los obstáculos.

Al recogerlas, el jugador recuperará puntos de vida y sumará puntos adicionales. Desaparecerán del escenario al ser recogidas. La vida recuperada nunca podrá superar los 100 puntos.

Se contemplan tres tipos de provisiones:

- **Botiquín pequeño:** recupera 15 puntos de vida.
- **Botiquín grande:** recupera 30 puntos de vida.
- **Caja de suministros:** recupera 40 puntos de vida.

La vida se conserva entre niveles y entre las dos etapas del nivel 3. La frecuencia exacta de aparición y los valores de puntuación adicional por provisión quedan pendientes de definición.

### 7. Sistema de puntuación

El videojuego contará con un sistema de puntuación.

Se aplicarán las siguientes reglas:

- Esquivar obstáculos: sumar puntos.
- Recoger provisiones: sumar puntos adicionales.
- Chocar contra obstáculos: no sumar puntos.
- Completar un nivel: recibir una bonificación.

Los valores numéricos de puntuación se definirán posteriormente.

### 8. Niveles y progresión de dificultad

El juego tendrá tres niveles de carretera y una etapa final de supervivencia contra el tornado. El progreso de cada etapa se representará mediante una barra basada en el tiempo transcurrido, que indicará cuánto falta para completarla.

La duración total de conducción será de 18 minutos:

- Nivel 1: 3 minutos.
- Nivel 2: 5 minutos.
- Nivel 3, primera etapa en carretera: 5 minutos.
- Nivel 3, segunda etapa contra el tornado: 5 minutos.

**Nivel 1 — Inicio de la catástrofe (3 minutos):**

- Carretera normal de tres carriles, velocidad moderada y dificultad inicial.
- Obstáculos comunes; pocos vehículos abandonados y troncos.
- Socavones de frecuencia muy baja.
- Escenario urbano parcialmente destruido.
- La etapa permitirá que el jugador se familiarice con los controles y las mecánicas.

**Nivel 2 — La tormenta empeora (5 minutos):**

- Aumentan la velocidad y la dificultad.
- Aparecen con mayor frecuencia vehículos abandonados, troncos y ramas; también aumenta la frecuencia de socavones.
- Los edificios están más deteriorados y hay árboles dañados, algunos caídos.
- Aparecen grandes charcos en los laterales. Los decorativos permanecen fuera de la carretera y no causan daño; algunos peligrosos invaden parcialmente la calzada y dañan al automóvil al tocarlo.

**Nivel 3 — Destrucción total, primera etapa en carretera (5 minutos):**

- Carretera de tres carriles con velocidad incrementada y dificultad elevada.
- Frecuencia muy elevada de socavones y mayor presencia de vehículos abandonados, troncos, ramas y escombros.
- Edificios derrumbados, árboles caídos y grandes charcos laterales.
- La dificultad debe permitir que el jugador conserve posibilidades reales de esquivar los obstáculos.

Al completar esta etapa comienza la segunda etapa del nivel 3, el enfrentamiento contra el tornado, cuya duración es de 5 minutos y cuyo funcionamiento se detalla en la sección 10.

### 9. Conservación de vida entre niveles

La vida restante del automóvil se conservará al completar un nivel y al pasar de la primera etapa del nivel 3 a la etapa del tornado.

Por ejemplo:

- Si el jugador termina el nivel 1 con 70 puntos de vida, comenzará el nivel 2 con 70.
- Si termina el nivel 2 con 45 puntos de vida, comenzará el nivel 3 con 45.

Esto permitirá que las provisiones tengan importancia durante toda la partida.

### 10. Enfrentamiento final contra el tornado

La segunda etapa del nivel 3 dura 5 minutos. Al comenzar, se realiza una transición desde la carretera hacia un escenario amplio, similar a una enorme playa de estacionamiento:

- Desaparece la carretera de tres carriles y la superficie de conducción ocupa prácticamente toda la pantalla.
- El automóvil puede desplazarse libremente dentro de los límites del escenario.
- El tornado aparece en la parte superior y se desplaza de izquierda a derecha y viceversa.
- El tornado arroja troncos y vehículos abandonados desde la zona superior. Los objetos no aparecen desde los laterales.
- La frecuencia de aparición de objetos es más intensa que en los niveles anteriores.
- El jugador debe sobrevivir durante los cinco minutos. La vida se conserva desde la etapa de carretera.

Durante los recorridos normales el tornado no aparece; queda reservado para esta instancia final.

Al terminar los cinco minutos:

1. El tornado comienza a desaparecer y las nubes oscuras se despejan gradualmente.
2. Sale el sol y el ambiente pasa progresivamente de tormentoso a tranquilo.
3. El automóvil se dirige hacia el refugio, llega y entrega las provisiones.
4. Aparece la pantalla de victoria.

### 11. Finalización de niveles

Al completar un nivel, se mostrará una pantalla con el mensaje «Nivel completado».

Esta pantalla deberá mostrar la cantidad de vida restante del automóvil.

También permitirá continuar al siguiente nivel.

Al completar el último nivel y superar el enfrentamiento contra el tornado, se mostrará la secuencia final y posteriormente la pantalla de victoria.

### 12. Derrota y reinicio

Si el automóvil pierde todos sus puntos de vida, la partida finalizará.

Se mostrará una pantalla de derrota con la posibilidad de volver a intentar el nivel.

El comportamiento de los demás botones de esta pantalla se definirá posteriormente.

### 13. Pausa

El videojuego deberá permitir pausar la partida mediante la tecla ESC en computadoras.

La implementación de un control táctil de pausa para dispositivos móviles deberá contemplarse durante el desarrollo de la interfaz.

### 14. Interfaz durante la conducción

Durante los recorridos se mostrarán los siguientes indicadores:

- Barra de vida del automóvil.
- Puntuación acumulada.
- Nivel actual.
- Distancia recorrida o progreso del nivel.

La interfaz deberá ser clara y permitir visualizar los elementos importantes sin dificultar la conducción.

### 15. Menú principal

El menú principal tendrá un diseño sencillo y contará con las siguientes opciones:

- Jugar.
- Instrucciones.
- Créditos.
- Salir.

No se incorporarán opciones adicionales sin una definición previa.

### 16. Aspectos pendientes de definición

Los siguientes parámetros deberán establecerse antes o durante las etapas correspondientes del desarrollo:

- Frecuencias numéricas de aparición de obstáculos por nivel y de provisiones.
- Valores de puntuación.
- Velocidad de desplazamiento de cada nivel.
- Parámetros de dificultad.
- Valores de puntuación adicionales por provisión.
- Detalles de comportamiento de los objetos arrojados por el tornado que no estén especificados en este documento.
- Opciones adicionales de la pantalla de derrota.
- Funcionamiento de la pausa en dispositivos móviles.

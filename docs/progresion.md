# Progresión y ritmo: por qué el chicle crecía demasiado rápido

## El problema

En la primera versión de **Chicle: Terror del Asfalto**, la masa de cada objeto era muy alta (6 / 11 / 17 / 28) y los umbrales de nivel muy bajos (28 / 70 / 140). En una partida real, el chicle pasaba de nivel 1 a nivel 3 en unos **5 segundos** y el nivel 4 llegaba poco después. Su radio crecía sin techo (`22 + 3.6·√(masa−6)`), así que a partir de nivel 3 el cuerpo ocupaba una cuarta parte del ancho del área y, con tentáculos, tapaba la banqueta. Los tenis y las espátulas seguían ocupando el mismo tamaño, pero el espacio libre para esquivarlos se reducía y los avisos de 1.5 s dejaban de ser suficientes.

## Qué hacen juegos parecidos

### Katamari Damacy

Los niveles de Katamari no son "come X objetos", sino **metas de diámetro**. La lista de etapas principales muestra saltos de escala grandes y tiempos amplios:

| Etapa | Tamaño inicial | Meta | Tiempo |
| --- | ---: | ---: | ---: |
| Make a Star 1 | 5 cm | 10 cm | 3 min |
| Make a Star 2 | 5 cm | 20 cm | 6 min |
| Make a Star 3 | 10 cm | 50 cm | 8 min |
| Make a Star 4 | 5 cm | 1 m | 10 min |
| Make a Star 5 | 10 cm | 1 m 50 cm | 12 min |

Lección: cada salto de tamaño importante es de **2× a 5× el diámetro** y requiere **minutos**, no segundos. Además, los objetos que puedes rodar dependen de tu tamaño, así que el mundo "se abre" por escalones.

Fuente: [List of Katamari Damacy Stages — Katamari Wiki](https://katamari.fandom.com/wiki/List_of_Katamari_Damacy_Stages)

### Hole.io

Hole.io comprime la progresión a una ronda de **2 minutos**, pero mantiene escalones claros de categorías: primero tragas conos de tráfico, tapas de alcantarilla, basura y rocas pequeñas; después farolas, autos, casas pequeñas; al final árboles, edificios y rascacielos. El agujero no puede comer nada más grande que él y el mapa siempre es mucho más grande que el agujero.

Lección: en una ronda corta sí puede haber varias categorías, pero **las últimas solo aparecen cerca del final**, y el personaje nunca crece hasta tapar el mapa.

Fuentes: [Hole.io Wiki — Hole](https://holeio.fandom.com/wiki/Hole), [Normal Mode](https://holeio.fandom.com/wiki/Normal_Mode)

### Tasty Planet

Tasty Planet usa una escala logarítmica: pasa de yoctómetros a zeptómetros, attómetros, femtómetros, picómetros, nanómetros, micrómetros, milímetros, centímetros, metros… Cada unidad equivale a **1000 unidades de la anterior**. Solo comes lo más pequeño que tú y cada nivel/world tiene un rango de tamaños y una meta.

Lección: la progresión se controla con **escalones de tamaño**, no con una fórmula continua que se dispara; cada categoría siguiente debe costar bastante más que la anterior.

Fuente: [Tasty Planet Wiki — Size](https://tastyplanet.fandom.com/wiki/Size)

### Agar.io

Agar.io empieza con una célula pequeña que gana masa al comer células más pequeñas y debe evitar a las mayores. La masa es la que abre la puerta a comerte a otros; no se pasa de diminuto a dueño del mapa en unos segundos. El riesgo de ser comido y la necesidad de acumular masa suficiente para dividirte hacen que el crecimiento sea una decisión, no una inercia.

Fuente: [Agar.io — Wikipedia](https://en.wikipedia.org/wiki/Agar.io)

## Decisiones de diseño

1. **Escalones crecientes**: cada nivel exige bastante más masa que el anterior (56 → 150 → 330). El nivel 4 es una meta de final de ronda para jugadores hábiles, no algo que ocurre a los 5 segundos.
2. **Masa por objeto más pequeña**: 3 / 6 / 10 / 16 en lugar de 6 / 11 / 17 / 28. Los puntos bajan en la misma proporción (30 / 60 / 100 / 160) para que la economía no se infle.
3. **Tamaño visual acotado**: el radio del chicle ya no crece con `√masa` sin límite. Usa anclas suaves: 28.5 → 32 → 36 → 40.5 → 45 px lógicos como máximo. Aunque sigas comiendo, el cuerpo nunca tapa la banqueta.
4. **Cámara un poco más lejana**: el lienzo lógico pasa de 450 a 500 unidades de ancho. El escenario ocupa la misma pantalla, pero el chicle, los tenis y los objetos se ven ~10 % más pequeños y hay más aire relativo entre ellos. La velocidad base sube de 205 a 225 px/s para compensar.
5. **Peligros más justos**: el primer tenis llega a los 5 s (antes 4.5), la primera espátula a los 10.5 s (antes 9.2) y el primer charco a los 13.5 s (antes 12.4). El aplastón baja de 28 % a 24 % de masa, la espátula de 12 % a 10 % y el charco derrite a 6.5/s en vez de 7.5/s.
6. **Más objetos en el campo**: el objetivo de objetos en pantalla sube de 19 a 20–27 para que el área más amplia no se sienta vacía y siempre haya comida elegible.

## Antes y después

| Parámetro | Antes | Ahora |
| --- | ---: | ---: |
| Ancho lógico | 450 | 500 |
| Umbrales de nivel (masa) | 28 / 70 / 140 | 56 / 150 / 330 |
| Masa por objeto (niveles 1–4) | 6 / 11–12 / 17–18 / 26–28 | 3 / 6 / 10 / 16 |
| Puntos por objeto (niveles 1–4) | 60 / 110–120 / 170–180 / 260–280 | 30 / 60 / 100 / 160 |
| Radio del chicle | 30.8 inicial → 64 en nivel 4 → 88 con 300 de masa | 28.5 → 32 → 36 → 40.5 → 45 máx. |
| Aplastón / espátula | −28 % / −12 % | −24 % / −10 % |
| Derretimiento | 7.5 /s | 6.5 /s |

## Medición con bot

El bot de QA juega con arrastre real y elige el objeto elegible más cercano cada ~60 ms, así que es un techo optimista: una persona tarda más. En una simulación sin peligros (los peligros se limpiaban cada 0.45 s, pero el director seguía generando objetos):

| Evento | Antes | Ahora |
| --- | ---: | ---: |
| Nivel 2 | ~2 s (estimado: umbral 28 y masa 6) | 6.4 s (63 de masa) |
| Nivel 3 | ~4.5–5 s (medido en QA anterior) | 13.9 s (150 de masa) |
| Nivel 4 | pocos segundos después (umbral 140; no medido) | 24.6 s (335 de masa) |
| Radio a los 28.6 s | > 60 (llegaba a 64–88) | 41.2 (masa 427) |

En las corridas de QA con peligros activos, el bot alcanzó el nivel 3 entre los 16.1 s (producción) y los 17.25 s (local). El HUD y las capturas de `public/screenshots/` se actualizaron con esta nueva curva.

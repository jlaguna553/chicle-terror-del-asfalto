# Chicle: Terror del Asfalto

Juego arcade **mobile-first** e instalable como **PWA**: controlas a un chicle rosa gigante y pegajoso que vive en una banqueta agrietada. Estira sus tentáculos con un dedo, absorbe objetos de su nivel o menores y sobrevive a tenis gigantes, espátulas de limpieza y charcos de agua caliente.

**Pruébalo en vivo:** https://chicle-terror-del-asfalto.vercel.app  
**Código en GitHub:** https://github.com/jlaguna553/chicle-terror-del-asfalto  
**Análisis de progresión:** [docs/progresion.md](docs/progresion.md) — comparativa con Katamari Damacy, Hole.io, Tasty Planet y Agar.io

![Menú principal](public/screenshots/menu-mobile.png)

## Stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS 4** (utilidades + sistema visual propio en `globals.css`)
- **HTML5 Canvas 2D nativo** (sin librerías de juego ni de render)
- **Web Audio API** procedural (no hay archivos de audio)
- **localStorage** para progreso persistente
- **PWA**: `manifest.json`, iconos, screenshots, service worker con caché offline
- Listo para **Vercel** (build estático, sin variables obligatorias)

## Inicio rápido

Requisitos: Node.js >= 20.9 (probado con Node 26) y npm.

```bash
npm install
npm run dev
# http://127.0.0.1:3007
```

Build de producción:

```bash
npm run build
npm start
# http://127.0.0.1:3007
```

El service worker solo se registra en producción (`next start` o Vercel). En desarrollo se desactiva para no interferir con el HMR. El audio requiere una primera interacción (el botón JUGAR desbloquea el `AudioContext`).

## Cómo se juega

- **Mover**: arrastra el joystick inferior izquierdo o toca/arrastra cualquier punto de la banqueta. El chicle se desliza hacia tu dedo y estira sus tentáculos.
- **Estirar / Dash**: botón amarillo inferior derecho. Sirve para recorrer la banqueta y para pegarte a la suela del tenis.
- **Teclado (escritorio)**: `WASD` o flechas para moverte, `Espacio` / `Shift` para Estirar, `P` o `Esc` para pausar.
- **Pausa**: botón de pausa del HUD o `P` / `Esc`. También se pausa sola si la app pasa a segundo plano.
- **Ronda**: 75 segundos o hasta que la masa llegue a 0.

### Niveles del chicle

| Nivel | Masa mínima | Nombre | Qué puedes absorber |
| --- | ---: | --- | --- |
| 1 | 12 | CHICLE | Pelusas, hormigas, colillas |
| 2 | 56 | PEGAJOSO | + monedas, corcholatas, llaves |
| 3 | 150 | MONSTRUO | + papas fritas, zapatos pequeños, teléfonos |
| 4 | 330 | TITÁN | + patinetas y palomas |

Los objetos que aún son demasiado grandes muestran un **candadito** y no se pueden absorber. Al absorber, el objeto queda pegado al cuerpo del chicle y gira con él (hasta 14 piezas visibles; el contador de absorciones sigue sumando). Los objetos raros (nivel 3 y 4) disparan `navigator.vibrate(15)` en Android.

### Progresión y ritmo

La masa por objeto es 3 / 6 / 10 / 16 y los puntos 30 / 60 / 100 / 160. El chicle crece de forma **acotada**: su radio visual pasa de 28.5 a 45 px lógicos como máximo, aunque siga absorbiendo masa, y el lienzo lógico mide 500 unidades (antes 450) para que la banqueta se sienta más amplia. Así el nivel 4 es una meta de final de ronda y no algo que ocurra a los 5 segundos. El análisis completo con referencias (Katamari, Hole.io, Tasty Planet, Agar.io) y mediciones del bot está en [docs/progresion.md](docs/progresion.md).

### Peligros

- **Tenis gigantes**: aparece un aro rojo con cuenta regresiva 1.5 s antes de la pisada.
  - Si eres nivel 1–2 y no haces nada: pierdes 24 % de masa, quedas con squash y 1.6 s de invulnerabilidad.
  - Si tocas **ESTIRAR** dentro del aro (o eres nivel 3+), te pegas a la suela: bono de puntos, salto elástico e invulnerabilidad breve. Si el dash nace dentro del aviso, el aro se vuelve dorado y el enganche es más permisivo.
- **Espátula de limpieza**: barre en línea recta (horizontal o vertical) tras una franja de aviso; si te alcanza pierdes 10 % de masa y te empuja.
- **Charco de agua caliente**: derrite masa de forma continua mientras permaneces dentro (`6.5 / s`, reducido por Resistencia al calor). No hace daño mientras se forma o se evapora.

### Física y sensaciones

- Tentáculos con **Verlet** (9 cadenas ancladas al cuerpo, restricciones por segmento, rigidez direccional): persiguen el dedo o la dirección del dash y salpican al absorber o recibir daño.
- Cuerpo con **squash & stretch** por resorte, deformación orgánica radial, rotación de objetos absorbidos, parpadeo, mirada al objeto más cercano y expresiones (feliz, dash, daño, calor, enganche).
- Partículas: gotas de goma, estrellas, confeti, anillos de impacto, polvo, vapor, burbujas, líneas de velocidad y textos flotantes.
- Combo de absorción: cada bocado seguido (ventana de 2.6 s) sube el multiplicador hasta ×1.8; se muestra como racha en el HUD.
- Sacudida de cámara, flash rojo de daño y viñeta de calor.

### Audio procedural

Todo se sintetiza en `src/lib/game/audio.ts`: `squish` con ruido filtrado + bloop, campanita `coin`, arpegio `levelUp`, alerta grave `sneakerAlarm`, `stomp`, `hurt`, `dash`, `spatula`, `splash`, jingle de fin de ronda y un loop de `sizzle` para el charco. El estado de silencio se guarda en `localStorage`.

## Progresión y tienda

Cada ronda genera **Pegajosidad**:

```
Pegajosidad = floor(puntos / 20) + (nivel - 1) × 15 + 10 (solo si sobrevives por tiempo)
```

Las mejoras son permanentes en el dispositivo y cuestan `50 × 1.65^nivel` (50, 83, 136, 225, 371):

| Mejora | Efecto por nivel | Máximo |
| --- | --- | ---: |
| Elasticidad | +6.5 px de alcance de absorción y +5 px de tentáculos | 5 |
| Velocidad | +24 px/s de velocidad máxima | 5 |
| Resistencia al calor | −14 % de velocidad de derretimiento | 5 |
| Multiplicador de valor | +20 % de puntos y Pegajosidad | 5 |

El guardado incluye versión, Pegajosidad, récord, mejor nivel, rondas, absorciones totales, mejoras y silencio. Está en la clave `chicle-terror-del-asfalto.save.v1` y se sanea al cargar (tolera datos corruptos o de versiones anteriores).

## Arquitectura

El motor no importa React en ningún punto. `GameCanvas.tsx` solo mide el canvas, traduce punteros/teclado a la API del motor y pinta el HUD con snapshots ~12.5 Hz.

```
src/
  app/
    layout.tsx          Metadatos, manifest, iconos, viewport PWA
    page.tsx            Monta <GameApp/>
    globals.css         Tailwind + sistema visual, animaciones, responsive
    favicon.ico
  components/
    GameApp.tsx         Estado de pantallas, guardado, tienda, instalación
    GameCanvas.tsx      Puente React <-> motor (RAF vive en el motor)
    Hud.tsx             Puntuación, nivel, timer, racha, pego, pausa/sonido
    Controls.tsx        Joystick táctil + botón Estirar con cooldown
    MenuScreen.tsx      Menú
    ShopScreen.tsx      Tienda de mejoras
    ResultScreen.tsx    Resultados y desglose de recompensa
    Modals.tsx          Pausa, Cómo jugar, ayuda de instalación
    PwaRegister.tsx     Registro del service worker y precarga de recursos
    art/
      Brand.tsx         Avatar, mascota y tenis en SVG
      Icons.tsx         Iconos y glifos de mejoras
  lib/game/
    engine.ts           Bucle fijo 60 Hz, director, reglas, colisiones, partículas
    entities.ts         Tipos de entidades, fábricas, Verlet de tentáculos
    renderer.ts         Render 2D: banqueta procedural, chicle, hazards, VFX
    render-objects.ts   Dibujo vectorial de 11 objetos, tenis y espátula
    audio.ts            Sintetizador Web Audio
    storage.ts          localStorage versionado, compras y recompensas
    config.ts           Constantes, niveles, pesos de spawn, mejoras
    types.ts            Contratos compartidos UI/motor
docs/
  progresion.md        Investigaci?n de ritmo y comparativa con juegos similares
public/
  manifest.json         Manifest PWA
  sw.js                 Service worker (app shell + runtime cache + offline)
  icons/                Iconos 192/512/maskable/apple/favicon
  screenshots/          Capturas para el prompt de instalación
scripts/
  gen-icons.mjs         Genera iconos desde SVG con Chrome headless
  qa.mjs                QA E2E con Playwright (74 checks)
```

### Fases de construcción

1. **Loop + controles + físicas elásticas**: motor con paso fijo, Verlet, squash & stretch, joystick, arrastre directo, teclado, pausa y auto-pausa.
2. **Objetos + absorción + peligros**: 11 objetos en 4 niveles, candados, objetos raros, tenis con aviso/engarche, espátula, charco, partículas y director de dificultad.
3. **Audio + HUD + tienda**: Web Audio, HUD, resultados, recompensas, tienda persistente, pausa y ayuda.
4. **Pulido + PWA**: iconos, manifest, service worker, offline, instalación, responsive de 320 px a escritorio, QA visual/funcional.

## PWA e instalación

- `public/manifest.json`: `name`, `short_name`, `display: standalone`, `orientation: portrait`, `theme_color`, `background_color`, iconos `any` y `maskable`, screenshots para el diálogo de instalación.
- Metadatos en `layout.tsx`: `manifest`, `themeColor`, `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style`, `apple-touch-icon`, Open Graph/Twitter, `viewport-fit=cover`, escalado bloqueado.
- `public/sw.js`: precachea shell + iconos; red primero para navegación con fallback offline; cache-first para estáticos; guarda los recursos ya cargados que le envía `PwaRegister` para que el juego funcione sin conexión desde la primera visita.
- Bloqueos de juego: `overscroll-behavior: none`, `touch-action: none` y `user-select: none` en `html`, `body`, `.play-root` y canvas; `overscroll-behavior: contain` en listas desplazables.
- Botón de instalación en el menú: usa `beforeinstallprompt` si el navegador lo ofrece; si no, abre una guía para iOS, Android y escritorio.
- Los headers de `next.config.ts` sirven `sw.js` sin caché y `manifest.json` con `application/manifest+json`.

> Nota: el service worker requiere HTTPS o `localhost`. En Vercel funciona automáticamente.

## Despliegue en Vercel

No hace falta configurar nada: Vercel detecta Next.js, ejecuta `npm run build` y sirve la app. Este proyecto ya está desplegado en producción en https://chicle-terror-del-asfalto.vercel.app (proyecto `chicle-terror-del-asfalto`, equipo `felix-app`) y conectado al repositorio de GitHub: cada push a `main` despliega automáticamente.

Opción CLI:

```bash
npm i -g vercel
vercel          # preview
vercel --prod   # producción
```

Opción Git: sube el repo y en Vercel elige **Add New → Project → Import**.

Variable opcional:

- `NEXT_PUBLIC_SITE_URL=https://tu-dominio.com` para que Open Graph use la URL absoluta correcta. Si no existe, en Vercel se usa `VERCEL_PROJECT_PRODUCTION_URL` y en local `http://localhost:3007`.

## Pruebas y QA

```bash
npm run typecheck
npm run build
npm start                      # terminal 1
npm run test:qa                # terminal 2
```

`scripts/qa.mjs` usa Chrome instalado + `playwright-core` y recorre el flujo real en:

- **390×844 móvil** (DPR 2, táctil): menú, PWA, Cómo jugar, instalación, tienda vacía, partida con bot de arrastre real, l?nea de tiempo de niveles (ritmo pausado), pausa, sonido, joystick, dash, tenis (aviso, aplastado, engarche con dash y automático en nivel 3), espátula, charco, fin de ronda, recompensa, compra, recarga y persistencia, offline con service worker.
- **1366×850 escritorio**: marco 9:16 centrado, partida, pistas de teclado.
- **375×667 móvil pequeño**: ajuste del menú, partida, resultados, tienda y scroll táctil del modal Cómo jugar.

Resultado de la última ejecución local: **74/74 checks OK**. La misma suite se corrió contra producción en https://chicle-terror-del-asfalto.vercel.app con **74/74 checks OK** (PWA, service worker, modo offline y progresión pausada incluidos). `qa/` está ignorado en git y no forma parte del repositorio.

### Modo QA (`?debug=1`)

Con `?debug=1` el motor queda expuesto en `window.__chicleEngine` y habilita métodos `debug*` para pruebas deterministas (spawn de peligros, avance rápido, masa/tiempo, desactivar director). En una partida normal (`/`) el motor **no** se expone y esos métodos no son accesibles desde la página. El botón de la UI y el motor comparten el mismo camino de entrada.

## Notas de diseño y límites

- Sin backend ni cuentas: el progreso es local al navegador/dispositivo. Borrar datos del sitio reinicia la partida.
- Sin archivos de imagen para el gameplay: banqueta, chicle, objetos y peligros se dibujan por código; los SVG de marca se usan en menú/resultados/iconos.
- Vibración solo en navegadores compatibles (Android); en iOS es un no-op seguro.
- El audio no arranca hasta el primer gesto del usuario, por política de los navegadores.
- En pantallas muy bajas (landscape de teléfono) aparece un aviso para girar el dispositivo; el juego está pensado para vertical 9:16.
- Dependencias de fuentes: Fredoka, Nunito y Titan One vía `@fontsource` (incluidas en el bundle, sin peticiones a Google Fonts).

## Capturas

| Menú | Gameplay | Resultados | Tienda |
| --- | --- | --- | --- |
| ![Menú](public/screenshots/menu-mobile.png) | ![Gameplay](public/screenshots/gameplay-mobile.png) | ![Resultados](public/screenshots/result-mobile.png) | ![Tienda](public/screenshots/shop-mobile.png) |

> Las dos primeras también alimentan las `screenshots` del manifest.

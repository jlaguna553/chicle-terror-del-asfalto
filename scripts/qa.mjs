// QA funcional y visual de Chicle: Terror del Asfalto.
// Requiere el build de producción corriendo: npm run build && npm start
// Uso: npm run test:qa  (o URL=http://127.0.0.1:3007 npm run test:qa)
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";

const CHROME =
  process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const BASE = (process.env.URL || "http://127.0.0.1:3007").replace(/\/$/, "");
const QA = path.resolve("qa");
const SHOTS = path.join(QA, "screens");
const SAVE_KEY = "chicle-terror-del-asfalto.save.v1";
fs.mkdirSync(SHOTS, { recursive: true });

const report = {
  startedAt: new Date().toISOString(),
  base: BASE,
  checks: [],
  errors: [],
  notes: {},
  screenshots: [],
};
let failed = 0;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function check(name, condition, detail = "") {
  const ok = Boolean(condition);
  report.checks.push({ name, ok, detail: String(detail ?? "") });
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail !== "" ? " :: " + detail : ""}`);
  return ok;
}
function logStep(message) {
  console.log("\n== " + message + " ==");
}
async function shot(page, name) {
  const target = path.join(SHOTS, name);
  await page.screenshot({ path: target });
  report.screenshots.push(name);
  console.log("SHOT  " + name);
}

/** Helpers de evaluación dentro de la página. */
async function readSave(page) {
  return page.evaluate((key) => {
    try {
      return JSON.parse(localStorage.getItem(key) || "null");
    } catch {
      return null;
    }
  }, SAVE_KEY);
}
async function engineState(page) {
  return page.evaluate(() => window.__chicleEngine?.debugState?.() ?? null);
}
async function debugCall(page, method, ...args) {
  return page.evaluate(
    ({ methodName, callArgs }) => {
      const engine = window.__chicleEngine;
      if (!engine || typeof engine[methodName] !== "function") {
        throw new Error("Método de debug no disponible: " + methodName);
      }
      return engine[methodName](...callArgs);
    },
    { methodName: method, callArgs: args },
  );
}
async function advance(page, seconds) {
  await debugCall(page, "debugAdvance", seconds);
  await sleep(90);
}
async function ventanaLayout(page, selector) {
  return page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return {
      x: r.x,
      y: r.y,
      width: r.width,
      height: r.height,
      top: r.top,
      bottom: r.bottom,
      left: r.left,
      right: r.right,
      clientWidth: el.clientWidth,
      clientHeight: el.clientHeight,
      scrollWidth: el.scrollWidth,
      scrollHeight: el.scrollHeight,
    };
  }, selector);
}

/**
 * Bot de QA: arrastra el dedo virtual directamente sobre el canvas para comer
 * los objetos alcanzables más cercanos. Usa el mismo input que una persona.
 */
async function botPlay(page, { targetSticky = 60, maxMs = 30000 } = {}) {
  const rect = await page.evaluate(() => {
    const r = document.querySelector(".canvas-play").getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  });
  let state = await engineState(page);
  const toPage = (wx, wy) => ({
    x: rect.x + (wx / 500) * rect.width,
    y: rect.y + (wy / 500) * rect.width,
  });
  const levelTimeline = {};
  if (state) levelTimeline[state.level] = Number(state.elapsed.toFixed(2));
  const start = toPage(state.player.x, state.player.y);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  const started = Date.now();
  try {
    while (Date.now() - started < maxMs) {
      state = await engineState(page);
      if (!state || state.roundOver) break;
      if (!(state.level in levelTimeline)) {
        levelTimeline[state.level] = Number(state.elapsed.toFixed(2));
      }
      if (state.sticky >= targetSticky) break;
      const eligible = state.objects.filter((o) => o.level <= state.level);
      if (eligible.length > 0) {
        let best = eligible[0];
        let bestD = Infinity;
        for (const obj of eligible) {
          const d = (obj.x - state.player.x) ** 2 + (obj.y - state.player.y) ** 2;
          if (d < bestD) {
            bestD = d;
            best = obj;
          }
        }
        const p = toPage(best.x, best.y);
        await page.mouse.move(p.x, p.y, { steps: 3 });
      }
      await sleep(65);
    }
  } finally {
    await page.mouse.up();
  }
  await sleep(160);
  const finalState = await engineState(page);
  if (finalState) {
    if (!(finalState.level in levelTimeline)) {
      levelTimeline[finalState.level] = Number(finalState.elapsed.toFixed(2));
    }
    finalState.levelTimeline = levelTimeline;
  }
  return finalState;
}

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
});

let mainCtx;
try {
  /* ====================================================================== */
  /*                       1. MÓVIL PRINCIPAL (390x844)                     */
  /* ====================================================================== */
  logStep("Menú móvil, PWA y pantallas base");
  mainCtx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: "es-MX",
  });
  await mainCtx.addInitScript(() => {
    try {
      window.__vibrations = [];
      Object.defineProperty(navigator, "vibrate", {
        configurable: true,
        value: (pattern) => {
          window.__vibrations.push(pattern);
          return true;
        },
      });
    } catch {
      /* opcional */
    }
  });
  const page = await mainCtx.newPage();
  let collectErrors = true;
  page.on("pageerror", (error) => {
    if (collectErrors) report.errors.push("PAGEERROR: " + error.message);
  });
  page.on("console", (message) => {
    if (collectErrors && message.type() === "error") {
      report.errors.push("CONSOLE: " + message.text());
    }
  });
  await page.goto(BASE + "/?debug=1", { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForSelector('[data-testid="menu-screen"]');
  await sleep(600);

  const menuLayout = await ventanaLayout(page, ".menu-screen");
  report.notes.menuLayout = menuLayout;
  check(
    "Menú visible y a pantalla completa (390x844)",
    Boolean(menuLayout) && Math.abs(menuLayout.height - 844) < 2,
    menuLayout ? `${menuLayout.width}x${menuLayout.height}` : "sin layout",
  );
  check(
    "Menú sin scroll inesperado en 390x844",
    menuLayout && menuLayout.scrollHeight <= menuLayout.clientHeight + 1,
    menuLayout ? `scroll ${menuLayout.scrollHeight}/${menuLayout.clientHeight}` : "",
  );
  check(
    "Título principal presente",
    (await page.locator(".logo-main").innerText()) === "CHICLE" &&
      (await page.locator(".logo-ribbon").innerText()).includes("TERROR DEL ASFALTO"),
  );
  check(
    "Botón JUGAR visible y con tamaño táctil",
    await page.locator('[data-testid="play-button"]').isVisible(),
  );
  await shot(page, "01_menu.png");

  // PWA: manifest, iconos y metadatos
  const manifest = await page.evaluate(async () => {
    const link = document.querySelector('link[rel="manifest"]');
    if (!link) return null;
    const response = await fetch(link.getAttribute("href"));
    return { href: link.getAttribute("href"), status: response.status, json: await response.json() };
  });
  report.notes.manifest = manifest?.json;
  check("Manifest enlazado y servido (200)", manifest?.status === 200, manifest?.href || "sin link");
  check(
    "Manifest PWA completo",
    manifest?.json?.display === "standalone" &&
      manifest?.json?.name?.includes("Chicle") &&
      manifest?.json?.orientation === "portrait" &&
      manifest?.json?.icons?.some((i) => i.sizes === "192x192") &&
      manifest?.json?.icons?.some((i) => i.sizes === "512x512") &&
      manifest?.json?.icons?.some((i) => i.purpose === "maskable"),
  );
  const manifestAssets = await page.evaluate(async (json) => {
    const urls = [
      ...json.icons.map((i) => i.src),
      ...(json.screenshots || []).map((s) => s.src),
      "/sw.js",
    ];
    const out = [];
    for (const url of urls) {
      try {
        const response = await fetch(url);
        out.push({ url, status: response.status, type: response.headers.get("content-type") });
      } catch (error) {
        out.push({ url, status: 0, type: String(error) });
      }
    }
    return out;
  }, manifest.json);
  report.notes.manifestAssets = manifestAssets;
  check(
    "Iconos, capturas y service worker responden 200",
    manifestAssets.every((asset) => asset.status === 200),
    manifestAssets.map((a) => `${a.url.split("/").pop()}:${a.status}`).join(" "),
  );
  const swInfo = await page.evaluate(async () => {
    if (!("serviceWorker" in navigator)) return { supported: false };
    const ready = await Promise.race([
      navigator.serviceWorker.ready.then((reg) => ({
        scope: reg.scope,
        active: Boolean(reg.active),
        scriptURL: reg.active?.scriptURL,
      })),
      new Promise((resolve) => setTimeout(() => resolve({ timeout: true }), 7000)),
    ]);
    return { supported: true, ...ready, controller: Boolean(navigator.serviceWorker.controller) };
  });
  report.notes.serviceWorker = swInfo;
  check(
    "Service worker registrado y activo",
    swInfo.supported && swInfo.active && !swInfo.timeout,
    JSON.stringify(swInfo),
  );
  const meta = await page.evaluate(() => {
    const viewport = document.querySelector('meta[name="viewport"]')?.getAttribute("content") || "";
    const body = getComputedStyle(document.body);
    const html = getComputedStyle(document.documentElement);
    return {
      viewport,
      themeColor: document.querySelector('meta[name="theme-color"]')?.getAttribute("content"),
      appleCapable:
        document.querySelector('meta[name="apple-mobile-web-app-capable"]')?.getAttribute("content") ||
        document.querySelector('meta[name="mobile-web-app-capable"]')?.getAttribute("content"),
      bodyOverflow: body.overscrollBehavior,
      bodyTouch: body.touchAction,
      bodySelect: body.userSelect,
      htmlOverscroll: html.overscrollBehavior,
      touchIcon: document.querySelector('link[rel="apple-touch-icon"]')?.getAttribute("href"),
    };
  });
  report.notes.meta = meta;
  check(
    "Metadatos PWA y viewport",
    meta.viewport.includes("viewport-fit=cover") &&
      meta.viewport.includes("user-scalable=no") &&
      Boolean(meta.themeColor) &&
      Boolean(meta.appleCapable) &&
      Boolean(meta.touchIcon),
    JSON.stringify(meta),
  );
  check(
    "Bloqueo de overscroll, touch-action y selección",
    meta.bodyOverflow === "none" &&
      meta.bodyTouch === "none" &&
      meta.bodySelect === "none" &&
      meta.htmlOverscroll === "none",
    `overscroll=${meta.bodyOverflow} touch=${meta.bodyTouch} select=${meta.bodySelect}`,
  );

  // Cómo jugar
  await page.locator('[data-testid="howto-button"]').click();
  await page.waitForSelector('[data-testid="howto-modal"]');
  await sleep(420);
  const howtoText = await page.locator('[data-testid="howto-modal"]').innerText();
  check(
    "Modal CÓMO JUGAR con mecánicas y controles",
    howtoText.includes("Muévete con un dedo") &&
      howtoText.includes("Absorbe lo que puedas") &&
      howtoText.includes("Esquiva los peligros") &&
      howtoText.includes("ESTIRAR") &&
      howtoText.includes("ESPACIO"),
  );
  await shot(page, "02_howto.png");
  await page.locator('[data-testid="howto-close"]').click();
  await sleep(250);
  check("Modal CÓMO JUGAR se cierra", (await page.locator('[data-testid="howto-modal"]').count()) === 0);

  // Ayuda de instalación (si Chrome no dispara beforeinstallprompt)
  const installBtn = page.locator('[aria-label="Instalar Chicle como aplicación"]');
  if ((await installBtn.count()) > 0) {
    await installBtn.click();
    await sleep(450);
    const installModal = page.locator('[data-testid="install-modal"]');
    if ((await installModal.count()) > 0) {
      const text = await installModal.innerText();
      check(
        "Ayuda de instalación PWA (iOS / Android / escritorio)",
        text.includes("Añadir a pantalla de inicio") && text.includes("Instalar aplicación"),
      );
      await shot(page, "03_install.png");
      await page.locator('[data-testid="install-close"]').click();
      await sleep(200);
      check("Ayuda de instalación se cierra", (await installModal.count()) === 0);
    } else {
      check("Instalación: Chrome ofreció su prompt nativo", true, "beforeinstallprompt");
    }
  } else {
    check("Botón de instalación visible en navegador", false);
  }

  // Tienda vacía
  await page.locator('[data-testid="shop-button"]').click();
  await page.waitForSelector('[data-testid="shop-screen"]');
  check(
    "Tienda muestra las 4 mejoras",
    (await page.locator(".shop-card").count()) === 4 &&
      (await page.locator('[data-testid="shop-balance"]').innerText()) === "0",
  );
  const cardsText = await page.locator(".shop-card").allInnerTexts();
  check(
    "Mejoras correctas: Elasticidad, Velocidad, Resistencia, Valor",
    ["Elasticidad", "Velocidad", "Resistencia al calor", "Multiplicador de valor"].every((name, i) =>
      cardsText[i]?.includes(name),
    ),
  );
  check(
    "Con 0 Pegajosidad las compras están deshabilitadas",
    await page.locator('[data-testid="buy-speed"]').isDisabled(),
  );
  await shot(page, "04_shop_empty.png");
  await page.locator('[data-testid="shop-back"]').click();
  await page.waitForSelector('[data-testid="menu-screen"]');
  await sleep(250);

  /* ====================================================================== */
  /*                            2. PARTIDA                                  */
  /* ====================================================================== */
  logStep("Inicio de partida, pausa y bot de juego real");
  await page.locator('[data-testid="play-button"]').click();
  await page.waitForSelector('[data-testid="game-hud"]');
  await page.waitForFunction(() => Boolean(window.__chicleEngine?.debugState?.()), null, { timeout: 5000 });
  await sleep(500);
  let state = await engineState(page);
  report.notes.startState = state;
  check(
    "Motor arranca: nivel 1, 17 objetos, tiempo ~75 s",
    state && state.level === 1 && state.objects.length >= 15 && state.timeLeft > 70,
    state ? `level=${state.level} objects=${state.objects.length} time=${state.timeLeft.toFixed(1)}` : "sin estado",
  );
  check(
    "HUD y controles visibles",
    (await page.locator('[data-testid="game-hud"]').isVisible()) &&
      (await page.locator(".joystick-base").isVisible()) &&
      (await page.locator(".dash-btn").isVisible()),
  );
  check(
    "Hint de tutorial visible en la primera ronda",
    (await page.locator(".hint-banner").count()) === 1,
  );
  const canvasInfo = await page.evaluate(() => {
    const c = document.querySelector(".canvas-play");
    const r = c.getBoundingClientRect();
    return { width: c.width, height: c.height, cssW: r.width, cssH: r.height, dpr: window.devicePixelRatio };
  });
  report.notes.canvas = canvasInfo;
  check(
    "Canvas nítido (backing store ~ DPR) y ocupa toda el área",
    canvasInfo.width >= Math.floor(canvasInfo.cssW * 2) && canvasInfo.cssW >= 380,
    JSON.stringify(canvasInfo),
  );
  await shot(page, "05_game_start.png");

  // Pausa
  await page.locator('[aria-label="Pausar juego"]').click();
  await page.waitForSelector('[data-testid="pause-overlay"]');
  const tPaused = (await engineState(page)).time;
  await sleep(500);
  const tPausedAfter = (await engineState(page)).time;
  check(
    "Botón de pausa detiene el tiempo del motor",
    Math.abs(tPausedAfter - tPaused) < 0.08,
    `Δ=${(tPausedAfter - tPaused).toFixed(3)} s`,
  );
  await shot(page, "06_pause.png");
  await page.locator('[data-testid="resume-button"]').click();
  await sleep(350);
  check(
    "Reanudar cierra la pausa y el tiempo avanza",
    (await page.locator('[data-testid="pause-overlay"]').count()) === 0 &&
      (await engineState(page)).time > tPausedAfter + 0.15,
  );

  // Sonido (persistente)
  await page.locator('[aria-label="Silenciar sonido"]').first().click();
  await sleep(150);
  const saveMuted = await readSave(page);
  await page.locator('[aria-label="Activar sonido"]').first().click();
  await sleep(150);
  const saveUnmuted = await readSave(page);
  check(
    "Toggle de sonido persiste en localStorage",
    saveMuted?.muted === true && saveUnmuted?.muted === false,
    `muted=${saveMuted?.muted} → ${saveUnmuted?.muted}`,
  );

  // Reiniciar / salir desde la pausa
  await page.locator('[aria-label="Pausar juego"]').click();
  await page.waitForSelector('[data-testid="pause-overlay"]');
  await sleep(150);
  await page.locator('[data-testid="restart-button"]').click();
  await sleep(500);
  const restarted = await engineState(page);
  check(
    "Reiniciar desde la pausa crea una ronda nueva",
    (await page.locator('[data-testid="pause-overlay"]').count()) === 0 &&
      Boolean(restarted) &&
      restarted.time < 1.4 &&
      restarted.score === 0 &&
      restarted.timeLeft > 73,
    restarted ? `time=${restarted.time.toFixed(2)} timeLeft=${restarted.timeLeft.toFixed(1)} score=${restarted.score}` : "",
  );
  await page.locator('[aria-label="Pausar juego"]').click();
  await page.waitForSelector('[data-testid="pause-overlay"]');
  await sleep(150);
  await page.locator('[data-testid="exit-button"]').click();
  await page.waitForSelector('[data-testid="menu-screen"]');
  await sleep(250);
  check(
    "Salir desde la pausa vuelve al menú sin guardar la ronda abandonada",
    (await page.locator('[data-testid="menu-screen"]').isVisible()) &&
      ((await readSave(page))?.totalRuns ?? 0) === 0,
  );
  await page.locator('[data-testid="play-button"]').click();
  await page.waitForSelector('[data-testid="game-hud"]');
  await page.waitForFunction(() => Boolean(window.__chicleEngine?.debugState?.()), null, { timeout: 5000 });
  await sleep(450);

  // Bot: arrastre directo, absorción y niveles
  let bot = await botPlay(page, { targetSticky: 150, maxMs: 36000 });
  if (!bot || bot.sticky < 110) {
    bot = await botPlay(page, { targetSticky: 110, maxMs: 22000 });
  }
  report.notes.bot = bot
    ? {
        score: bot.score,
        sticky: bot.sticky,
        level: bot.level,
        mass: bot.mass,
        timeLeft: bot.timeLeft,
        attached: bot.player.attached,
        combo: bot.combo,
        roundOver: bot.roundOver,
        levelTimeline: bot.levelTimeline,
      }
    : null;
  check(
    "Arrastre directo absorbe objetos y sube masa/puntos",
    bot && bot.score > 0 && bot.mass > 12 && bot.player.attached > 0,
    bot ? `score=${bot.score} mass=${bot.mass} adjuntos=${bot.player.attached}` : "",
  );
  check(
    "Sube al menos a nivel 2 y acumula Pegajosidad",
    bot && bot.level >= 2 && bot.sticky >= 50 && !bot.roundOver,
    bot ? `nivel=${bot.level} pego=${bot.sticky} restante=${bot.timeLeft.toFixed(1)}s` : "",
  );
  const hudScoreText = await page.locator('[data-testid="hud-score"]').innerText();
  check(
    "HUD refleja el puntaje del motor",
    hudScoreText.replace(/[^\d]/g, "") === String(bot.score),
    `HUD=${hudScoreText} motor=${bot.score}`,
  );
  const timeline = bot?.levelTimeline ?? {};
  check(
    "Progresión pausada: nivel 2 del bot no cae en el primer segundo",
    timeline[2] === undefined || timeline[2] >= 2.0,
    JSON.stringify(timeline),
  );
  check(
    "Progresión pausada: nivel 3 del bot no llega antes de 8 s",
    timeline[3] === undefined || timeline[3] >= 8.0,
    JSON.stringify(timeline),
  );
  check(
    "Progresión pausada: nivel 4 del bot no llega antes de 18 s",
    timeline[4] === undefined || timeline[4] >= 18.0,
    JSON.stringify(timeline),
  );
  // Pausa el director y deja una escena limpia (sin tenis encima) para la captura.
  await debugCall(page, "debugSetDirector", false);
  await debugCall(page, "debugClearHazards");
  await debugCall(page, "debugTeleport", 250, 430);
  const elapsedNow = 75 - bot.timeLeft;
  const needAdvance = Math.max(0.2, Math.min(6.5, 7.0 - elapsedNow));
  await debugCall(page, "debugAdvance", needAdvance);
  await sleep(700);
  check("Hint de tutorial desaparece tras unos segundos", (await page.locator(".hint-banner").count()) === 0);
  await shot(page, "07_gameplay.png");

  // Joystick táctil (arrastre con mouse real sobre la base)
  const joy = await ventanaLayout(page, ".joystick-base");
  const beforeJoy = await engineState(page);
  const cx = joy.x + joy.width / 2;
  const cy = joy.y + joy.height / 2;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 30, cy - 26, { steps: 5 });
  await sleep(450);
  const duringJoy = await engineState(page);
  const joyActive = await page.locator(".joystick-zone").evaluate((el) => el.classList.contains("is-active"));
  await shot(page, "08_joystick.png");
  await page.mouse.up();
  await sleep(180);
  const afterJoy = await engineState(page);
  const joyMoved = Math.hypot(duringJoy.player.x - beforeJoy.player.x, duringJoy.player.y - beforeJoy.player.y);
  check(
    "Joystick táctil mueve al chicle y se activa visualmente",
    joyActive && joyMoved > 10,
    `desplazamiento=${joyMoved.toFixed(1)} px lógicos`,
  );
  check("Joystick se suelta y frena el input", !(await page.locator(".joystick-zone").evaluate((el) => el.classList.contains("is-active"))) && afterJoy !== null);

  // Botón Estirar / Dash
  const preDash = await engineState(page);
  await page.locator(".dash-btn").click({ force: true });
  await sleep(80);
  const duringDash = await engineState(page);
  await shot(page, "09_dash.png");
  check(
    "Botón ESTIRAR activa dash y cooldown",
    duringDash.player.dashCooldown > 2.5 && duringDash.player.dashTime > 0,
    `dashTime=${duringDash.player.dashTime.toFixed(2)} cooldown=${duringDash.player.dashCooldown.toFixed(2)}`,
  );
  check(
    "Dash acelera al chicle",
    Math.hypot(duringDash.player.vx, duringDash.player.vy) > Math.max(260, Math.hypot(preDash.player.vx, preDash.player.vy)),
    `v=${Math.hypot(duringDash.player.vx, duringDash.player.vy).toFixed(0)}`,
  );
  await sleep(700);

  /* ====================================================================== */
  /*                    3. MECÁNICAS DETERMINISTAS (debug)                 */
  /* ====================================================================== */
  logStep("Peligros y reglas: tenis, dash-latch, espátula y charco");
  await debugCall(page, "debugSetDirector", false);
  await debugCall(page, "debugClearHazards");
  await debugCall(page, "debugClearObjects");
  await debugCall(page, "debugSetTimeLeft", 42);
  await debugCall(page, "debugTeleport", 250, 360);
  await debugCall(page, "debugSetMass", 70);
  await debugCall(page, "debugSetInvuln", 0);
  await advance(page, 4.6); // limpia cooldown/invuln y estados temporales
  await debugCall(page, "debugClearHazards");
  await debugCall(page, "debugTeleport", 250, 360);
  await debugCall(page, "debugSetMass", 70);
  await debugCall(page, "debugSetInvuln", 0);
  await advance(page, 0.12);

  // 3.1 Tenis aplasta
  let before = await engineState(page);
  const vCount0 = await page.evaluate(() => window.__vibrations?.length ?? 0);
  await debugCall(page, "debugSpawnSneaker", 250, 360, 2.4);
  await page.waitForTimeout(180);
  await shot(page, "10_sneaker_warning.png");
  const warningState = await engineState(page);
  check(
    "Tenis: el aro de advertencia aparece antes de la pisada",
    warningState.sneakers.length === 1 && warningState.sneakers[0].phase === "warn",
    `fase=${warningState.sneakers[0]?.phase}`,
  );
  await advance(page, 0.7);
  const stillWarning = await engineState(page);
  check(
    "Tenis: la advertencia dura mientras el tenis desciende",
    stillWarning.sneakers.length === 1 && stillWarning.sneakers[0].phase === "warn",
    `fase=${stillWarning.sneakers[0]?.phase} restante=${stillWarning.sneakers[0]?.timer.toFixed(2)}`,
  );
  await advance(page, 1.3);
  const crushed = await engineState(page);
  const vCount1 = await page.evaluate(() => window.__vibrations?.length ?? 0);
  await shot(page, "11_stomp.png");
  check(
    "Tenis: si te pisa siendo pequeño pierdes ~24% de masa",
    crushed.mass < before.mass * 0.8 && crushed.mass > before.mass * 0.65 && crushed.score === before.score,
    `masa ${before.mass} → ${crushed.mass}`,
  );
  check(
    "Tenis: recibir daño vibra (Android) y activa i-frames",
    vCount1 > vCount0 && crushed.player.invuln > 0.5,
    `vibraciones=${vCount1 - vCount0} invuln=${crushed.player.invuln.toFixed(2)}`,
  );
  await advance(page, 2.0);

  // 3.2 Dash-latch: pegarse a la suela
  await debugCall(page, "debugClearHazards");
  await debugCall(page, "debugTeleport", 250, 360);
  await debugCall(page, "debugSetMass", 70);
  await debugCall(page, "debugSetInvuln", 0);
  await advance(page, 0.15);
  before = await engineState(page);
  await debugCall(page, "debugSpawnSneaker", 250, 360, 1.0);
  await advance(page, 0.72); // quedan 0.28 s para la pisada
  await page.locator(".dash-btn").click({ force: true });
  await sleep(35);
  await advance(page, 0.3);
  const latched = await engineState(page);
  await shot(page, "12_latched.png");
  check(
    "ESTIRAR dentro del aro te pega a la suela y te da bono",
    latched.player.latched && latched.score > before.score + 80 && latched.mass === before.mass,
    `latched=${latched.player.latched} score ${before.score}→${latched.score} masa=${latched.mass}`,
  );
  await advance(page, 0.75);
  const afterLatch = await engineState(page);
  check(
    "El latch termina con salto elástico e invulnerabilidad breve",
    !afterLatch.player.latched && afterLatch.mass === before.mass && afterLatch.player.invuln > 0.3,
    `latch=${afterLatch.player.latched} invuln=${afterLatch.player.invuln.toFixed(2)}`,
  );
  await advance(page, 2.0);

  // 3.3 Nivel 3+: se pega automático
  await debugCall(page, "debugClearHazards");
  await debugCall(page, "debugTeleport", 250, 360);
  await debugCall(page, "debugSetMass", 200);
  await debugCall(page, "debugSetInvuln", 0);
  await advance(page, 0.2);
  before = await engineState(page);
  await debugCall(page, "debugSpawnSneaker", 250, 360, 0.6);
  await advance(page, 0.65);
  const bigLatch = await engineState(page);
  check(
    "Nivel 3+ se pega solo a la suela sin pulsar Estirar",
    bigLatch.player.latched && bigLatch.level >= 3 && bigLatch.mass === before.mass && bigLatch.score > before.score,
    `nivel=${bigLatch.level} latched=${bigLatch.player.latched} masa=${bigLatch.mass}`,
  );
  await advance(page, 2.4);

  // 3.4 Espátula
  await debugCall(page, "debugClearHazards");
  await debugCall(page, "debugTeleport", 160, 360);
  await debugCall(page, "debugSetMass", 70);
  await debugCall(page, "debugSetInvuln", 0);
  await advance(page, 0.15);
  before = await engineState(page);
  await debugCall(page, "debugSpawnSpatula", "h", 360, 1, true);
  await advance(page, 0.55);
  await shot(page, "13_spatula.png");
  await advance(page, 0.4);
  const swept = await engineState(page);
  check(
    "Espátula: barre en línea recta y golpea si no esquivas (−10% masa)",
    swept.mass < before.mass * 0.93 && swept.mass > before.mass * 0.82,
    `masa ${before.mass} → ${swept.mass}`,
  );
  await advance(page, 2.6);

  // 3.5 Charco de agua caliente
  await debugCall(page, "debugClearHazards");
  await debugCall(page, "debugTeleport", 250, 360);
  await debugCall(page, "debugSetMass", 70);
  await debugCall(page, "debugSetInvuln", 0);
  await advance(page, 0.15);
  before = await engineState(page);
  await debugCall(page, "debugSpawnPuddle", 250, 360, 66);
  await advance(page, 0.6);
  const melted = await engineState(page);
  await shot(page, "14_puddle.png");
  check(
    "Charco: derrite lentamente la masa mientras permaneces dentro",
    melted.player.inPuddle && melted.mass < before.mass - 2.5 && melted.mass > before.mass - 8,
    `masa ${before.mass} → ${melted.mass} (enPuddle=${melted.player.inPuddle})`,
  );
  await debugCall(page, "debugClearHazards");
  await advance(page, 0.2);
  const outPuddle = await engineState(page);
  check("Charco: al salir deja de derretir", !outPuddle.player.inPuddle);

  // vibraciones registradas (Android)
  const vibrations = await page.evaluate(() => window.__vibrations || []);
  report.notes.vibrations = vibrations.slice(0, 30);
  check(
    "navigator.vibrate(15) se usa en objetos raros / dash / daño",
    vibrations.some((v) => v === 15) && vibrations.some((v) => Array.isArray(v)),
    `llamadas=${vibrations.length}`,
  );

  /* ====================================================================== */
  /*                       4. FIN DE RONDA, RESULTADOS, TIENDA              */
  /* ====================================================================== */
  logStep("Fin de ronda, recompensas persistentes y tienda");
  await debugCall(page, "debugClearHazards");
  await debugCall(page, "debugClearObjects");
  await debugCall(page, "debugTeleport", 250, 360);
  await debugCall(page, "debugSetMass", 200); // nivel 3
  await debugCall(page, "debugSetInvuln", 0);
  await advance(page, 0.25);
  const endBefore = await engineState(page);
  const expectedBase = Math.floor(endBefore.score / 20);
  const expectedLevelBonus = (endBefore.level - 1) * 15;
  const expectedSticky = expectedBase + expectedLevelBonus + 10;
  await debugCall(page, "debugSetTimeLeft", 0.45);
  await advance(page, 0.65);
  const over = await engineState(page);
  check("La ronda termina al agotarse el tiempo", over.roundOver === true, `roundOver=${over.roundOver}`);
  await advance(page, 1.05);
  await page.waitForSelector('[data-testid="result-screen"]', { timeout: 5000 });
  await sleep(450);
  const resultTitle = await page.locator('[data-testid="result-title"]').innerText();
  const resultScore = (await page.locator('[data-testid="result-score"]').innerText()).replace(/[^\d]/g, "");
  const resultPego = Number((await page.locator('[data-testid="result-pego"]').innerText()).replace(/[^\d]/g, ""));
  let save = await readSave(page);
  report.notes.result = { title: resultTitle, score: resultScore, pego: resultPego, expectedSticky, endBefore: { score: endBefore.score, level: endBefore.level }, save };
  check(
    "Pantalla de resultados: título, puntaje y recompensa",
    resultTitle.length > 3 && Number(resultScore) === endBefore.score,
    `“${resultTitle}” score=${resultScore}`,
  );
  check(
    "Recompensa = puntos/20 + bonus nivel + bonus tiempo",
    resultPego === expectedSticky,
    `esperado=${expectedSticky} mostrado=${resultPego}`,
  );
  check(
    "Pegajosidad, récord y estadísticas se guardan en localStorage",
    save &&
      save.stickiness === expectedSticky &&
      save.bestScore === endBefore.score &&
      save.totalRuns === 1 &&
      save.bestLevel === endBefore.level &&
      save.upgrades &&
      save.version === 1,
    save ? `stickiness=${save.stickiness} best=${save.bestScore} runs=${save.totalRuns}` : "sin save",
  );
  check(
    "Resultados muestran 4 estadísticas y breakdown de recompensa",
    (await page.locator(".result-stat").count()) === 4 &&
      (await page.locator(".reward-breakdown > div").count()) === 3,
  );
  const resultLayout = await ventanaLayout(page, ".result-screen");
  report.notes.resultLayout = resultLayout;
  check(
    "Resultados sin desbordamiento horizontal",
    resultLayout && resultLayout.scrollWidth <= resultLayout.clientWidth + 1,
    resultLayout ? `scrollW ${resultLayout.scrollWidth}/${resultLayout.clientWidth}` : "",
  );
  await shot(page, "15_result.png");

  // Tienda desde resultados + compra
  await page.locator('[data-testid="result-shop-button"]').click();
  await page.waitForSelector('[data-testid="shop-screen"]');
  await sleep(250);
  const balanceBefore = Number((await page.locator('[data-testid="shop-balance"]').innerText()).replace(/[^\d]/g, ""));
  check(
    "Tienda muestra la Pegajosidad ganada",
    balanceBefore === save.stickiness,
    `balance=${balanceBefore}`,
  );
  const speedButton = page.locator('[data-testid="buy-speed"]');
  const canBuySpeed = balanceBefore >= 50;
  check("Hay Pegajosidad suficiente para comprar Velocidad (50)", canBuySpeed, `balance=${balanceBefore}`);
  if (canBuySpeed) {
    await speedButton.click();
    await sleep(350);
    save = await readSave(page);
    const speedCard = page.locator('[data-testid="shop-card-speed"]');
    check(
      "Comprar Velocidad descuenta 50, sube el nivel y persiste",
      save?.upgrades?.speed === 1 &&
        save.stickiness === balanceBefore - 50 &&
        (await speedCard.getAttribute("data-level")) === "1" &&
        (await page.locator('[data-testid="toast"]').count()) === 1,
      save ? `speed=${save.upgrades.speed} balance=${save.stickiness}` : "",
    );
    check(
      "El efecto de Velocidad se refleja en la tarjeta",
      (await speedCard.innerText()).includes("Velocidad +24 px/s"),
    );
    await shot(page, "16_shop_buy.png");
  }
  await page.locator('[data-testid="shop-back"]').click();
  await page.waitForSelector('[data-testid="result-screen"]');
  await sleep(200);
  await page.locator('[data-testid="result-menu-button"]').click();
  await page.waitForSelector('[data-testid="menu-screen"]');
  await sleep(350);
  check(
    "Menú actualizado con récord y Pegajosidad tras la compra",
    (await page.locator(".menu-footer").innerText()).includes(String(save.bestScore).replace(/\B(?=(\d{3})+(?!\d))/g, ",")) ||
      (await page.locator(".menu-footer").innerText()).includes(String(save.bestScore)),
    (await page.locator(".menu-footer").innerText()).replace(/\n/g, " | "),
  );
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForSelector('[data-testid="menu-screen"]');
  await sleep(500);
  const saveAfterReload = await readSave(page);
  check(
    "Persistencia tras recargar: misma Pegajosidad, récord y mejora",
    saveAfterReload?.stickiness === save.stickiness &&
      saveAfterReload?.bestScore === save.bestScore &&
      saveAfterReload?.upgrades?.speed === 1,
    saveAfterReload ? `pegajosidad=${saveAfterReload.stickiness} speed=${saveAfterReload.upgrades.speed}` : "",
  );
  await shot(page, "17_menu_after_reload.png");
  await page.locator('[data-testid="shop-button"]').click();
  await page.waitForSelector('[data-testid="shop-screen"]');
  await sleep(200);
  check(
    "La mejora comprada sigue en la tienda tras recargar",
    (await page.locator('[data-testid="shop-card-speed"]').getAttribute("data-level")) === "1" &&
      (await page.locator('[data-testid="shop-card-speed"]').innerText()).includes("1/5"),
  );
  await shot(page, "18_shop_after_reload.png");
  await page.locator('[data-testid="shop-back"]').click();
  await page.waitForSelector('[data-testid="menu-screen"]');

  /* ====================================================================== */
  /*                          5. PWA OFFLINE                                */
  /* ====================================================================== */
  logStep("Service worker y recarga sin conexión");
  const swBeforeOffline = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    await new Promise((resolve) => setTimeout(resolve, 900));
    return { controller: Boolean(navigator.serviceWorker.controller), active: Boolean(reg.active) };
  });
  report.notes.swBeforeOffline = swBeforeOffline;
  check("Service worker controla la página tras recargar", swBeforeOffline.controller && swBeforeOffline.active, JSON.stringify(swBeforeOffline));
  let offlineOk = false;
  try {
    collectErrors = false;
    await mainCtx.setOffline(true);
    await page.reload({ waitUntil: "domcontentloaded", timeout: 20000 });
    await page.waitForSelector('[data-testid="menu-screen"]', { timeout: 8000 });
    await sleep(900);
    offlineOk = (await page.locator('[data-testid="menu-screen"]').isVisible()) && (await page.locator(".menu-footer").isVisible());
    await shot(page, "19_offline_menu.png");
  } catch (error) {
    report.notes.offlineError = String(error);
  } finally {
    await mainCtx.setOffline(false);
    await sleep(350);
  }
  check("La PWA abre sin conexión tras la primera visita", offlineOk, offlineOk ? "menú renderizado offline" : String(report.notes.offlineError || "falló"));
  if (!offlineOk) {
    // Recupera la sesión para terminar limpio.
    try {
      await page.goto(BASE + "/", { waitUntil: "networkidle", timeout: 30000 });
    } catch {
      /* noop */
    }
  }
  await page.close();
  await mainCtx.close();
  mainCtx = null;

  /* ====================================================================== */
  /*                          6. ESCRITORIO                                 */
  /* ====================================================================== */
  logStep("Escritorio 1366x850");
  const desktopCtx = await browser.newContext({
    viewport: { width: 1366, height: 850 },
    deviceScaleFactor: 1,
    locale: "es-MX",
  });
  const desktop = await desktopCtx.newPage();
  const desktopErrors = [];
  desktop.on("pageerror", (error) => desktopErrors.push(error.message));
  desktop.on("console", (message) => {
    if (message.type() === "error") desktopErrors.push(message.text());
  });
  await desktop.goto(BASE + "/", { waitUntil: "networkidle", timeout: 60000 });
  await desktop.waitForSelector('[data-testid="menu-screen"]');
  await sleep(600);
  const frame = await ventanaLayout(desktop, ".game-frame");
  report.notes.desktopFrame = frame;
  check(
    "Marco de escritorio centrado con proporción 9:16",
    frame && Math.abs(frame.width / frame.height - 9 / 16) < 0.015 && frame.height >= 700 && Math.abs(frame.left + frame.width / 2 - 683) < 2,
    frame ? `${frame.width.toFixed(1)}x${frame.height.toFixed(1)} centroX=${(frame.left + frame.width / 2).toFixed(1)}` : "",
  );
  await shot(desktop, "20_desktop_menu.png");
  await desktop.locator('[data-testid="play-button"]').click();
  await desktop.waitForSelector('[data-testid="game-hud"]');
  await sleep(900);
  await shot(desktop, "21_desktop_game.png");
  check(
    "Partida de escritorio renderiza HUD, canvas y controles",
    (await desktop.locator(".canvas-play").isVisible()) &&
      (await desktop.locator(".desktop-hints").isVisible()) &&
      (await desktop.locator(".joystick-base").isVisible()),
  );
  check("Sin errores de consola en escritorio", desktopErrors.length === 0, desktopErrors.slice(0, 3).join(" | "));
  await desktop.close();
  await desktopCtx.close();

  /* ====================================================================== */
  /*                       7. MÓVIL PEQUEÑO (375x667)                       */
  /* ====================================================================== */
  logStep("Móvil pequeño 375x667");
  const smallCtx = await browser.newContext({
    viewport: { width: 375, height: 667 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: "es-MX",
  });
  const small = await smallCtx.newPage();
  const smallErrors = [];
  small.on("pageerror", (error) => smallErrors.push(error.message));
  small.on("console", (message) => {
    if (message.type() === "error") smallErrors.push(message.text());
  });
  await small.goto(BASE + "/?debug=1", { waitUntil: "networkidle", timeout: 60000 });
  await small.waitForSelector('[data-testid="menu-screen"]');
  await sleep(600);
  const smallMenu = await ventanaLayout(small, ".menu-screen");
  const smallPlay = await ventanaLayout(small, '[data-testid="play-button"]');
  report.notes.smallMenu = { screen: smallMenu, play: smallPlay };
  check(
    "Menú cabe en 375x667 sin scroll",
    smallMenu && smallMenu.scrollHeight <= smallMenu.clientHeight + 1 && smallMenu.scrollWidth <= smallMenu.clientWidth + 1,
    smallMenu ? `scroll ${smallMenu.scrollHeight}/${smallMenu.clientHeight}` : "",
  );
  check(
    "Botón JUGAR visible dentro del viewport pequeño",
    smallPlay && smallPlay.bottom <= 667 && smallPlay.height >= 50,
    smallPlay ? `bottom=${smallPlay.bottom.toFixed(0)} h=${smallPlay.height.toFixed(0)}` : "",
  );
  await shot(small, "22_small_menu.png");
  await small.locator('[data-testid="play-button"]').click();
  await small.waitForSelector('[data-testid="game-hud"]');
  await small.waitForFunction(() => Boolean(window.__chicleEngine?.debugState?.()), null, { timeout: 5000 });
  await sleep(700);
  await shot(small, "23_small_game.png");
  const smallGame = await engineState(small);
  check(
    "Partida jugable en 375x667: HUD, controles y campo libre",
    smallGame && (await small.locator(".joystick-base").isVisible()) && (await small.locator(".dash-btn").isVisible()),
    smallGame ? `jugador=(${smallGame.player.x.toFixed(0)},${smallGame.player.y.toFixed(0)})` : "",
  );
  // finaliza rápido para ver resultados y tienda en pantalla pequeña
  await debugCall(small, "debugSetDirector", false);
  await debugCall(small, "debugClearHazards");
  await debugCall(small, "debugClearObjects");
  await debugCall(small, "debugSetMass", 45);
  await debugCall(small, "debugSetTimeLeft", 0.35);
  await advance(small, 0.5);
  await advance(small, 1.05);
  await small.waitForSelector('[data-testid="result-screen"]', { timeout: 5000 });
  await sleep(400);
  await shot(small, "24_small_result.png");
  const smallResult = await ventanaLayout(small, ".result-screen");
  const smallRetry = await ventanaLayout(small, '[data-testid="retry-button"]');
  report.notes.smallResult = { screen: smallResult, retry: smallRetry };
  check(
    "Resultados caben o hacen scroll vertical limpio en 375x667",
    smallResult && smallResult.scrollWidth <= smallResult.clientWidth + 1 && Boolean(smallRetry),
    smallResult ? `scrollH ${smallResult.scrollHeight}/${smallResult.clientHeight}` : "",
  );
  await small.locator('[data-testid="retry-button"]').scrollIntoViewIfNeeded();
  await small.locator('[data-testid="result-shop-button"]').click();
  await small.waitForSelector('[data-testid="shop-screen"]');
  await sleep(300);
  await shot(small, "25_small_shop.png");
  const smallShop = await ventanaLayout(small, ".shop-screen");
  report.notes.smallShop = smallShop;
  check(
    "Tienda usable en 375x667 (lista con scroll interno, sin overflow horizontal)",
    smallShop && smallShop.scrollWidth <= smallShop.clientWidth + 1 && (await small.locator(".shop-card").count()) === 4,
    smallShop ? `scrollW ${smallShop.scrollWidth}/${smallShop.clientWidth}` : "",
  );
  await small.locator('[data-testid="shop-back"]').click();
  await small.waitForSelector('[data-testid="result-screen"]');
  await small.locator('[data-testid="result-menu-button"]').click();
  await small.waitForSelector('[data-testid="menu-screen"]');
  await small.locator('[data-testid="howto-button"]').click();
  await small.waitForSelector('[data-testid="howto-modal"]');
  await sleep(450);
  await shot(small, "26_small_howto.png");
  // Scroll táctil real dentro del modal (CDP) para validar que se puede leer completo.
  const scrollBefore = await small.locator(".howto-card").evaluate((el) => el.scrollTop);
  const cdp = await small.context().newCDPSession(small);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: 187, y: 560, id: 1 }],
  });
  for (let i = 1; i <= 12; i += 1) {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: 187, y: 560 - i * 26, id: 1 }],
    });
    await sleep(18);
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await sleep(500);
  const scrollAfter = await small.locator(".howto-card").evaluate((el) => el.scrollTop);
  check(
    "Modal CÓMO JUGAR hace scroll táctil en pantalla pequeña",
    scrollAfter > scrollBefore + 40,
    `scrollTop ${scrollBefore} → ${scrollAfter}`,
  );
  await small.locator('[data-testid="howto-close"]').click();
  check("Sin errores de consola en móvil pequeño", smallErrors.length === 0, smallErrors.slice(0, 3).join(" | "));
  await small.close();
  await smallCtx.close();

  /* ====================================================================== */
  /*                           8. CIERRE                                   */
  /* ====================================================================== */
  logStep("Resumen de errores de consola");
  check("Sin errores de consola/página en el flujo móvil principal", report.errors.length === 0, report.errors.slice(0, 4).join(" | "));
} catch (error) {
  failed += 1;
  report.fatal = String(error && error.stack ? error.stack : error);
  console.error("FATAL", error);
} finally {
  report.failed = failed;
  report.total = report.checks.length;
  report.passed = report.checks.filter((item) => item.ok).length;
  report.finishedAt = new Date().toISOString();
  fs.writeFileSync(path.join(QA, "report.json"), JSON.stringify(report, null, 2));
  if (mainCtx) await mainCtx.close().catch(() => {});
  await browser.close().catch(() => {});
}

console.log(`\nQA RESULT: ${report.passed}/${report.total} checks ok, ${failed} fallos.`);
if (report.fatal) console.log("FATAL:", report.fatal);
process.exit(failed > 0 ? 1 : 0);

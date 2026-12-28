// Genera los iconos PNG de la PWA renderizando SVG con Chrome headless.
// Uso: npm run icons
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";

const CHROME =
  process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const OUT = path.resolve("public/icons");
fs.mkdirSync(OUT, { recursive: true });

const INK = "#42242c";
const body =
  "M78 126 C71 94 95 64 127 60 C146 52 177 56 201 70 C229 85 238 115 225 146 C215 177 187 198 154 198 C128 202 98 189 85 165 C78 154 76 140 78 126 Z";
const tentacles = [
  "M120 72 C98 50 115 32 84 23",
  "M86 116 C58 99 38 116 19 116",
  "M112 170 C92 190 91 209 67 214",
  "M190 166 C216 182 210 206 240 211",
  "M218 101 C245 94 250 66 273 69",
  "M218 144 C242 147 252 156 265 146",
];
const bulbs = [
  [82, 22, 18],
  [17, 116, 17],
  [65, 214, 17],
  [242, 211, 18],
  [275, 69, 18],
  [265, 146, 12.5],
];

function iconSvg({ rounded, contentScale }) {
  const radius = rounded ? 112 : 0;
  const tx = 256 - 256 * contentScale;
  const ty = 256 - 256 * contentScale;
  return `
<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff5e4"/>
      <stop offset="0.48" stop-color="#f4e4c8"/>
      <stop offset="1" stop-color="#e2c191"/>
    </linearGradient>
    <radialGradient id="blob" cx="33%" cy="25%" r="86%">
      <stop offset="0" stop-color="#ffe4ee"/>
      <stop offset="0.3" stop-color="#ffb0d1"/>
      <stop offset="0.66" stop-color="#ff76ab"/>
      <stop offset="1" stop-color="#e94b89"/>
    </radialGradient>
    <linearGradient id="blue" x1="0" y1="0" x2="0.6" y2="1">
      <stop offset="0" stop-color="#6a9ada"/>
      <stop offset="0.45" stop-color="#4177bd"/>
      <stop offset="1" stop-color="#274e82"/>
    </linearGradient>
    <linearGradient id="sole" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff8e9"/>
      <stop offset="0.55" stop-color="#f0e3cc"/>
      <stop offset="1" stop-color="#cebca0"/>
    </linearGradient>
    <clipPath id="frame"><rect width="512" height="512" rx="${radius}"/></clipPath>
    <clipPath id="bodyClip"><path d="${body}"/></clipPath>
    <clipPath id="mouthClip"><path d="M118 142 Q131 135 148 139 Q165 134 179 141 Q173 172 147 173 Q123 171 118 142 Z"/></clipPath>
  </defs>

  <g clip-path="url(#frame)">
    <rect width="512" height="512" fill="url(#bg)"/>
    <circle cx="96" cy="72" r="190" fill="#ffffff" opacity="0.28"/>
    <circle cx="450" cy="470" r="210" fill="#ff9d5a" opacity="0.2"/>
    <circle cx="452" cy="150" r="170" fill="#ff6fa5" opacity="0.16"/>
    <!-- juntas de banqueta -->
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M-24 406 L96 394 L190 402 L312 384 L430 390 L540 372" stroke="#7d6754" stroke-opacity="0.25" stroke-width="13"/>
      <path d="M-24 411 L96 399 L190 407 L312 389 L430 395 L540 377" stroke="#fff8e8" stroke-opacity="0.5" stroke-width="5"/>
      <path d="M76 512 L93 446 L84 408 L116 370 L106 326" stroke="#7d6754" stroke-opacity="0.24" stroke-width="7"/>
      <path d="M398 512 L414 458 L438 438 L430 392" stroke="#7d6754" stroke-opacity="0.2" stroke-width="6"/>
      <path d="M438 438 L470 428 L488 440" stroke="#7d6754" stroke-opacity="0.2" stroke-width="5"/>
      <path d="M84 408 L56 392 L40 400" stroke="#7d6754" stroke-opacity="0.22" stroke-width="5"/>
    </g>
    <g fill="#6e5844" opacity="0.26">
      <circle cx="38" cy="82" r="4"/><circle cx="74" cy="330" r="5"/><circle cx="468" cy="310" r="4"/>
      <circle cx="486" cy="258" r="3"/><circle cx="30" cy="456" r="4"/><circle cx="472" cy="496" r="4"/>
      <circle cx="150" cy="30" r="3"/><circle cx="28" cy="220" r="3"/><circle cx="252" cy="488" r="3.5"/>
    </g>

    <g transform="translate(${tx} ${ty}) scale(${contentScale})">
      <!-- aro de advertencia -->
      <g transform="rotate(-8 272 362)">
        <ellipse cx="272" cy="362" rx="208" ry="100" fill="rgba(239,75,69,0.10)"/>
        <ellipse cx="272" cy="362" rx="204" ry="96" fill="none" stroke="#ef4b45" stroke-width="16" stroke-dasharray="40 25" stroke-linecap="round"/>
        <ellipse cx="272" cy="362" rx="158" ry="72" fill="none" stroke="#fff4dc" stroke-opacity="0.82" stroke-width="7" stroke-dasharray="17 19" stroke-linecap="round"/>
      </g>

      <!-- tenis gigante -->
      <g transform="translate(178 12) rotate(11 150 100) scale(1.04)">
        <path d="M18 124 C15 146 36 166 72 168 L222 168 C258 168 288 151 288 127 C288 114 272 110 248 112 L66 116 C42 117 22 115 18 124 Z" fill="url(#sole)" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>
        <path d="M30 143 C68 153 114 146 155 146 C201 146 246 153 281 137" fill="none" stroke="#c8b89f" stroke-width="5" stroke-linecap="round"/>
        <path d="M38 120 C31 98 49 82 74 77 C91 62 116 57 139 66 C161 53 189 51 214 58 C235 63 255 71 270 88 C285 103 285 117 274 124 C255 132 227 130 199 125 L75 129 C55 131 42 129 38 120 Z" fill="url(#blue)" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>
        <ellipse cx="227" cy="65" rx="31" ry="11.5" fill="#1c365d" stroke="${INK}" stroke-width="7" transform="rotate(8 227 65)"/>
        <path d="M96 126 C119 110 156 107 199 119" fill="none" stroke="${INK}" stroke-width="21" stroke-linecap="round"/>
        <path d="M96 126 C119 110 156 107 199 119" fill="none" stroke="#f5ead4" stroke-width="13" stroke-linecap="round"/>
        <path d="M262 87 C283 97 287 112 278 125 L261 129 C271 114 267 101 252 91 Z" fill="#f5ead4" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
        <path d="M119 93 Q144 63 189 61 L214 76 Q180 79 156 108 L134 114 Z" fill="#f8eedb" stroke="${INK}" stroke-width="6.5" stroke-linejoin="round"/>
        <g fill="none" stroke-linecap="round">
          <path d="M137 69 C143 82 152 96 163 108" stroke="${INK}" stroke-width="14"/><path d="M137 69 C143 82 152 96 163 108" stroke="#fff9ec" stroke-width="8"/>
          <path d="M153 64 C159 77 168 90 179 101" stroke="${INK}" stroke-width="14"/><path d="M153 64 C159 77 168 90 179 101" stroke="#fff9ec" stroke-width="8"/>
          <path d="M169 62 C175 73 183 84 193 93" stroke="${INK}" stroke-width="14"/><path d="M169 62 C175 73 183 84 193 93" stroke="#fff9ec" stroke-width="8"/>
          <path d="M185 63 C190 71 196 78 203 84" stroke="${INK}" stroke-width="14"/><path d="M185 63 C190 71 196 78 203 84" stroke="#fff9ec" stroke-width="8"/>
        </g>
        <path d="M36 121 C31 101 47 85 70 82 C91 79 109 87 116 102 C121 113 118 124 111 128 L58 131 C45 131 38 129 36 121 Z" fill="#f9f0de" stroke="${INK}" stroke-width="7.5" stroke-linejoin="round"/>
        <path d="M47 111 C51 96 64 90 80 91" fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round" opacity="0.82"/>
      </g>

      <!-- chicle: tentáculos, cuerpo, objetos y cara -->
      <g transform="translate(19 112) scale(1.42)">
        ${tentacles
          .map(
            (d) =>
              `<path d="${d}" fill="none" stroke="${INK}" stroke-width="31" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#ff7eb2" stroke-width="22.5" stroke-linecap="round"/>`,
          )
          .join("")}
        ${bulbs
          .map(
            ([cx, cy, r]) =>
              `<circle cx="${cx}" cy="${cy}" r="${r + 4}" fill="${INK}"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="#ff7eb2"/>`,
          )
          .join("")}
        <ellipse cx="150" cy="238" rx="102" ry="11" fill="rgba(46,28,22,0.17)"/>
        <path d="${body}" fill="url(#blob)"/>
        <g clip-path="url(#bodyClip)">
          <ellipse cx="160" cy="190" rx="90" ry="40" fill="#cf3a7a" opacity="0.2"/>
          <ellipse cx="116" cy="86" rx="27" ry="11.5" fill="#ffffff" opacity="0.5" transform="rotate(-28 116 86)"/>
          <circle cx="95" cy="108" r="6.5" fill="#ffffff" opacity="0.45"/>
          <circle cx="101" cy="131" r="7" fill="none" stroke="#ffffff" stroke-width="3" opacity="0.25"/>
        </g>
        <path d="${body}" fill="none" stroke="${INK}" stroke-width="6.5" stroke-linejoin="round"/>
        <!-- moneda -->
        <g transform="rotate(12 207 132)">
          <circle cx="207" cy="132" r="19" fill="${INK}"/><circle cx="207" cy="132" r="15.6" fill="#ffc744"/>
          <circle cx="207" cy="132" r="11.6" fill="#ffdc6d" stroke="#bd7a1e" stroke-width="2.2"/>
          <path d="M207 123.4l2.6 5.3 5.8.85-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.85 2.6-5.3z" fill="#fff6c7" stroke="#a96812" stroke-width="1.3" stroke-linejoin="round"/>
        </g>
        <!-- llave -->
        <g transform="rotate(-32 96 160)">
          <circle cx="84" cy="160" r="12.5" fill="${INK}"/><circle cx="84" cy="160" r="8.8" fill="#e1a94b"/><circle cx="84" cy="160" r="4" fill="#a86f28"/>
          <rect x="94" y="154" width="35" height="12" rx="5.5" fill="${INK}"/><rect x="96" y="156.6" width="31" height="6.8" rx="3.4" fill="#e1a94b"/>
          <rect x="116" y="161" width="4.4" height="10" rx="1.7" fill="${INK}"/><rect x="123" y="161" width="4.4" height="11" rx="1.7" fill="${INK}"/>
        </g>
        <!-- corcholata -->
        <g transform="rotate(16 154 174)">
          ${Array.from({ length: 12 })
            .map((_, i) => {
              const a = (i / 12) * Math.PI * 2;
              return `<circle cx="${(154 + Math.cos(a) * 13.4).toFixed(2)}" cy="${(174 + Math.sin(a) * 13.4).toFixed(2)}" r="4.1" fill="${INK}"/><circle cx="${(154 + Math.cos(a) * 13.4).toFixed(2)}" cy="${(174 + Math.sin(a) * 13.4).toFixed(2)}" r="2.6" fill="#4eb9ad"/>`;
            })
            .join("")}
          <circle cx="154" cy="174" r="13.4" fill="${INK}"/><circle cx="154" cy="174" r="11" fill="#4eb9ad"/>
          <path d="M154 167.8l2 3.9 4.3.6-3.1 3 .7 4.3-3.9-2-3.9 2 .7-4.3-3.1-3 4.3-.6 2-3.9z" fill="#237e76"/>
        </g>
        <!-- cejas y ojos -->
        <path d="M112 87 Q124 80 137 86" fill="none" stroke="${INK}" stroke-width="5.4" stroke-linecap="round"/>
        <path d="M160 83 Q174 76 188 84" fill="none" stroke="${INK}" stroke-width="5.4" stroke-linecap="round"/>
        <ellipse cx="126" cy="111" rx="15" ry="19" fill="#fffaf1" stroke="${INK}" stroke-width="5.8"/>
        <ellipse cx="170" cy="109" rx="15" ry="19" fill="#fffaf1" stroke="${INK}" stroke-width="5.8"/>
        <circle cx="131.4" cy="106.6" r="7.6" fill="#3a1f2c"/><circle cx="174.8" cy="104.4" r="7.6" fill="#3a1f2c"/>
        <circle cx="128.8" cy="104" r="2.8" fill="#ffffff"/><circle cx="172.2" cy="101.8" r="2.8" fill="#ffffff"/>
        <circle cx="134.4" cy="110.4" r="1.3" fill="#ffffff" opacity="0.8"/><circle cx="177.8" cy="108.2" r="1.3" fill="#ffffff" opacity="0.8"/>
        <ellipse cx="101" cy="137" rx="13" ry="7.2" fill="#ff4f88" opacity="0.34"/>
        <ellipse cx="198" cy="134" rx="12" ry="6.8" fill="#ff4f88" opacity="0.34"/>
        <!-- boca -->
        <path d="M118 142 Q131 135 148 139 Q165 134 179 141 Q173 172 147 173 Q123 171 118 142 Z" fill="#5b1b34" stroke="${INK}" stroke-width="5.8" stroke-linejoin="round"/>
        <g clip-path="url(#mouthClip)">
          <ellipse cx="149" cy="167" rx="20" ry="10" fill="#ff6f91"/>
          <path d="M124 139 Q136 135 147 138 L147 146 Q137 144 127 148 Z" fill="#fff7e8"/>
          <path d="M151 138 Q164 135 175 140 L172 148 Q163 144 151 146 Z" fill="#fff7e8"/>
        </g>
      </g>
    </g>
  </g>
</svg>`;
}

const targets = [
  { file: "icon-512.png", size: 512, rounded: true, contentScale: 0.95, omit: true },
  { file: "icon-192.png", size: 192, rounded: true, contentScale: 0.95, omit: true },
  { file: "icon-maskable-512.png", size: 512, rounded: false, contentScale: 0.82, omit: false },
  { file: "apple-touch-icon.png", size: 180, rounded: false, contentScale: 0.94, omit: false },
  { file: "favicon-32.png", size: 32, rounded: true, contentScale: 0.96, omit: true },
];

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
});
for (const target of targets) {
  const page = await browser.newPage({
    viewport: { width: target.size, height: target.size },
    deviceScaleFactor: 1,
  });
  await page.setContent(
    `<!doctype html><html><head><style>html,body{margin:0;padding:0;background:transparent}svg{display:block}</style></head><body>${iconSvg(
      target,
    )}</body></html>`,
  );
  await page.screenshot({
    path: path.join(OUT, target.file),
    omitBackground: target.omit,
    clip: { x: 0, y: 0, width: target.size, height: target.size },
  });
  await page.close();
  console.log("icon", target.file, target.size);
}
await browser.close();

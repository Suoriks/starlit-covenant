const fs = require("node:fs/promises");
const fsSync = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");

const root = path.resolve(__dirname, "..");
const publicAssets = path.join(root, "public", "assets");
const cardsDir = path.join(publicAssets, "cards");
const heroineDir = path.join(publicAssets, "heroines");
const keyArt = path.join(publicAssets, "generated", "starlit-covenant-key-art-codex.png");
const fallbackKeyArt = path.join(publicAssets, "key-art.png");

const specs = [
  { cardId: "lunar_cut", heroineId: "aya", title: "Lunar Cut", accent: "#d9b45f", secondary: "#f0f4ff", fx: "slash", angle: -7, scale: 1.18, x: -72, y: 20 },
  { cardId: "mist_seal", heroineId: "rin", title: "Mist Seal", accent: "#8fcbd5", secondary: "#a889ff", fx: "seal", angle: 5, scale: 1.14, x: -18, y: 10 },
  { cardId: "golden_barrier", heroineId: "elisa", title: "Golden Barrier", accent: "#f2c45c", secondary: "#fff2b0", fx: "barrier", angle: -2, scale: 1.12, x: 24, y: 24 },
  { cardId: "comet_encore", heroineId: "mira", title: "Comet Encore", accent: "#ff6f9f", secondary: "#55d4c0", fx: "stage", angle: 6, scale: 1.16, x: -42, y: 4 },
  { cardId: "seven_strings", heroineId: "nao", title: "Seven Strings", accent: "#7ddc9b", secondary: "#f0f4ff", fx: "strings", angle: -5, scale: 1.1, x: 6, y: 20 },
  { cardId: "ash_march", heroineId: "vesta", title: "Ash March", accent: "#e75b42", secondary: "#d9b45f", fx: "flame", angle: 4, scale: 1.17, x: -58, y: 0 },
  { cardId: "small_satellite", heroineId: "yuna", title: "Small Satellite", accent: "#5eb6ff", secondary: "#fff2b0", fx: "orbit", angle: -4, scale: 1.12, x: -8, y: 18 },
  { cardId: "mirror_protocol", heroineId: "sera", title: "Mirror Protocol", accent: "#a889ff", secondary: "#f0f4ff", fx: "mirror", angle: 7, scale: 1.15, x: -24, y: 10 },
  { cardId: "thunder_sting", heroineId: "tomoe", title: "Thunder Sting", accent: "#55d4c0", secondary: "#f2c45c", fx: "storm", angle: -8, scale: 1.16, x: -44, y: 6 },
  { cardId: "sleepy_herbarium", heroineId: "lilia", title: "Sleepy Herbarium", accent: "#8bd35d", secondary: "#f0f4ff", fx: "herb", angle: 5, scale: 1.1, x: 18, y: 26 },
  { cardId: "northern_watch", heroineId: "karen", title: "Northern Watch", accent: "#b9c7d8", secondary: "#5eb6ff", fx: "watch", angle: -3, scale: 1.09, x: 30, y: 32 },
  { cardId: "empty_star", heroineId: "iris", title: "Empty Star", accent: "#f0f4ff", secondary: "#a889ff", fx: "void", angle: 3, scale: 1.15, x: -28, y: 8 }
];

async function main() {
  await fs.mkdir(cardsDir, { recursive: true });
  await Promise.all(specs.map(renderCardArt));
  await fs.writeFile(
    path.join(cardsDir, "manifest.json"),
    `${JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        source: "Codex-generated heroine portraits composited into signature card art",
        files: specs.map((spec) => `assets/cards/${spec.cardId}.png`)
      },
      null,
      2
    )}\n`
  );
}

async function renderCardArt(spec) {
  const portraitPath = path.join(heroineDir, `${spec.heroineId}.png`);
  if (!fsSync.existsSync(portraitPath)) {
    throw new Error(`Missing heroine portrait for ${spec.heroineId}: ${portraitPath}`);
  }

  const backgroundPath = fsSync.existsSync(keyArt) ? keyArt : fallbackKeyArt;
  const base = await sharp(backgroundPath)
    .resize(768, 1024, { fit: "cover", position: "center" })
    .blur(8)
    .modulate({ brightness: 0.48, saturation: 1.18 })
    .png()
    .toBuffer();

  const portrait = await sharp(portraitPath)
    .resize(Math.round(560 * spec.scale), Math.round(747 * spec.scale), { fit: "cover", position: "center" })
    .rotate(spec.angle, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .modulate({ brightness: 1.04, saturation: 1.12 })
    .sharpen({ sigma: 0.65, m1: 0.55, m2: 1.7 })
    .png()
    .toBuffer();
  const portraitMeta = await sharp(portrait).metadata();

  const frame = Buffer.from(cardFrameSvg(spec));
  const backFx = Buffer.from(effectSvg(spec, "back"));
  const frontFx = Buffer.from(effectSvg(spec, "front"));

  await sharp({
    create: {
      width: 768,
      height: 1024,
      channels: 4,
      background: "#090d12"
    }
  })
    .composite([
      { input: base, left: 0, top: 0 },
      { input: backFx, left: 0, top: 0 },
      {
        input: portrait,
        left: clamp(Math.round((768 - portraitMeta.width) / 2 + spec.x), -180, 120),
        top: clamp(Math.round((1024 - portraitMeta.height) / 2 + spec.y + 28), -170, 130)
      },
      { input: frontFx, left: 0, top: 0 },
      { input: frame, left: 0, top: 0 }
    ])
    .png({ compressionLevel: 9 })
    .toFile(path.join(cardsDir, `${spec.cardId}.png`));
}

function cardFrameSvg(spec) {
  const stars = starField(spec.cardId.length + spec.heroineId.length, 42, 0.72);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="768" height="1024" viewBox="0 0 768 1024">
    <defs>
      <linearGradient id="edge" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stop-color="${spec.secondary}" stop-opacity="0.92"/>
        <stop offset="0.42" stop-color="${spec.accent}" stop-opacity="0.9"/>
        <stop offset="1" stop-color="#fff8d8" stop-opacity="0.74"/>
      </linearGradient>
      <radialGradient id="vignette" cx="50%" cy="52%" r="72%">
        <stop offset="0" stop-color="#000000" stop-opacity="0"/>
        <stop offset="0.64" stop-color="#000000" stop-opacity="0.08"/>
        <stop offset="1" stop-color="#000000" stop-opacity="0.78"/>
      </radialGradient>
      <filter id="soft"><feGaussianBlur stdDeviation="10"/></filter>
    </defs>
    <rect width="768" height="1024" fill="url(#vignette)"/>
    <g opacity="0.62">${stars}</g>
    <rect x="18" y="18" width="732" height="988" rx="28" fill="none" stroke="url(#edge)" stroke-width="8"/>
    <rect x="35" y="35" width="698" height="954" rx="20" fill="none" stroke="#ffffff" stroke-opacity="0.14" stroke-width="2"/>
    <path d="M62 890 C206 842 310 894 438 844 C560 798 654 824 712 790" fill="none" stroke="${spec.accent}" stroke-opacity="0.36" stroke-width="4"/>
  </svg>`;
}

function effectSvg(spec, layer) {
  const back = layer === "back";
  const opacity = back ? 0.74 : 0.86;
  const lowOpacity = back ? 0.18 : 0.32;
  const common = `fill="none" stroke-linecap="round" stroke-linejoin="round"`;
  const glow = `<defs>
    <filter id="glow"><feGaussianBlur stdDeviation="${back ? 9 : 5}" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <radialGradient id="pulse" cx="50%" cy="42%" r="58%">
      <stop offset="0" stop-color="${spec.accent}" stop-opacity="${back ? 0.38 : 0.2}"/>
      <stop offset="0.48" stop-color="${spec.secondary}" stop-opacity="${back ? 0.18 : 0.12}"/>
      <stop offset="1" stop-color="${spec.accent}" stop-opacity="0"/>
    </radialGradient>
  </defs>`;
  const bg = back ? `<rect width="768" height="1024" fill="url(#pulse)"/>` : "";

  const stroke = `stroke="${spec.accent}" stroke-opacity="${opacity}" filter="url(#glow)"`;
  const alt = `stroke="${spec.secondary}" stroke-opacity="${lowOpacity}"`;
  const fill = `style="fill:${spec.accent};fill-opacity:${lowOpacity}"`;

  const effects = {
    slash: `<path d="M-42 768 C210 536 390 358 812 120" ${common} ${stroke} stroke-width="${back ? 24 : 10}"/>
      <path d="M108 742 C282 578 420 446 704 316" ${common} ${alt} stroke-width="5"/>
      <path d="M64 610 L234 566 L198 728 Z" ${fill}/>`,
    seal: `<circle cx="402" cy="356" r="238" ${common} ${stroke} stroke-width="${back ? 10 : 5}"/>
      <path d="M208 358 L596 358 M402 164 L402 552 M264 220 L540 500 M548 218 L264 502" ${common} ${alt} stroke-width="4"/>
      <rect x="242" y="210" width="320" height="320" rx="24" ${common} ${stroke} stroke-width="4" transform="rotate(12 402 370)"/>`,
    barrier: `<path d="M384 94 L660 246 L612 716 L384 894 L156 716 L108 246 Z" ${common} ${stroke} stroke-width="${back ? 12 : 6}"/>
      <path d="M384 176 L584 286 L548 650 L384 786 L220 650 L184 286 Z" ${common} ${alt} stroke-width="5"/>
      <circle cx="384" cy="494" r="270" ${common} ${alt} stroke-width="3"/>`,
    stage: `<path d="M92 740 C210 552 432 412 696 328" ${common} ${stroke} stroke-width="${back ? 18 : 8}"/>
      <path d="M168 240 C278 180 456 172 600 228" ${common} ${alt} stroke-width="7"/>
      <circle cx="612" cy="238" r="54" ${fill}/><circle cx="172" cy="742" r="38" ${fill}/>`,
    strings: `<path d="M118 148 C258 330 244 620 116 884 M240 128 C362 338 352 634 230 904 M362 108 C474 348 472 656 352 922 M486 128 C582 350 602 638 496 904 M612 158 C688 390 704 650 628 876" ${common} ${stroke} stroke-width="${back ? 8 : 4}"/>`,
    flame: `<path d="M402 870 C214 710 252 542 348 412 C326 506 438 526 396 666 C500 574 574 426 464 216 C672 396 700 704 402 870 Z" ${common} ${stroke} stroke-width="${back ? 10 : 5}" ${fill}/>`,
    orbit: `<ellipse cx="384" cy="492" rx="330" ry="138" ${common} ${stroke} stroke-width="${back ? 12 : 5}" transform="rotate(-22 384 492)"/>
      <ellipse cx="384" cy="492" rx="270" ry="104" ${common} ${alt} stroke-width="4" transform="rotate(26 384 492)"/>
      <circle cx="618" cy="352" r="42" ${fill}/><circle cx="156" cy="646" r="28" ${fill}/>`,
    mirror: `<path d="M384 96 L650 336 L548 850 L384 948 L220 850 L118 336 Z" ${common} ${stroke} stroke-width="${back ? 10 : 5}"/>
      <path d="M204 328 L574 700 M552 280 L204 736" ${common} ${alt} stroke-width="5"/>
      <path d="M294 210 L478 210 L536 500 L384 812 L232 500 Z" ${common} ${alt} stroke-width="3"/>`,
    storm: `<path d="M486 80 L162 520 L342 520 L242 936 L616 408 L430 408 Z" ${common} ${stroke} stroke-width="${back ? 14 : 6}" ${fill}/>
      <path d="M102 288 L260 318 M506 696 L678 742" ${common} ${alt} stroke-width="7"/>`,
    herb: `<path d="M384 916 C330 690 370 420 560 168" ${common} ${stroke} stroke-width="${back ? 12 : 6}"/>
      <path d="M390 548 C186 464 136 618 282 728 C382 706 420 626 390 548 Z" ${common} ${alt} stroke-width="5" ${fill}/>
      <path d="M464 354 C296 264 240 398 354 502 C452 492 496 426 464 354 Z" ${common} ${alt} stroke-width="5" ${fill}/>`,
    watch: `<path d="M104 742 L384 128 L664 742" ${common} ${stroke} stroke-width="${back ? 14 : 6}"/>
      <path d="M190 742 L384 302 L578 742" ${common} ${alt} stroke-width="4"/>
      <path d="M248 584 L520 584 M300 466 L468 466" ${common} ${alt} stroke-width="5"/>`,
    void: `<circle cx="384" cy="442" r="244" ${common} ${stroke} stroke-width="${back ? 14 : 6}"/>
      <circle cx="384" cy="442" r="126" fill="#05070a" fill-opacity="${back ? 0.58 : 0.36}" stroke="${spec.secondary}" stroke-opacity="${opacity}" stroke-width="5" filter="url(#glow)"/>
      <path d="M384 126 L430 386 L688 442 L430 496 L384 764 L334 496 L80 442 L334 386 Z" ${common} ${alt} stroke-width="5" ${fill}/>`
  };

  return `<svg xmlns="http://www.w3.org/2000/svg" width="768" height="1024" viewBox="0 0 768 1024">
    ${glow}
    ${bg}
    <g opacity="${back ? 0.88 : 1}">${effects[spec.fx]}</g>
  </svg>`;
}

function starField(seed, count, opacity) {
  return Array.from({ length: count }, (_, index) => {
    const x = 34 + ((index * 83 + seed * 37) % 700);
    const y = 46 + ((index * 139 + seed * 61) % 880);
    const radius = 1.2 + ((index + seed) % 4) * 0.55;
    const alpha = opacity * (0.48 + ((index + seed) % 5) * 0.1);
    return `<circle cx="${x}" cy="${y}" r="${radius.toFixed(2)}" fill="#fff8d8" opacity="${alpha.toFixed(2)}"/>`;
  }).join("");
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

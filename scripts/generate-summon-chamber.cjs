const fs = require("node:fs/promises");
const path = require("node:path");
const sharp = require("sharp");

const root = path.resolve(__dirname, "..");
const outPath = path.join(root, "public", "assets", "generated", "starlit-covenant-summon-chamber-codex.png");

function star(seed, width, height) {
  const x = (seed * 137.13) % width;
  const y = (seed * 71.91) % height;
  const r = 0.8 + ((seed * 17) % 19) / 10;
  const opacity = 0.28 + ((seed * 23) % 53) / 100;
  return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="#fff7cf" opacity="${opacity.toFixed(2)}"/>`;
}

function cardBack(seed) {
  const x = 250 + ((seed * 173) % 1420);
  const y = 100 + ((seed * 109) % 520);
  const rotate = -24 + ((seed * 37) % 48);
  const scale = 0.74 + ((seed * 19) % 32) / 100;
  return `
    <g transform="translate(${x} ${y}) rotate(${rotate}) scale(${scale})" opacity="0.78">
      <rect x="-42" y="-64" width="84" height="128" rx="9" fill="url(#cardFill)" stroke="#fff4c2" stroke-opacity="0.45" stroke-width="2"/>
      <rect x="-28" y="-48" width="56" height="96" rx="6" fill="none" stroke="#55d4c0" stroke-opacity="0.46" stroke-width="1.5"/>
      <path d="M0 -32 L18 0 L0 32 L-18 0 Z" fill="none" stroke="#d9b45f" stroke-opacity="0.65" stroke-width="2"/>
      <circle cx="0" cy="0" r="8" fill="#a889ff" opacity="0.55"/>
    </g>`;
}

async function main() {
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  const width = 1920;
  const height = 1080;
  const stars = Array.from({ length: 190 }, (_, index) => star(index + 5, width, height)).join("\n");
  const cards = Array.from({ length: 16 }, (_, index) => cardBack(index + 3)).join("\n");
  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <radialGradient id="spaceGlow" cx="52%" cy="42%" r="64%">
      <stop offset="0%" stop-color="#243147"/>
      <stop offset="42%" stop-color="#121926"/>
      <stop offset="100%" stop-color="#07090d"/>
    </radialGradient>
    <linearGradient id="windowGlow" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#55d4c0" stop-opacity="0.62"/>
      <stop offset="58%" stop-color="#d9b45f" stop-opacity="0.26"/>
      <stop offset="100%" stop-color="#b94158" stop-opacity="0.36"/>
    </linearGradient>
    <linearGradient id="cardFill" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fff4c2" stop-opacity="0.28"/>
      <stop offset="45%" stop-color="#55d4c0" stop-opacity="0.2"/>
      <stop offset="100%" stop-color="#a889ff" stop-opacity="0.32"/>
    </linearGradient>
    <radialGradient id="portal" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#fff4c2" stop-opacity="0.82"/>
      <stop offset="24%" stop-color="#55d4c0" stop-opacity="0.68"/>
      <stop offset="58%" stop-color="#a889ff" stop-opacity="0.26"/>
      <stop offset="100%" stop-color="#55d4c0" stop-opacity="0"/>
    </radialGradient>
    <filter id="softGlow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="12" result="blur"/>
      <feMerge>
        <feMergeNode in="blur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
  </defs>
  <rect width="1920" height="1080" fill="url(#spaceGlow)"/>
  <g opacity="0.86">${stars}</g>
  <g opacity="0.34" stroke="url(#windowGlow)" stroke-width="2" fill="none">
    <path d="M92 900 C180 470 258 210 402 82 C514 184 568 414 602 916"/>
    <path d="M1318 916 C1354 414 1406 184 1518 82 C1662 210 1740 470 1828 900"/>
    <path d="M482 936 C546 412 682 148 960 76 C1238 148 1374 412 1438 936"/>
  </g>
  <g opacity="0.22" stroke="#55d4c0" stroke-width="1.5">
    <path d="M230 214 L472 360 L768 222 L1040 392 L1338 216 L1634 346"/>
    <path d="M284 756 L574 650 L870 790 L1194 640 L1604 758"/>
  </g>
  <g opacity="0.42">
    <ellipse cx="960" cy="836" rx="670" ry="126" fill="#000" opacity="0.46"/>
    <ellipse cx="960" cy="805" rx="610" ry="108" fill="#55d4c0" opacity="0.08"/>
    <ellipse cx="960" cy="792" rx="455" ry="82" fill="none" stroke="#d9b45f" stroke-opacity="0.5" stroke-width="4"/>
    <ellipse cx="960" cy="792" rx="296" ry="54" fill="none" stroke="#55d4c0" stroke-opacity="0.48" stroke-width="3"/>
  </g>
  <g filter="url(#softGlow)" opacity="0.86">
    <circle cx="960" cy="552" r="288" fill="url(#portal)"/>
    <circle cx="960" cy="552" r="222" fill="none" stroke="#fff4c2" stroke-opacity="0.42" stroke-width="5"/>
    <circle cx="960" cy="552" r="162" fill="none" stroke="#55d4c0" stroke-opacity="0.58" stroke-width="3"/>
    <path d="M960 308 L1030 494 L1228 494 L1068 610 L1134 800 L960 682 L786 800 L852 610 L692 494 L890 494 Z" fill="none" stroke="#d9b45f" stroke-opacity="0.62" stroke-width="3"/>
  </g>
  <g>${cards}</g>
  <g opacity="0.72" stroke="#fff4c2" stroke-width="2" fill="none">
    <path d="M588 804 C760 708 1160 708 1332 804"/>
    <path d="M694 828 C838 764 1082 764 1226 828"/>
  </g>
  <rect width="1920" height="1080" fill="url(#spaceGlow)" opacity="0.1"/>
</svg>`;
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(outPath);
  console.log(outPath);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

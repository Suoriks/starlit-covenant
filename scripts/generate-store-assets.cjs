const fs = require("node:fs/promises");
const fsSync = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");

const root = path.resolve(__dirname, "..");
const fallbackKeyArt = path.join(root, "public", "assets", "key-art.svg");
const codexKeyArt = path.join(root, "public", "assets", "generated", "starlit-covenant-key-art-codex.png");
const sourceKeyArt = fsSync.existsSync(codexKeyArt) ? codexKeyArt : fallbackKeyArt;
const codexHeroineSheet = path.join(root, "public", "assets", "generated", "starlit-covenant-heroine-sheet-codex.png");
const codexEnemySheet = path.join(root, "public", "assets", "generated", "starlit-covenant-enemy-sheet-codex.png");
const sourcePattern = path.join(root, "public", "assets", "portrait-pattern.svg");
const publicAssets = path.join(root, "public", "assets");
const generatedDir = path.join(publicAssets, "generated");
const heroineDir = path.join(publicAssets, "heroines");
const enemyDir = path.join(publicAssets, "enemies");
const exportDir = path.join(root, "store_assets", "export");

const heroines = [
  { id: "aya", name: "Aya", rarity: "SSR", accent: "#d9b45f", hair: "#211821", skin: "#f7c7a2", mood: "#fff0af", archetype: "duelist" },
  { id: "rin", name: "Rin", rarity: "SSR", accent: "#8fcbd5", hair: "#223145", skin: "#f0c5ad", mood: "#bdefff", archetype: "archive" },
  { id: "elisa", name: "Elisa", rarity: "SSR", accent: "#f2c45c", hair: "#f3d477", skin: "#f2c1a5", mood: "#fff3b6", archetype: "shield" },
  { id: "mira", name: "Mira", rarity: "SR", accent: "#ff6f9f", hair: "#f05584", skin: "#f6b8b0", mood: "#ffc4dc", archetype: "stage" },
  { id: "nao", name: "Nao", rarity: "SR", accent: "#7ddc9b", hair: "#243c32", skin: "#e9bd9e", mood: "#baf5ce", archetype: "healer" },
  { id: "vesta", name: "Vesta", rarity: "SR", accent: "#e75b42", hair: "#b9332a", skin: "#edb69a", mood: "#ffb08e", archetype: "flame" },
  { id: "yuna", name: "Yuna", rarity: "SR", accent: "#5eb6ff", hair: "#2f4f78", skin: "#f2c4a8", mood: "#b9ddff", archetype: "drone" },
  { id: "sera", name: "Sera", rarity: "SSR", accent: "#a889ff", hair: "#312456", skin: "#edc0b2", mood: "#d8caff", archetype: "mirror" },
  { id: "tomoe", name: "Tomoe", rarity: "R", accent: "#55d4c0", hair: "#14292c", skin: "#f0bd9f", mood: "#a8fff2", archetype: "storm" },
  { id: "lilia", name: "Lilia", rarity: "R", accent: "#8bd35d", hair: "#41512d", skin: "#efc1a2", mood: "#d4f5b9", archetype: "herb" },
  { id: "karen", name: "Karen", rarity: "R", accent: "#b9c7d8", hair: "#c9d3dd", skin: "#e9bca0", mood: "#eef6ff", archetype: "watch" },
  { id: "iris", name: "Iris", rarity: "UR", accent: "#f0f4ff", hair: "#f2f5ff", skin: "#f3c5b0", mood: "#ffffff", archetype: "void" }
];

const enemies = [
  "street_duelist",
  "scout_drone",
  "possessed_doll",
  "neon_ninja",
  "archive_golem",
  "mirror_witch",
  "comet_sister",
  "void_queen"
];

const storeAssets = [
  { file: "header_capsule.png", width: 920, height: 430, logo: true },
  { file: "small_capsule.png", width: 462, height: 174, logo: true, compact: true },
  { file: "main_capsule.png", width: 1232, height: 706, logo: true },
  { file: "vertical_capsule.png", width: 748, height: 896, logo: true, vertical: true },
  { file: "library_capsule.png", width: 600, height: 900, logo: true, vertical: true },
  { file: "library_header_capsule.png", width: 920, height: 430, logo: true },
  { file: "library_hero.png", width: 3840, height: 1240, logo: false },
  { file: "shortcut_icon.png", width: 256, height: 256, logo: false, icon: true }
];

async function main() {
  await fs.mkdir(publicAssets, { recursive: true });
  await fs.mkdir(generatedDir, { recursive: true });
  await fs.mkdir(heroineDir, { recursive: true });
  await fs.mkdir(enemyDir, { recursive: true });
  await fs.mkdir(exportDir, { recursive: true });

  await renderCover(sourceKeyArt, path.join(publicAssets, "key-art.png"), 1920, 1080, false);
  await renderCometEdgeBackground();
  await sharp(sourcePattern).resize(1024, 1024, { fit: "cover" }).png().toFile(path.join(publicAssets, "portrait-pattern.png"));
  await renderHeroinePortraits();
  await renderEnemyPortraits();

  for (const asset of storeAssets) {
    await renderCover(sourceKeyArt, path.join(exportDir, asset.file), asset.width, asset.height, asset.logo, asset);
  }

  await sharp(path.join(exportDir, "shortcut_icon.png"))
    .resize(184, 184, { fit: "cover" })
    .jpeg({ quality: 92 })
    .toFile(path.join(exportDir, "app_icon.jpg"));
}

async function renderHeroinePortraits() {
  await Promise.all(
    heroines.map((heroine, index) => {
      const svg = heroinePortraitSvg(heroine, index);
      return fs.writeFile(path.join(heroineDir, `${heroine.id}.svg`), svg);
    })
  );

  if (fsSync.existsSync(codexHeroineSheet)) {
    await renderCodexHeroineSheet(codexHeroineSheet);
    return;
  }

  await Promise.all(
    heroines.map((heroine, index) => {
      const svg = heroinePortraitSvg(heroine, index);
      return sharp(Buffer.from(svg)).resize(768, 1024, { fit: "cover" }).png().toFile(path.join(heroineDir, `${heroine.id}.png`));
    })
  );
}

async function renderCometEdgeBackground() {
  const filePath = path.join(generatedDir, "starlit-covenant-comet-edge-codex.png");
  await sharp(Buffer.from(cometEdgeBackgroundSvg()))
    .resize(1920, 1080, { fit: "cover" })
    .png()
    .toFile(filePath);
  await fs.writeFile(
    path.join(generatedDir, "starlit-covenant-comet-edge-codex.prompt.txt"),
    [
      "Deterministic local fallback for Act IV Comet Edge background.",
      "Prompt intent: clean anime sci-fi fantasy environment, observatory platform, comet trail, meteor shards, no UI, no text, no characters."
    ].join("\n")
  );
}

async function renderCodexHeroineSheet(sheetPath) {
  const metadata = await sharp(sheetPath).metadata();
  const cellWidth = metadata.width / 3;
  const cellHeight = metadata.height / 4;

  await Promise.all(
    heroines.map((heroine, index) => {
      const col = index % 3;
      const row = Math.floor(index / 3);
      const left = Math.round(col * cellWidth);
      const top = Math.round(row * cellHeight);
      const right = col === 2 ? metadata.width : Math.round((col + 1) * cellWidth);
      const bottom = row === 3 ? metadata.height : Math.round((row + 1) * cellHeight);

      return sharp(sheetPath)
        .extract({ left, top, width: right - left, height: bottom - top })
        .resize(768, 1024, { fit: "cover", position: "center" })
        .modulate({ saturation: 1.08, brightness: 1.02 })
        .sharpen({ sigma: 0.55, m1: 0.45, m2: 1.6 })
        .png()
        .toFile(path.join(heroineDir, `${heroine.id}.png`));
    })
  );
}

async function renderEnemyPortraits() {
  if (!fsSync.existsSync(codexEnemySheet)) {
    await renderSkyRailwayArbiter();
    await renderAbyssScribe();
    await renderOxygenWarden();
    await renderEchoReefSiren();
    await renderDrownedStarHeart();
    await renderCometCartographer();
    await renderPerihelionDancer();
    await renderCometSisterFinale();
    return;
  }

  const metadata = await sharp(codexEnemySheet).metadata();
  const cellWidth = metadata.width / 4;
  const cellHeight = metadata.height / 2;

  await Promise.all(
    enemies.map((enemyId, index) => {
      const col = index % 4;
      const row = Math.floor(index / 4);
      const left = Math.round(col * cellWidth);
      const top = Math.round(row * cellHeight);
      const right = col === 3 ? metadata.width : Math.round((col + 1) * cellWidth);
      const bottom = row === 1 ? metadata.height : Math.round((row + 1) * cellHeight);

      return sharp(codexEnemySheet)
        .extract({ left, top, width: right - left, height: bottom - top })
        .resize(768, 1024, { fit: "cover", position: "center" })
        .modulate({ saturation: 1.08, brightness: 1.01 })
        .sharpen({ sigma: 0.5, m1: 0.45, m2: 1.5 })
        .png()
        .toFile(path.join(enemyDir, `${enemyId}.png`));
    })
  );

  await renderSkyRailwayArbiter();
  await renderAbyssScribe();
  await renderOxygenWarden();
  await renderEchoReefSiren();
  await renderDrownedStarHeart();
  await renderCometCartographer();
  await renderPerihelionDancer();
  await renderCometSisterFinale();
}

async function renderSkyRailwayArbiter() {
  const seraPortrait = path.join(heroineDir, "sera.png");
  if (fsSync.existsSync(seraPortrait)) {
    const base = await sharp(seraPortrait)
      .resize(768, 1024, { fit: "cover", position: "center" })
      .modulate({ saturation: 0.9, brightness: 0.82 })
      .tint("#9feaff")
      .png()
      .toBuffer();
    await sharp({
      create: {
        width: 768,
        height: 1024,
        channels: 4,
        background: "#06131c"
      }
    })
      .composite([
        { input: base, left: 0, top: 0 },
        { input: Buffer.from(skyRailwayArbiterOverlaySvg()), left: 0, top: 0 }
      ])
      .png()
      .toFile(path.join(enemyDir, "sky_railway_arbiter.png"));
    return;
  }

  await sharp(Buffer.from(skyRailwayArbiterSvg()))
    .resize(768, 1024, { fit: "cover" })
    .png()
    .toFile(path.join(enemyDir, "sky_railway_arbiter.png"));
}

async function renderAbyssScribe() {
  const naoPortrait = path.join(heroineDir, "nao.png");
  if (fsSync.existsSync(naoPortrait)) {
    const base = await sharp(naoPortrait)
      .resize(768, 1024, { fit: "cover", position: "center" })
      .modulate({ saturation: 1.08, brightness: 0.72 })
      .tint("#53d8ff")
      .png()
      .toBuffer();
    await sharp({
      create: {
        width: 768,
        height: 1024,
        channels: 4,
        background: "#04131d"
      }
    })
      .composite([
        { input: base, left: 0, top: 0 },
        { input: Buffer.from(abyssScribeOverlaySvg()), left: 0, top: 0 }
      ])
      .png()
      .toFile(path.join(enemyDir, "abyss_scribe.png"));
    return;
  }

  await sharp(Buffer.from(abyssScribeSvg()))
    .resize(768, 1024, { fit: "cover" })
    .png()
    .toFile(path.join(enemyDir, "abyss_scribe.png"));
}

async function renderOxygenWarden() {
  const karenPortrait = path.join(heroineDir, "karen.png");
  if (fsSync.existsSync(karenPortrait)) {
    const base = await sharp(karenPortrait)
      .resize(768, 1024, { fit: "cover", position: "center" })
      .modulate({ saturation: 0.82, brightness: 0.76 })
      .tint("#9bd8ff")
      .png()
      .toBuffer();
    await sharp({
      create: {
        width: 768,
        height: 1024,
        channels: 4,
        background: "#071725"
      }
    })
      .composite([
        { input: base, left: 0, top: 0 },
        { input: Buffer.from(oxygenWardenOverlaySvg()), left: 0, top: 0 }
      ])
      .png()
      .toFile(path.join(enemyDir, "oxygen_warden.png"));
    return;
  }

  await sharp(Buffer.from(oxygenWardenSvg()))
    .resize(768, 1024, { fit: "cover" })
    .png()
    .toFile(path.join(enemyDir, "oxygen_warden.png"));
}

async function renderEchoReefSiren() {
  const vestaPortrait = path.join(heroineDir, "vesta.png");
  if (fsSync.existsSync(vestaPortrait)) {
    const base = await sharp(vestaPortrait)
      .resize(768, 1024, { fit: "cover", position: "center" })
      .modulate({ saturation: 1.08, brightness: 0.78 })
      .tint("#ff7a7f")
      .png()
      .toBuffer();
    await sharp({
      create: {
        width: 768,
        height: 1024,
        channels: 4,
        background: "#1a0a17"
      }
    })
      .composite([
        { input: base, left: 0, top: 0 },
        { input: Buffer.from(echoReefSirenOverlaySvg()), left: 0, top: 0 }
      ])
      .png()
      .toFile(path.join(enemyDir, "echo_reef_siren.png"));
    return;
  }

  await sharp(Buffer.from(echoReefSirenSvg()))
    .resize(768, 1024, { fit: "cover" })
    .png()
    .toFile(path.join(enemyDir, "echo_reef_siren.png"));
}

async function renderDrownedStarHeart() {
  const irisPortrait = path.join(heroineDir, "iris.png");
  if (fsSync.existsSync(irisPortrait)) {
    const base = await sharp(irisPortrait)
      .resize(768, 1024, { fit: "cover", position: "center" })
      .modulate({ saturation: 0.74, brightness: 0.68 })
      .tint("#8fd9ff")
      .png()
      .toBuffer();
    await sharp({
      create: {
        width: 768,
        height: 1024,
        channels: 4,
        background: "#03121d"
      }
    })
      .composite([
        { input: base, left: 0, top: 0 },
        { input: Buffer.from(drownedStarHeartOverlaySvg()), left: 0, top: 0 }
      ])
      .png()
      .toFile(path.join(enemyDir, "drowned_star_heart.png"));
    return;
  }

  await sharp(Buffer.from(drownedStarHeartSvg()))
    .resize(768, 1024, { fit: "cover" })
    .png()
    .toFile(path.join(enemyDir, "drowned_star_heart.png"));
}

async function renderCometCartographer() {
  const miraPortrait = path.join(heroineDir, "mira.png");
  if (fsSync.existsSync(miraPortrait)) {
    const base = await sharp(miraPortrait)
      .resize(768, 1024, { fit: "cover", position: "center" })
      .modulate({ saturation: 1.08, brightness: 0.76 })
      .tint("#ff9a6a")
      .png()
      .toBuffer();
    await sharp({
      create: {
        width: 768,
        height: 1024,
        channels: 4,
        background: "#1b0d12"
      }
    })
      .composite([
        { input: base, left: 0, top: 0 },
        { input: Buffer.from(cometCartographerOverlaySvg()), left: 0, top: 0 }
      ])
      .png()
      .toFile(path.join(enemyDir, "comet_cartographer.png"));
    return;
  }

  await sharp(Buffer.from(cometCartographerOverlaySvg()))
    .resize(768, 1024, { fit: "cover" })
    .png()
    .toFile(path.join(enemyDir, "comet_cartographer.png"));
}

async function renderPerihelionDancer() {
  const tomoePortrait = path.join(heroineDir, "tomoe.png");
  if (fsSync.existsSync(tomoePortrait)) {
    const base = await sharp(tomoePortrait)
      .resize(768, 1024, { fit: "cover", position: "center" })
      .modulate({ saturation: 1.02, brightness: 0.78 })
      .tint("#55d4c0")
      .png()
      .toBuffer();
    await sharp({
      create: {
        width: 768,
        height: 1024,
        channels: 4,
        background: "#061a18"
      }
    })
      .composite([
        { input: base, left: 0, top: 0 },
        { input: Buffer.from(perihelionDancerOverlaySvg()), left: 0, top: 0 }
      ])
      .png()
      .toFile(path.join(enemyDir, "perihelion_dancer.png"));
    return;
  }

  await sharp(Buffer.from(perihelionDancerOverlaySvg()))
    .resize(768, 1024, { fit: "cover" })
    .png()
    .toFile(path.join(enemyDir, "perihelion_dancer.png"));
}

async function renderCometSisterFinale() {
  const sisterPortrait = path.join(enemyDir, "comet_sister.png");
  if (fsSync.existsSync(sisterPortrait)) {
    const base = await sharp(sisterPortrait)
      .resize(768, 1024, { fit: "cover", position: "center" })
      .modulate({ saturation: 1.2, brightness: 0.78 })
      .tint("#ffd0b8")
      .png()
      .toBuffer();

    await sharp({
      create: {
        width: 768,
        height: 1024,
        channels: 4,
        background: "#110b16"
      }
    })
      .composite([
        { input: base, left: 0, top: 0 },
        { input: Buffer.from(cometSisterFinaleOverlaySvg()), left: 0, top: 0 }
      ])
      .png()
      .toFile(path.join(enemyDir, "comet_sister_finale.png"));
    return;
  }

  await sharp(Buffer.from(cometSisterFinaleOverlaySvg()))
    .resize(768, 1024, { fit: "cover" })
    .png()
    .toFile(path.join(enemyDir, "comet_sister_finale.png"));
}

function cometCartographerOverlaySvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 768 1024">
    <defs>
      <radialGradient id="cometHalo" cx="50%" cy="24%" r="62%">
        <stop offset="0" stop-color="#fff4c2" stop-opacity="0.52"/>
        <stop offset="0.4" stop-color="#ff9a6a" stop-opacity="0.3"/>
        <stop offset="1" stop-color="#1b0d12" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="tail" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stop-color="#fff4c2"/>
        <stop offset="0.48" stop-color="#ff9a6a"/>
        <stop offset="1" stop-color="#55d4c0"/>
      </linearGradient>
      <filter id="glow"><feGaussianBlur stdDeviation="7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <filter id="soft"><feGaussianBlur stdDeviation="16"/></filter>
    </defs>
    <rect width="768" height="1024" fill="#1b0d12" opacity="0.38"/>
    <rect width="768" height="1024" fill="url(#cometHalo)"/>
    <g opacity="0.48" stroke="#fff4c2" stroke-width="2" fill="none">
      <path d="M34 164 C178 78 302 160 454 82 C570 24 664 48 748 18"/>
      <path d="M26 342 C166 270 300 340 430 278 C560 216 650 236 748 192"/>
      <path d="M80 858 C214 792 342 842 478 776 C584 724 666 734 730 698"/>
    </g>
    <g opacity="0.7">
      ${Array.from({ length: 46 }, (_, index) => {
        const x = 30 + ((index * 97 + 41) % 706);
        const y = 36 + ((index * 139 + 67) % 840);
        const r = 1.1 + (index % 5) * 0.6;
        return `<circle cx="${x}" cy="${y}" r="${r.toFixed(1)}" fill="#fff4c2" opacity="${(0.24 + (index % 6) * 0.06).toFixed(2)}"/>`;
      }).join("")}
    </g>
    <g transform="translate(384 244)" filter="url(#glow)">
      <circle cx="0" cy="0" r="194" fill="none" stroke="#ff9a6a" stroke-width="5" opacity="0.62"/>
      <circle cx="0" cy="0" r="118" fill="none" stroke="#fff4c2" stroke-width="4" opacity="0.58"/>
      <path d="M0 -190 L34 -36 L194 0 L34 36 L0 192 L-34 36 L-194 0 L-34 -36 Z" fill="#ff9a6a" opacity="0.14" stroke="#fff4c2" stroke-width="4"/>
      <path d="M-118 16 C-42 -46 52 -46 126 16" stroke="#fff4c2" stroke-width="7" fill="none" opacity="0.76"/>
      <circle cx="0" cy="0" r="48" fill="none" stroke="#55d4c0" stroke-width="8" opacity="0.76"/>
    </g>
    <g transform="translate(90 124)" filter="url(#glow)" opacity="0.86">
      <path d="M62 0 H546 C492 58 492 112 548 174 H42 C94 112 98 58 62 0 Z" fill="#1b0d12" opacity="0.76" stroke="#ff9a6a" stroke-width="4"/>
      <path d="M116 58 H480 M98 100 H502 M140 138 H438" stroke="#fff4c2" stroke-width="4" opacity="0.56"/>
      <circle cx="504" cy="88" r="30" fill="none" stroke="#55d4c0" stroke-width="6"/>
    </g>
    <g filter="url(#glow)" stroke="url(#tail)" stroke-linecap="round" fill="none">
      <path d="M86 666 C212 584 314 664 446 584 C548 522 636 538 714 482" stroke-width="14" opacity="0.82"/>
      <path d="M118 744 C242 682 344 742 468 684 C564 638 632 646 710 606" stroke-width="8" opacity="0.78"/>
      <path d="M170 814 H608" stroke-width="5" opacity="0.72"/>
    </g>
    <ellipse cx="384" cy="912" rx="266" ry="60" fill="#000000" opacity="0.56" filter="url(#soft)"/>
  </svg>`;
}

function perihelionDancerOverlaySvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 768 1024">
    <defs>
      <radialGradient id="stageHalo" cx="50%" cy="25%" r="62%">
        <stop offset="0" stop-color="#eaffdf" stop-opacity="0.48"/>
        <stop offset="0.42" stop-color="#55d4c0" stop-opacity="0.26"/>
        <stop offset="1" stop-color="#061a18" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="ribbon" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stop-color="#eaffdf"/>
        <stop offset="0.44" stop-color="#55d4c0"/>
        <stop offset="1" stop-color="#ff9a6a"/>
      </linearGradient>
      <filter id="glow"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <filter id="soft"><feGaussianBlur stdDeviation="15"/></filter>
    </defs>
    <rect width="768" height="1024" fill="#061a18" opacity="0.4"/>
    <rect width="768" height="1024" fill="url(#stageHalo)"/>
    <g opacity="0.48" stroke="#eaffdf" stroke-width="2" fill="none">
      <path d="M52 220 C180 142 292 212 430 142 C560 76 650 96 742 48"/>
      <path d="M24 752 C162 658 296 748 438 668 C558 602 650 622 744 570"/>
      <path d="M118 880 H660"/>
    </g>
    <g transform="translate(384 246)" filter="url(#glow)">
      <circle cx="0" cy="0" r="188" fill="none" stroke="#55d4c0" stroke-width="5" opacity="0.56"/>
      <path d="M0 -188 C42 -92 116 -42 198 0 C112 38 42 92 0 188 C-42 92 -112 38 -198 0 C-116 -42 -42 -92 0 -188 Z" fill="#55d4c0" opacity="0.12" stroke="#eaffdf" stroke-width="4"/>
      <path d="M-138 28 C-64 -34 62 -34 138 28 M-104 82 C-36 34 36 34 104 82" stroke="#eaffdf" stroke-width="7" fill="none" opacity="0.74"/>
    </g>
    <g transform="translate(86 118)" filter="url(#glow)" opacity="0.84">
      <path d="M64 0 H544 C494 56 496 112 548 168 H42 C96 108 100 56 64 0 Z" fill="#061a18" opacity="0.72" stroke="#55d4c0" stroke-width="4"/>
      <path d="M126 58 C178 28 238 88 292 56 C352 22 414 76 472 48" stroke="#eaffdf" stroke-width="5" fill="none" opacity="0.6"/>
      <path d="M138 108 H448" stroke="#ff9a6a" stroke-width="4" opacity="0.64"/>
    </g>
    <g filter="url(#glow)" stroke="url(#ribbon)" stroke-linecap="round" fill="none">
      <path d="M94 620 C180 548 270 644 366 574 C456 508 564 556 676 488" stroke-width="15" opacity="0.82"/>
      <path d="M116 700 C236 644 334 704 456 646 C548 602 626 612 708 568" stroke-width="9" opacity="0.78"/>
      <path d="M160 786 C256 744 350 790 462 742 C560 700 632 704 704 666" stroke-width="6" opacity="0.78"/>
    </g>
    <g opacity="0.7">
      ${Array.from({ length: 34 }, (_, index) => {
        const x = 42 + ((index * 103 + 29) % 684);
        const y = 42 + ((index * 151 + 83) % 820);
        const r = 1.2 + (index % 4) * 0.55;
        return `<circle cx="${x}" cy="${y}" r="${r.toFixed(1)}" fill="#eaffdf" opacity="${(0.26 + (index % 5) * 0.06).toFixed(2)}"/>`;
      }).join("")}
    </g>
    <ellipse cx="384" cy="912" rx="260" ry="58" fill="#000000" opacity="0.54" filter="url(#soft)"/>
  </svg>`;
}

function cometSisterFinaleOverlaySvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 768 1024">
    <defs>
      <radialGradient id="sisterCore" cx="54%" cy="24%" r="64%">
        <stop offset="0" stop-color="#fff2c4" stop-opacity="0.56"/>
        <stop offset="0.38" stop-color="#ff7a55" stop-opacity="0.36"/>
        <stop offset="1" stop-color="#100713" stop-opacity="0.92"/>
      </radialGradient>
      <linearGradient id="tail" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stop-color="#58e6d2" stop-opacity="0.0"/>
        <stop offset="0.42" stop-color="#ffd66d" stop-opacity="0.48"/>
        <stop offset="1" stop-color="#ff4f6f" stop-opacity="0.22"/>
      </linearGradient>
    </defs>
    <rect width="768" height="1024" fill="url(#sisterCore)"/>
    <path d="M-80 178 C190 82 438 164 850 20" fill="none" stroke="url(#tail)" stroke-width="92" stroke-linecap="round"/>
    <path d="M70 820 C230 648 430 642 700 502" fill="none" stroke="#ffcc77" stroke-opacity=".28" stroke-width="26"/>
    <circle cx="584" cy="180" r="54" fill="#fff0b8" fill-opacity=".46"/>
    <circle cx="638" cy="130" r="16" fill="#65f5df" fill-opacity=".7"/>
    <circle cx="116" cy="244" r="12" fill="#ff8362" fill-opacity=".6"/>
    <path d="M104 706 C198 646 278 672 352 614 C442 542 520 548 646 468" fill="none" stroke="#57e2d2" stroke-opacity=".2" stroke-width="18"/>
    <rect x="28" y="28" width="712" height="968" rx="32" fill="none" stroke="#ffd27a" stroke-opacity=".18" stroke-width="4"/>
  </svg>`;
}

function drownedStarHeartOverlaySvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 768 1024">
    <defs>
      <radialGradient id="heartHalo" cx="50%" cy="28%" r="64%">
        <stop offset="0" stop-color="#ffffff" stop-opacity="0.52"/>
        <stop offset="0.38" stop-color="#8fd9ff" stop-opacity="0.3"/>
        <stop offset="1" stop-color="#03121d" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="dome" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stop-color="#effaff" stop-opacity="0.82"/>
        <stop offset="0.48" stop-color="#8fd9ff" stop-opacity="0.46"/>
        <stop offset="1" stop-color="#b487ff" stop-opacity="0.32"/>
      </linearGradient>
      <filter id="glow"><feGaussianBlur stdDeviation="7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <filter id="soft"><feGaussianBlur stdDeviation="16"/></filter>
    </defs>
    <rect width="768" height="1024" fill="#03121d" opacity="0.42"/>
    <rect width="768" height="1024" fill="url(#heartHalo)"/>
    <g opacity="0.44" stroke="#d9fbff" stroke-width="2" fill="none">
      <path d="M38 178 C166 106 286 168 412 104 C548 36 640 94 748 42"/>
      <path d="M26 344 C154 286 278 352 416 292 C554 232 650 274 744 220"/>
      <path d="M34 760 C174 682 302 762 448 690 C574 628 664 652 744 604"/>
      <path d="M96 886 C220 820 340 884 468 822 C584 768 666 792 724 742"/>
    </g>
    <g opacity="0.62">
      ${Array.from({ length: 54 }, (_, index) => {
        const x = 32 + ((index * 89 + 23) % 704);
        const y = 42 + ((index * 127 + 59) % 850);
        const r = 1.1 + (index % 5) * 0.55;
        return `<circle cx="${x}" cy="${y}" r="${r.toFixed(1)}" fill="#effaff" opacity="${(0.22 + (index % 6) * 0.055).toFixed(2)}"/>`;
      }).join("")}
    </g>
    <g transform="translate(384 274)" filter="url(#glow)">
      <circle cx="0" cy="0" r="206" fill="none" stroke="#d9fbff" stroke-width="5" opacity="0.55"/>
      <circle cx="0" cy="0" r="142" fill="none" stroke="#8fd9ff" stroke-width="4" opacity="0.66"/>
      <path d="M0 -204 C58 -96 130 -44 212 0 C126 42 58 100 0 206 C-58 100 -126 42 -212 0 C-130 -44 -58 -96 0 -204 Z" fill="#8fd9ff" opacity="0.13" stroke="#ffffff" stroke-width="4"/>
      <path d="M-92 -10 C-120 -86 -32 -132 0 -70 C32 -132 120 -86 92 -10 C72 48 18 86 0 110 C-18 86 -72 48 -92 -10 Z" fill="url(#dome)" opacity="0.88"/>
      <path d="M-146 64 C-78 18 78 18 146 64 M-118 120 C-46 84 46 84 118 120" stroke="#effaff" stroke-width="7" fill="none" opacity="0.74"/>
    </g>
    <g transform="translate(82 122)" filter="url(#glow)" opacity="0.82">
      <path d="M70 0 H548 C494 62 494 120 548 184 H48 C104 118 106 60 70 0 Z" fill="#03121d" opacity="0.78" stroke="#d9fbff" stroke-width="4"/>
      <path d="M130 62 H484 M112 108 H500 M146 146 H452" stroke="#effaff" stroke-width="4" opacity="0.5"/>
      <circle cx="532" cy="92" r="28" fill="none" stroke="#b487ff" stroke-width="5" opacity="0.72"/>
    </g>
    <g transform="translate(122 618)" filter="url(#glow)">
      <path d="M0 0 C116 -62 214 18 330 -42 C440 -98 524 -50 626 -102" stroke="#8fd9ff" stroke-width="13" fill="none" opacity="0.78"/>
      <path d="M42 80 C164 28 250 100 370 46 C476 -4 558 26 644 -30" stroke="#effaff" stroke-width="7" fill="none" opacity="0.72"/>
      <path d="M92 150 H560" stroke="#b487ff" stroke-width="5" opacity="0.68"/>
    </g>
    <ellipse cx="384" cy="912" rx="268" ry="62" fill="#000000" opacity="0.56" filter="url(#soft)"/>
  </svg>`;
}

function drownedStarHeartSvg() {
  return drownedStarHeartOverlaySvg();
}

function oxygenWardenOverlaySvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 768 1024">
    <defs>
      <radialGradient id="airHalo" cx="50%" cy="24%" r="62%">
        <stop offset="0" stop-color="#effaff" stop-opacity="0.46"/>
        <stop offset="0.48" stop-color="#9bd8ff" stop-opacity="0.25"/>
        <stop offset="1" stop-color="#05111c" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="tank" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stop-color="#e8fbff" stop-opacity="0.82"/>
        <stop offset="0.48" stop-color="#6ecbff" stop-opacity="0.48"/>
        <stop offset="1" stop-color="#071725" stop-opacity="0.9"/>
      </linearGradient>
      <filter id="glow"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <filter id="soft"><feGaussianBlur stdDeviation="14"/></filter>
    </defs>
    <rect width="768" height="1024" fill="#071725" opacity="0.36"/>
    <rect width="768" height="1024" fill="url(#airHalo)"/>
    <g opacity="0.44" stroke="#d9fbff" stroke-width="2" fill="none">
      <path d="M60 180 H706 M92 300 H674 M42 728 H724 M114 846 H650"/>
      <path d="M156 90 V920 M610 86 V918"/>
    </g>
    <g filter="url(#glow)" fill="none" stroke-linecap="round">
      <path d="M92 616 C188 552 284 628 374 574 C486 506 602 558 706 492" stroke="#d9fbff" stroke-width="8" opacity="0.72"/>
      <path d="M88 694 C204 640 318 710 430 642 C540 576 634 610 720 566" stroke="#9bd8ff" stroke-width="5" opacity="0.78"/>
    </g>
    <g transform="translate(384 214)" filter="url(#glow)">
      <circle cx="0" cy="0" r="170" fill="none" stroke="#d9fbff" stroke-width="5" opacity="0.55"/>
      <circle cx="0" cy="0" r="112" fill="none" stroke="#9bd8ff" stroke-width="4" opacity="0.62"/>
      <path d="M-102 -18 H102 M-70 -66 H70 M-70 34 H70" stroke="#effaff" stroke-width="6" opacity="0.62"/>
    </g>
    <g transform="translate(116 118)" filter="url(#glow)" opacity="0.84">
      <path d="M46 0 H504 C464 68 464 118 506 176 H42 C78 114 78 64 46 0 Z" fill="#071725" opacity="0.72" stroke="#d9fbff" stroke-width="4"/>
      <circle cx="140" cy="88" r="36" fill="none" stroke="#9bd8ff" stroke-width="6"/>
      <circle cx="250" cy="88" r="36" fill="none" stroke="#9bd8ff" stroke-width="6"/>
      <circle cx="360" cy="88" r="36" fill="none" stroke="#9bd8ff" stroke-width="6"/>
    </g>
    <g transform="translate(186 594)" filter="url(#glow)">
      <path d="M0 0 C86 -42 166 -34 248 -4 C342 30 420 -2 510 -48" stroke="url(#tank)" stroke-width="22" fill="none" opacity="0.75"/>
      <path d="M70 88 H430" stroke="#effaff" stroke-width="8" opacity="0.54"/>
      <path d="M44 126 H464" stroke="#9bd8ff" stroke-width="5" opacity="0.66"/>
    </g>
    <ellipse cx="384" cy="912" rx="260" ry="58" fill="#000000" opacity="0.54" filter="url(#soft)"/>
  </svg>`;
}

function echoReefSirenOverlaySvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 768 1024">
    <defs>
      <radialGradient id="reefHalo" cx="50%" cy="28%" r="62%">
        <stop offset="0" stop-color="#ffe7df" stop-opacity="0.44"/>
        <stop offset="0.4" stop-color="#ff7a7f" stop-opacity="0.24"/>
        <stop offset="1" stop-color="#1a0a17" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="coral" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stop-color="#ffcf8e"/>
        <stop offset="0.45" stop-color="#ff7a7f"/>
        <stop offset="1" stop-color="#b487ff"/>
      </linearGradient>
      <filter id="glow"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <filter id="soft"><feGaussianBlur stdDeviation="14"/></filter>
    </defs>
    <rect width="768" height="1024" fill="#1a0a17" opacity="0.38"/>
    <rect width="768" height="1024" fill="url(#reefHalo)"/>
    <g opacity="0.46" stroke="#ffd0c2" stroke-width="2" fill="none">
      <path d="M42 208 C176 120 286 204 418 138 C560 66 650 116 744 60"/>
      <path d="M24 754 C168 650 310 748 454 668 C574 602 660 632 744 584"/>
      <path d="M92 876 C224 820 326 870 466 806 C584 752 650 778 724 728"/>
    </g>
    <g transform="translate(384 236)" filter="url(#glow)">
      <circle cx="0" cy="0" r="186" fill="none" stroke="#ffcf8e" stroke-width="5" opacity="0.48"/>
      <path d="M0 -188 C44 -92 114 -42 196 0 C110 36 44 92 0 190 C-44 92 -110 36 -196 0 C-114 -42 -44 -92 0 -188 Z" fill="#ff7a7f" opacity="0.12" stroke="#ffe7df" stroke-width="4"/>
      <path d="M-132 24 C-50 -36 48 -36 132 24 M-112 74 C-34 18 34 18 112 74" stroke="#ffe7df" stroke-width="7" fill="none" opacity="0.7"/>
    </g>
    <g filter="url(#glow)" stroke="url(#coral)" stroke-linecap="round" fill="none">
      <path d="M110 654 C170 582 160 522 136 462 M148 620 C206 574 234 514 226 454 M620 660 C564 586 576 526 604 466 M586 628 C524 580 500 520 512 462" stroke-width="13" opacity="0.82"/>
      <path d="M94 734 C210 682 300 734 410 682 C514 632 610 648 702 604" stroke-width="8" opacity="0.72"/>
      <path d="M132 802 C246 754 352 810 470 748 C566 696 636 704 718 668" stroke-width="5" opacity="0.8"/>
    </g>
    <g transform="translate(86 118)" filter="url(#glow)" opacity="0.82">
      <path d="M64 0 H544 C494 56 496 112 548 168 H42 C96 108 100 56 64 0 Z" fill="#1a0a17" opacity="0.7" stroke="#ffcf8e" stroke-width="4"/>
      <path d="M126 62 C178 32 238 90 292 58 C352 24 414 78 472 50" stroke="#ffe7df" stroke-width="5" fill="none" opacity="0.58"/>
      <path d="M138 108 H448" stroke="#ff7a7f" stroke-width="4" opacity="0.62"/>
    </g>
    <ellipse cx="384" cy="912" rx="260" ry="58" fill="#000000" opacity="0.54" filter="url(#soft)"/>
  </svg>`;
}

function oxygenWardenSvg() {
  return oxygenWardenOverlaySvg();
}

function echoReefSirenSvg() {
  return echoReefSirenOverlaySvg();
}

function abyssScribeOverlaySvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 768 1024">
    <defs>
      <radialGradient id="deepHalo" cx="50%" cy="30%" r="62%">
        <stop offset="0" stop-color="#bff8ff" stop-opacity="0.44"/>
        <stop offset="0.38" stop-color="#3fb7ff" stop-opacity="0.22"/>
        <stop offset="1" stop-color="#0a2436" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="water" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stop-color="#04131d" stop-opacity="0.1"/>
        <stop offset="0.52" stop-color="#0b3952" stop-opacity="0.42"/>
        <stop offset="1" stop-color="#050915" stop-opacity="0.74"/>
      </linearGradient>
      <filter id="glow"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <filter id="soft"><feGaussianBlur stdDeviation="13"/></filter>
    </defs>
    <rect width="768" height="1024" fill="url(#water)"/>
    <rect width="768" height="1024" fill="url(#deepHalo)"/>
    <g opacity="0.42" stroke="#8be9ff" stroke-width="2" fill="none">
      <path d="M36 168 C162 110 280 160 404 104 C548 40 638 92 746 42"/>
      <path d="M18 346 C160 300 276 354 420 300 C548 252 650 282 750 238"/>
      <path d="M28 720 C184 642 302 718 454 654 C584 600 660 630 744 586"/>
      <path d="M76 844 C214 812 304 854 432 812 C552 774 650 790 736 752"/>
    </g>
    <g opacity="0.58">
      ${Array.from({ length: 46 }, (_, index) => {
        const x = 28 + ((index * 83 + 19) % 712);
        const y = 30 + ((index * 131 + 71) % 880);
        const r = 1 + (index % 5) * 0.62;
        return `<circle cx="${x}" cy="${y}" r="${r.toFixed(1)}" fill="#d9fbff" opacity="${(0.18 + (index % 6) * 0.05).toFixed(2)}"/>`;
      }).join("")}
    </g>
    <g filter="url(#glow)" opacity="0.84" stroke-linecap="round" fill="none">
      <path d="M102 236 C202 190 288 230 386 184 C514 126 612 160 694 116" stroke="#bff8ff" stroke-width="6"/>
      <path d="M92 782 C210 728 318 778 424 728 C536 676 632 696 704 660" stroke="#3fb7ff" stroke-width="8"/>
      <path d="M150 626 C244 586 322 634 418 590 C510 548 596 560 666 530" stroke="#b487ff" stroke-width="5" opacity="0.68"/>
    </g>
    <g transform="translate(384 250)" opacity="0.8" filter="url(#glow)">
      <circle cx="0" cy="0" r="186" fill="none" stroke="#8be9ff" stroke-width="5" opacity="0.42"/>
      <circle cx="0" cy="0" r="126" fill="none" stroke="#e7fdff" stroke-width="3" opacity="0.5"/>
      <path d="M0 -184 C42 -92 110 -42 190 0 C106 34 42 92 0 188 C-42 92 -106 34 -190 0 C-110 -42 -42 -92 0 -184 Z" fill="#3fb7ff" opacity="0.09" stroke="#d9fbff" stroke-width="3"/>
    </g>
    <g transform="translate(118 128)" opacity="0.78" filter="url(#glow)">
      <path d="M48 0 H484 C430 52 418 108 462 156 H24 C70 102 82 52 48 0 Z" fill="#06131c" opacity="0.72" stroke="#8be9ff" stroke-width="4"/>
      <path d="M92 38 H416 M82 78 H430 M104 116 H386" stroke="#d9fbff" stroke-width="3" opacity="0.5"/>
    </g>
    <g transform="translate(190 575)" filter="url(#glow)">
      <path d="M0 0 C86 -42 194 -34 304 6" stroke="#d9fbff" stroke-width="9" fill="none" opacity="0.78"/>
      <path d="M278 -20 L392 -82 L374 36 Z" fill="#d9fbff" opacity="0.62"/>
      <circle cx="396" cy="-84" r="12" fill="#b487ff"/>
    </g>
    <ellipse cx="384" cy="910" rx="254" ry="58" fill="#000000" opacity="0.54" filter="url(#soft)"/>
  </svg>`;
}

function abyssScribeSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 768 1024" role="img" aria-label="Abyss Scribe enemy">
    <defs>
      <linearGradient id="bg" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stop-color="#04131d"/>
        <stop offset="0.5" stop-color="#0d3d58"/>
        <stop offset="1" stop-color="#060815"/>
      </linearGradient>
      <radialGradient id="halo" cx="50%" cy="27%" r="60%">
        <stop offset="0" stop-color="#d9fbff" stop-opacity="0.52"/>
        <stop offset="0.38" stop-color="#3fb7ff" stop-opacity="0.28"/>
        <stop offset="1" stop-color="#3fb7ff" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="robe" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stop-color="#2a7893"/>
        <stop offset="0.46" stop-color="#101824"/>
        <stop offset="1" stop-color="#22163b"/>
      </linearGradient>
      <filter id="glow"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <filter id="soft"><feGaussianBlur stdDeviation="12"/></filter>
    </defs>
    <rect width="768" height="1024" fill="url(#bg)"/>
    <rect width="768" height="1024" fill="url(#halo)"/>
    <g opacity="0.4" stroke="#8be9ff" stroke-width="2" fill="none">
      <path d="M36 168 C162 110 280 160 404 104 C548 40 638 92 746 42"/>
      <path d="M18 346 C160 300 276 354 420 300 C548 252 650 282 750 238"/>
      <path d="M28 720 C184 642 302 718 454 654 C584 600 660 630 744 586"/>
    </g>
    <ellipse cx="384" cy="908" rx="250" ry="58" fill="#000000" opacity="0.5" filter="url(#soft)"/>
    <g transform="translate(384 520)">
      <path d="M-170 210 C-212 334 -226 450 -246 616 H246 C226 450 212 334 170 210 C92 260 -94 260 -170 210 Z" fill="url(#robe)"/>
      <path d="M-118 288 L-44 214 L0 330 L54 214 L128 288" fill="none" stroke="#d9fbff" stroke-width="13" stroke-linecap="round"/>
      <path d="M-126 -120 C-188 -16 -180 118 -126 206 C-70 258 66 252 124 200 C188 122 178 -28 118 -120 C70 -188 -70 -188 -126 -120 Z" fill="#101824"/>
      <path d="M-98 -78 C-128 10 -112 132 -52 188 C-8 226 64 214 104 166 C150 108 140 -18 96 -80 C36 -44 -28 -44 -98 -78 Z" fill="#e7bfa8"/>
      <path d="M-128 -92 C-80 -178 54 -184 126 -92 C164 -40 154 34 134 82 C86 34 18 10 -72 -2 C-100 -28 -120 -58 -128 -92 Z" fill="#0a1420"/>
      <path d="M-138 -44 C-212 62 -196 190 -134 282 C-122 160 -100 66 -54 -2 Z" fill="#0a1420"/>
      <path d="M126 -50 C208 56 196 190 134 284 C130 160 104 66 52 -2 Z" fill="#0a1420"/>
      <ellipse cx="-56" cy="78" rx="13" ry="18" fill="#3fb7ff"/>
      <ellipse cx="76" cy="78" rx="13" ry="18" fill="#d9fbff"/>
      <path d="M-90 54 C-60 38 -34 40 -14 58 M30 58 C60 40 88 40 112 56" fill="none" stroke="#201719" stroke-width="8" stroke-linecap="round"/>
      <path d="M-30 158 C8 180 40 176 66 154" fill="none" stroke="#945463" stroke-width="7" stroke-linecap="round"/>
      <g filter="url(#glow)" fill="none" stroke-linecap="round">
        <path d="M-278 76 C-160 30 -88 90 8 52 C104 14 174 -14 286 44" stroke="#8be9ff" stroke-width="8"/>
        <path d="M-264 142 C-124 92 -58 158 36 114 C132 70 196 52 282 92" stroke="#d9fbff" stroke-width="5" opacity="0.82"/>
        <path d="M-246 206 C-128 174 -36 226 62 182 C154 144 218 134 272 160" stroke="#b487ff" stroke-width="6" opacity="0.72"/>
      </g>
      <g transform="translate(0 -162)" opacity="0.84">
        <circle cx="0" cy="0" r="188" fill="none" stroke="#8be9ff" stroke-width="5" opacity="0.44"/>
        <circle cx="0" cy="0" r="126" fill="none" stroke="#d9fbff" stroke-width="3" opacity="0.5"/>
        <path d="M0 -184 C42 -92 110 -42 190 0 C106 34 42 92 0 188 C-42 92 -106 34 -190 0 C-110 -42 -42 -92 0 -184 Z" fill="#3fb7ff" opacity="0.1" stroke="#d9fbff" stroke-width="3"/>
      </g>
    </g>
    <g transform="translate(102 112)" opacity="0.76" filter="url(#glow)">
      <path d="M58 0 H492 C432 56 426 110 468 160 H22 C70 106 84 52 58 0 Z" fill="#06131c" opacity="0.7" stroke="#8be9ff" stroke-width="4"/>
      <path d="M112 42 H424 M90 82 H448 M124 122 H394" stroke="#d9fbff" stroke-width="3" opacity="0.5"/>
    </g>
  </svg>`;
}

function skyRailwayArbiterOverlaySvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 768 1024">
    <defs>
      <radialGradient id="vignette" cx="50%" cy="42%" r="74%">
        <stop offset="0" stop-color="#000000" stop-opacity="0"/>
        <stop offset="0.58" stop-color="#000000" stop-opacity="0.08"/>
        <stop offset="1" stop-color="#000000" stop-opacity="0.7"/>
      </radialGradient>
      <radialGradient id="halo" cx="50%" cy="23%" r="54%">
        <stop offset="0" stop-color="#fff4c2" stop-opacity="0.38"/>
        <stop offset="0.44" stop-color="#75e4ff" stop-opacity="0.18"/>
        <stop offset="1" stop-color="#75e4ff" stop-opacity="0"/>
      </radialGradient>
      <filter id="glow"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <filter id="soft"><feGaussianBlur stdDeviation="12"/></filter>
    </defs>
    <rect width="768" height="1024" fill="#06131c" opacity="0.18"/>
    <rect width="768" height="1024" fill="url(#halo)"/>
    <rect width="768" height="1024" fill="url(#vignette)"/>
    <g opacity="0.45" stroke="#75e4ff" stroke-width="2" fill="none">
      <path d="M44 250 C206 168 334 214 504 132 C614 78 696 92 760 54"/>
      <path d="M16 702 C166 622 304 658 456 602 C586 554 672 574 754 520"/>
      <path d="M112 170 L188 244 L278 182 L372 270 L492 168 L628 242"/>
      <path d="M94 850 L676 850"/>
    </g>
    <g opacity="0.62">
      ${Array.from({ length: 36 }, (_, index) => {
        const x = 34 + ((index * 91 + 17) % 700);
        const y = 44 + ((index * 137 + 43) % 850);
        const r = 1.1 + (index % 4) * 0.55;
        return `<circle cx="${x}" cy="${y}" r="${r.toFixed(1)}" fill="#fff8d8" opacity="${(0.32 + (index % 5) * 0.08).toFixed(2)}"/>`;
      }).join("")}
    </g>
    <ellipse cx="384" cy="902" rx="250" ry="56" fill="#000000" opacity="0.54" filter="url(#soft)"/>
    <g filter="url(#glow)" fill="none" stroke-linecap="round">
      <path d="M74 586 C206 540 308 592 430 548 C548 506 626 520 684 570" stroke="#75e4ff" stroke-width="9" opacity="0.9"/>
      <path d="M104 646 C244 598 346 654 472 612 C568 580 622 590 670 646" stroke="#fff4c2" stroke-width="6" opacity="0.82"/>
      <path d="M128 710 C258 686 360 728 482 698 C574 676 622 680 654 708" stroke="#a889ff" stroke-width="7" opacity="0.74"/>
    </g>
    <g transform="translate(384 210)" opacity="0.84">
      <circle cx="0" cy="0" r="190" fill="none" stroke="#75e4ff" stroke-width="5" opacity="0.46"/>
      <circle cx="0" cy="0" r="128" fill="none" stroke="#fff4c2" stroke-width="3" opacity="0.5"/>
      <path d="M0 -184 L28 -34 L178 0 L28 34 L0 184 L-28 34 L-178 0 L-28 -34 Z" fill="#75e4ff" opacity="0.08" stroke="#fff4c2" stroke-width="3"/>
    </g>
    <g transform="translate(164 104)" filter="url(#glow)">
      <path d="M88 0 H352 L318 58 H122 Z" fill="#07111a" opacity="0.76" stroke="#fff4c2" stroke-width="4"/>
      <path d="M154 58 H286 L308 98 H132 Z" fill="#102734" opacity="0.76" stroke="#75e4ff" stroke-width="3"/>
    </g>
    <g transform="translate(70 820)" opacity="0.92">
      <path d="M0 0 C160 -36 284 18 430 -18 C532 -44 596 -26 628 -6 L628 80 L0 80 Z" fill="#080b10" opacity="0.66"/>
      <path d="M0 28 L628 28" stroke="#75e4ff" stroke-width="4" opacity="0.55"/>
    </g>
  </svg>`;
}

function skyRailwayArbiterSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 768 1024" role="img" aria-label="Sky Railway Arbiter boss">
    <defs>
      <linearGradient id="bg" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stop-color="#06131c"/>
        <stop offset="0.48" stop-color="#102734"/>
        <stop offset="1" stop-color="#08090f"/>
      </linearGradient>
      <radialGradient id="halo" cx="50%" cy="27%" r="58%">
        <stop offset="0" stop-color="#fff4c2" stop-opacity="0.5"/>
        <stop offset="0.38" stop-color="#75e4ff" stop-opacity="0.26"/>
        <stop offset="1" stop-color="#75e4ff" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="uniform" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stop-color="#1e4856"/>
        <stop offset="0.42" stop-color="#111821"/>
        <stop offset="1" stop-color="#2c1f46"/>
      </linearGradient>
      <filter id="glow"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <filter id="soft"><feGaussianBlur stdDeviation="12"/></filter>
    </defs>
    <rect width="768" height="1024" fill="url(#bg)"/>
    <rect width="768" height="1024" fill="url(#halo)"/>
    <g opacity="0.34" stroke="#75e4ff" stroke-width="2" fill="none">
      <path d="M44 250 C206 168 334 214 504 132 C614 78 696 92 760 54"/>
      <path d="M16 702 C166 622 304 658 456 602 C586 554 672 574 754 520"/>
      <path d="M112 170 L188 244 L278 182 L372 270 L492 168 L628 242"/>
      <path d="M94 822 L676 822"/>
    </g>
    <g opacity="0.72">
      ${Array.from({ length: 34 }, (_, index) => {
        const x = 42 + ((index * 91 + 17) % 684);
        const y = 48 + ((index * 137 + 43) % 820);
        const r = 1.2 + (index % 4) * 0.55;
        return `<circle cx="${x}" cy="${y}" r="${r.toFixed(1)}" fill="#fff8d8" opacity="${(0.32 + (index % 5) * 0.08).toFixed(2)}"/>`;
      }).join("")}
    </g>
    <ellipse cx="384" cy="898" rx="236" ry="52" fill="#000000" opacity="0.5" filter="url(#soft)"/>
    <g transform="translate(384 532)">
      <path d="M-180 188 C-214 300 -232 420 -252 590 L252 590 C230 420 210 300 178 188 C96 236 -92 238 -180 188 Z" fill="url(#uniform)"/>
      <path d="M-148 250 L-60 184 L0 286 L68 184 L154 250" fill="none" stroke="#fff4c2" stroke-width="14" stroke-linecap="round"/>
      <path d="M-178 152 C-136 216 -64 246 0 246 C68 246 138 214 178 152" fill="none" stroke="#75e4ff" stroke-width="6" opacity="0.78"/>
      <path d="M-120 -168 C-180 -76 -178 88 -120 172 C-70 228 58 228 112 170 C178 94 174 -74 118 -168 C70 -226 -72 -226 -120 -168 Z" fill="#13202c"/>
      <path d="M-96 -118 C-126 -38 -112 90 -58 148 C-14 190 66 178 104 130 C146 74 140 -42 102 -118 C34 -82 -26 -86 -96 -118 Z" fill="#f1c2a8"/>
      <path d="M-126 -128 C-68 -222 64 -226 126 -118 C164 -58 150 14 128 62 C70 18 10 -6 -68 -18 C-98 -40 -116 -74 -126 -128 Z" fill="#0f1a25"/>
      <path d="M-132 -90 C-210 22 -198 166 -132 258 C-120 142 -104 42 -52 -14 Z" fill="#0f1a25"/>
      <path d="M124 -96 C214 18 202 166 126 260 C124 142 100 42 48 -14 Z" fill="#0f1a25"/>
      <path d="M-96 54 C-64 38 -36 40 -14 58 M28 58 C58 40 92 40 116 56" fill="none" stroke="#23191d" stroke-width="8" stroke-linecap="round"/>
      <ellipse cx="-54" cy="78" rx="12" ry="18" fill="#75e4ff"/>
      <ellipse cx="76" cy="78" rx="12" ry="18" fill="#fff4c2"/>
      <path d="M-32 158 C4 176 36 174 62 154" fill="none" stroke="#945463" stroke-width="7" stroke-linecap="round"/>
      <path d="M-208 -26 L-48 -78 M208 -26 L48 -78" stroke="#fff4c2" stroke-width="9" stroke-linecap="round" filter="url(#glow)"/>
      <path d="M-238 314 C-98 252 98 252 238 314" fill="none" stroke="#75e4ff" stroke-width="5" opacity="0.52"/>
      <g filter="url(#glow)" fill="none" stroke-linecap="round">
        <path d="M-294 54 C-172 16 -106 78 -16 48 C78 18 140 -18 294 40" stroke="#75e4ff" stroke-width="8"/>
        <path d="M-280 114 C-136 74 -68 138 20 104 C108 70 174 38 286 86" stroke="#fff4c2" stroke-width="5" opacity="0.82"/>
        <path d="M-256 176 C-130 154 -58 200 44 164 C140 130 206 116 270 148" stroke="#a889ff" stroke-width="6" opacity="0.72"/>
      </g>
      <g transform="translate(0 -160)" opacity="0.82">
        <circle cx="0" cy="0" r="192" fill="none" stroke="#75e4ff" stroke-width="5" opacity="0.42"/>
        <circle cx="0" cy="0" r="132" fill="none" stroke="#fff4c2" stroke-width="3" opacity="0.46"/>
        <path d="M0 -188 L28 -34 L182 0 L28 34 L0 188 L-28 34 L-182 0 L-28 -34 Z" fill="#75e4ff" opacity="0.1" stroke="#fff4c2" stroke-width="3"/>
      </g>
    </g>
    <g transform="translate(70 820)" opacity="0.9">
      <path d="M0 0 C160 -36 284 18 430 -18 C532 -44 596 -26 628 -6 L628 80 L0 80 Z" fill="#080b10" opacity="0.66"/>
      <path d="M0 28 L628 28" stroke="#75e4ff" stroke-width="4" opacity="0.52"/>
    </g>
  </svg>`;
}

function cometEdgeBackgroundSvg() {
  const shards = Array.from({ length: 44 }, (_, index) => {
    const x = 70 + ((index * 163 + 41) % 1780);
    const y = 60 + ((index * 97 + 73) % 680);
    const r = 2 + (index % 5) * 1.2;
    const opacity = 0.25 + (index % 6) * 0.06;
    return `<circle cx="${x}" cy="${y}" r="${r.toFixed(1)}" fill="#fff4c2" opacity="${opacity.toFixed(2)}"/>`;
  }).join("");
  const meteors = Array.from({ length: 18 }, (_, index) => {
    const x = 120 + ((index * 211 + 57) % 1660);
    const y = 90 + ((index * 131 + 33) % 520);
    const length = 80 + (index % 4) * 34;
    return `<path d="M${x} ${y} l${length} ${Math.round(length * 0.28)}" stroke="#ff9a6a" stroke-width="${3 + (index % 3)}" opacity="${(0.22 + (index % 5) * 0.07).toFixed(2)}" stroke-linecap="round"/>`;
  }).join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" role="img" aria-label="Comet Edge background">
    <defs>
      <linearGradient id="sky" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stop-color="#07121c"/>
        <stop offset="0.42" stop-color="#102c35"/>
        <stop offset="0.7" stop-color="#1c1720"/>
        <stop offset="1" stop-color="#080910"/>
      </linearGradient>
      <radialGradient id="comet" cx="76%" cy="18%" r="58%">
        <stop offset="0" stop-color="#fff4c2" stop-opacity="0.68"/>
        <stop offset="0.22" stop-color="#ff9a6a" stop-opacity="0.44"/>
        <stop offset="0.48" stop-color="#55d4c0" stop-opacity="0.2"/>
        <stop offset="1" stop-color="#07121c" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="tail" x1="0.14" x2="1" y1="0.54" y2="0.08">
        <stop offset="0" stop-color="#55d4c0" stop-opacity="0"/>
        <stop offset="0.4" stop-color="#55d4c0" stop-opacity="0.26"/>
        <stop offset="0.72" stop-color="#ff9a6a" stop-opacity="0.44"/>
        <stop offset="1" stop-color="#fff4c2" stop-opacity="0.58"/>
      </linearGradient>
      <linearGradient id="platform" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stop-color="#263642"/>
        <stop offset="0.55" stop-color="#121820"/>
        <stop offset="1" stop-color="#07090e"/>
      </linearGradient>
      <filter id="glow"><feGaussianBlur stdDeviation="10" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <filter id="soft"><feGaussianBlur stdDeviation="28"/></filter>
    </defs>
    <rect width="1920" height="1080" fill="url(#sky)"/>
    <rect width="1920" height="1080" fill="url(#comet)"/>
    <path d="M-120 700 C380 500 690 430 1110 260 C1390 148 1640 74 2040 -60" stroke="url(#tail)" stroke-width="210" opacity="0.54" fill="none" filter="url(#soft)"/>
    <path d="M-80 760 C420 560 760 468 1140 304 C1420 184 1644 104 1980 -24" stroke="#55d4c0" stroke-width="18" opacity="0.32" fill="none" filter="url(#glow)"/>
    ${meteors}
    ${shards}
    <g opacity="0.34" stroke="#55d4c0" stroke-width="3" fill="none">
      <path d="M70 520 C330 450 510 512 746 438 C940 378 1070 420 1286 348 C1520 270 1660 298 1888 226"/>
      <path d="M34 644 C310 580 520 642 776 570 C990 510 1130 548 1352 490 C1580 430 1700 440 1900 382"/>
      <path d="M150 874 H1770"/>
    </g>
    <g opacity="0.52" filter="url(#glow)">
      <path d="M230 720 C430 650 626 706 814 648 C1002 590 1178 618 1378 548 C1538 492 1690 500 1834 452" stroke="#ff9a6a" stroke-width="12" fill="none" stroke-linecap="round"/>
      <path d="M300 802 C520 748 710 802 918 748 C1104 700 1266 716 1452 654 C1608 602 1732 610 1848 574" stroke="#fff4c2" stroke-width="6" fill="none" stroke-linecap="round" opacity="0.7"/>
    </g>
    <g transform="translate(0 730)">
      <path d="M160 168 C460 92 686 138 914 74 C1186 -2 1420 28 1760 118 L1870 286 H50 Z" fill="url(#platform)" opacity="0.96"/>
      <path d="M160 168 C460 92 686 138 914 74 C1186 -2 1420 28 1760 118" stroke="#fff4c2" stroke-width="6" opacity="0.52" fill="none"/>
      <path d="M230 198 H1690 M310 244 H1598 M408 292 H1490" stroke="#55d4c0" stroke-width="3" opacity="0.3"/>
      <path d="M484 112 L392 270 M728 88 L660 280 M1136 58 L1218 286 M1468 92 L1570 278" stroke="#ff9a6a" stroke-width="4" opacity="0.26"/>
    </g>
    <g opacity="0.42">
      <path d="M118 826 V546 M286 804 V494 M1644 812 V500 M1796 850 V568" stroke="#fff4c2" stroke-width="5"/>
      <path d="M78 550 H344 M1580 508 H1866" stroke="#55d4c0" stroke-width="4"/>
      <circle cx="286" cy="494" r="12" fill="#ff9a6a" filter="url(#glow)"/>
      <circle cx="1644" cy="500" r="12" fill="#55d4c0" filter="url(#glow)"/>
    </g>
    <g opacity="0.24">
      <path d="M0 960 C280 910 520 970 780 930 C1080 884 1320 920 1600 880 C1740 860 1840 866 1920 850 V1080 H0 Z" fill="#000000"/>
    </g>
    <rect width="1920" height="1080" fill="none" stroke="#fff4c2" stroke-opacity="0.05" stroke-width="2"/>
  </svg>`;
}

function heroinePortraitSvg(heroine, index) {
  const side = index % 2 === 0 ? -1 : 1;
  const accent = heroine.accent;
  const halo = heroine.mood;
  const hair = heroine.hair;
  const skin = heroine.skin;
  const eye = heroine.rarity === "UR" ? "#f6fbff" : accent;
  const accessory = accessorySvg(heroine.archetype, accent, halo, side);
  const stars = Array.from({ length: 24 }, (_, starIndex) => {
    const x = 46 + ((starIndex * 79 + index * 31) % 668);
    const y = 54 + ((starIndex * 113 + index * 47) % 720);
    const radius = 1.3 + ((starIndex + index) % 4) * 0.45;
    const opacity = 0.36 + ((starIndex + index) % 5) * 0.08;
    return `<circle cx="${x}" cy="${y}" r="${radius.toFixed(2)}" fill="#fff8d8" opacity="${opacity.toFixed(2)}"/>`;
  }).join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 768 1024" role="img" aria-label="${heroine.name} portrait">
    <defs>
      <linearGradient id="bg" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stop-color="#111820"/>
        <stop offset="0.42" stop-color="${mixHex(accent, "#101317", 0.26)}"/>
        <stop offset="1" stop-color="#0b0d12"/>
      </linearGradient>
      <radialGradient id="halo" cx="52%" cy="28%" r="55%">
        <stop offset="0" stop-color="${halo}" stop-opacity="0.62"/>
        <stop offset="0.38" stop-color="${accent}" stop-opacity="0.24"/>
        <stop offset="1" stop-color="${accent}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="costume" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stop-color="${mixHex(accent, "#ffffff", 0.22)}"/>
        <stop offset="0.52" stop-color="#1a222c"/>
        <stop offset="1" stop-color="${mixHex(accent, "#07090c", 0.4)}"/>
      </linearGradient>
      <linearGradient id="foil" x1="0" x2="1">
        <stop offset="0" stop-color="${accent}" stop-opacity="0"/>
        <stop offset="0.52" stop-color="#ffffff" stop-opacity="0.42"/>
        <stop offset="1" stop-color="${accent}" stop-opacity="0"/>
      </linearGradient>
      <filter id="blur"><feGaussianBlur stdDeviation="10"/></filter>
      <filter id="glow"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>
    <rect width="768" height="1024" fill="url(#bg)"/>
    <rect width="768" height="1024" fill="url(#halo)"/>
    <path d="M0 712 C168 652 270 716 416 662 C552 612 648 642 768 588 L768 1024 L0 1024 Z" fill="#070a0d" opacity="0.56"/>
    <g opacity="0.62">${stars}</g>
    <g opacity="0.38" fill="none" stroke="${accent}" stroke-width="2">
      <path d="M84 202 L162 148 L238 214 L328 146 L430 228 L536 164 L658 232"/>
      <path d="M82 794 C204 724 286 806 424 748 C548 696 630 742 718 698"/>
    </g>
    <g transform="translate(${384 + side * 8} 512)">
      <ellipse cx="0" cy="404" rx="244" ry="48" fill="#000000" opacity="0.46" filter="url(#blur)"/>
      <path d="M-166 236 C-204 330 -222 444 -238 614 L238 614 C218 440 202 326 164 236 C98 276 -92 276 -166 236 Z" fill="url(#costume)"/>
      <path d="M-100 270 C-36 314 46 314 106 270 L140 614 L-136 614 Z" fill="#111821" opacity="0.68"/>
      <path d="M-138 360 L-52 292 L0 378 L58 292 L150 364" fill="none" stroke="${accent}" stroke-width="13" stroke-linecap="round" opacity="0.86"/>
      <path d="M-204 250 C-146 304 -78 322 0 322 C78 322 154 302 204 250" fill="none" stroke="${halo}" stroke-width="5" opacity="0.65"/>
      <circle cx="-130" cy="250" r="24" fill="${accent}" opacity="0.28"/>
      <circle cx="132" cy="250" r="24" fill="${accent}" opacity="0.28"/>
      <path d="M-134 -86 C-174 14 -172 124 -146 230 C-90 254 -24 260 40 246 C106 232 152 190 170 114 C194 14 152 -98 52 -128 C-36 -154 -104 -136 -134 -86 Z" fill="${hair}"/>
      <path d="M-104 -52 C-138 46 -126 166 -72 230 C-22 270 64 258 110 206 C162 144 156 30 114 -54 C56 -18 0 -22 -104 -52 Z" fill="${skin}"/>
      <path d="M-134 -68 C-96 -160 36 -184 108 -92 C154 -34 160 34 136 100 C94 54 56 20 -14 4 C-58 -6 -92 -28 -134 -68 Z" fill="${hair}"/>
      <path d="M-146 -30 C-210 74 -190 184 -142 260 C-118 174 -112 82 -70 8 Z" fill="${hair}"/>
      <path d="M130 -42 C202 58 188 178 134 258 C128 162 102 78 62 10 Z" fill="${hair}"/>
      <path d="M-110 76 C-78 60 -48 60 -20 78" fill="none" stroke="#291e20" stroke-width="8" stroke-linecap="round"/>
      <path d="M28 78 C58 60 90 60 116 76" fill="none" stroke="#291e20" stroke-width="8" stroke-linecap="round"/>
      <ellipse cx="-62" cy="98" rx="13" ry="18" fill="${eye}"/>
      <ellipse cx="72" cy="98" rx="13" ry="18" fill="${eye}"/>
      <circle cx="-58" cy="92" r="4" fill="#ffffff"/>
      <circle cx="76" cy="92" r="4" fill="#ffffff"/>
      <path d="M0 98 C-6 128 -8 146 6 158" fill="none" stroke="${mixHex(skin, "#9b5f56", 0.35)}" stroke-width="5" stroke-linecap="round"/>
      <path d="M-42 190 C-8 212 30 210 58 188" fill="none" stroke="#9e5262" stroke-width="7" stroke-linecap="round"/>
      <path d="M-94 224 C-66 272 82 276 112 222 C72 246 -46 248 -94 224 Z" fill="#f6d1b7" opacity="0.56"/>
      <path d="M-204 168 C-232 266 -238 364 -224 490" fill="none" stroke="${accent}" stroke-width="7" opacity="0.28"/>
      <path d="M214 166 C246 266 250 364 232 490" fill="none" stroke="${accent}" stroke-width="7" opacity="0.28"/>
      ${accessory}
      <rect x="-276" y="-248" width="552" height="792" rx="36" fill="url(#foil)" opacity="0.14" transform="rotate(-14)"/>
    </g>
    <g transform="translate(54 884)">
      <rect width="660" height="74" rx="18" fill="#070a0d" opacity="0.56"/>
      <text x="28" y="47" font-family="Segoe UI, Arial, sans-serif" font-size="36" font-weight="900" fill="#fff8d8">${heroine.name}</text>
      <text x="548" y="47" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="32" font-weight="900" fill="${accent}">${heroine.rarity}</text>
    </g>
  </svg>`;
}

function accessorySvg(archetype, accent, halo, side) {
  const mirrored = side < 0 ? -1 : 1;
  const transform = `scale(${mirrored} 1)`;
  const common = `stroke="${accent}" stroke-linecap="round" stroke-linejoin="round" filter="url(#glow)"`;
  switch (archetype) {
    case "duelist":
      return `<g transform="${transform} translate(128 -16)" ${common} fill="none" stroke-width="8"><path d="M0 0 L118 -126"/><path d="M102 -134 L140 -118 L126 -82"/><path d="M30 -30 L66 10"/></g>`;
    case "archive":
      return `<g transform="${transform} translate(132 2)" ${common} fill="none" stroke-width="6"><rect x="-4" y="-86" width="92" height="132" rx="10"/><path d="M16 -54 L68 -70"/><path d="M16 -20 L68 -36"/><path d="M16 14 L62 0"/></g>`;
    case "shield":
      return `<g transform="${transform} translate(126 16)" ${common} fill="${halo}" fill-opacity="0.08" stroke-width="7"><path d="M58 -110 L132 -70 L118 30 L58 84 L-2 30 L-16 -70 Z"/></g>`;
    case "stage":
      return `<g transform="${transform} translate(130 10)" ${common} fill="none" stroke-width="7"><path d="M8 -90 C74 -130 128 -78 98 -18 C76 26 20 22 4 68"/><path d="M30 -44 L118 -74"/></g>`;
    case "healer":
      return `<g transform="${transform} translate(124 12)" ${common} fill="none" stroke-width="7"><path d="M50 -96 C20 -60 20 -20 50 22 C82 -20 82 -60 50 -96 Z"/><path d="M50 22 L50 88"/><path d="M16 54 C44 38 74 38 104 54"/></g>`;
    case "flame":
      return `<g transform="${transform} translate(130 2)" ${common} fill="${halo}" fill-opacity="0.11" stroke-width="6"><path d="M62 -112 C118 -44 86 30 42 72 C56 20 4 -8 36 -56 C14 -44 6 -22 6 10 C-24 -50 18 -78 62 -112 Z"/></g>`;
    case "drone":
      return `<g transform="${transform} translate(120 -28)" ${common} fill="none" stroke-width="6"><circle cx="40" cy="-54" r="32"/><path d="M40 -86 L40 -128"/><path d="M8 -54 L-34 -54"/><path d="M72 -54 L114 -54"/><circle cx="40" cy="-54" r="8" fill="${halo}" stroke="none"/></g>`;
    case "mirror":
      return `<g transform="${transform} translate(126 0)" ${common} fill="${halo}" fill-opacity="0.06" stroke-width="7"><path d="M54 -126 L122 -62 L102 46 L42 108 L-20 44 L0 -64 Z"/><path d="M18 -50 L92 24"/></g>`;
    case "storm":
      return `<g transform="${transform} translate(132 -10)" ${common} fill="${halo}" fill-opacity="0.1" stroke-width="7"><path d="M70 -126 L6 -20 L56 -20 L24 94 L116 -44 L66 -44 Z"/></g>`;
    case "herb":
      return `<g transform="${transform} translate(126 12)" ${common} fill="none" stroke-width="7"><path d="M44 86 C34 0 54 -64 112 -110"/><path d="M52 -38 C6 -62 -18 -28 14 6 C42 2 56 -14 52 -38 Z"/><path d="M76 -78 C34 -104 12 -76 38 -44 C62 -44 78 -56 76 -78 Z"/></g>`;
    case "watch":
      return `<g transform="${transform} translate(126 0)" ${common} fill="none" stroke-width="7"><path d="M8 -84 L114 -84 L96 88 L26 88 Z"/><path d="M28 -50 L94 -50"/><path d="M38 -8 L84 -8"/><path d="M46 34 L76 34"/></g>`;
    case "void":
    default:
      return `<g transform="${transform} translate(126 0)" ${common} fill="none" stroke-width="7"><path d="M54 -126 L70 -34 L156 -20 L76 18 L54 108 L32 18 L-48 -20 L38 -34 Z"/><circle cx="54" cy="-8" r="28" fill="${halo}" fill-opacity="0.12"/></g>`;
  }
}

function mixHex(a, b, amount) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const mixed = ca.map((value, index) => Math.round(value * (1 - amount) + cb[index] * amount));
  return `#${mixed.map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}

function hexToRgb(hex) {
  const clean = hex.replace("#", "");
  return [0, 2, 4].map((offset) => parseInt(clean.slice(offset, offset + 2), 16));
}

async function renderCover(input, output, width, height, includeLogo, options = {}) {
  const composites = [
    {
      input: Buffer.from(vignetteSvg(width, height)),
      left: 0,
      top: 0
    }
  ];

  if (includeLogo) {
    composites.push({
      input: Buffer.from(logoSvg(width, height, options)),
      left: 0,
      top: 0
    });
  } else if (options.icon) {
    composites.push({
      input: Buffer.from(iconMarkSvg(width, height)),
      left: 0,
      top: 0
    });
  }

  await sharp(input)
    .resize(width, height, { fit: "cover", position: options.vertical ? "center" : "centre" })
    .composite(composites)
    .png()
    .toFile(output);
}

function logoSvg(width, height, options) {
  const fontSize = Math.round(options.compact ? height * 0.22 : Math.min(width * 0.086, height * 0.18));
  const subSize = Math.round(fontSize * 0.28);
  const x = Math.round(width * (options.vertical ? 0.08 : 0.07));
  const y = Math.round(height * (options.vertical ? 0.78 : 0.76));
  const shadow = Math.max(3, Math.round(fontSize * 0.08));
  const subtitle = options.compact ? "" : `<text x="${x + 2}" y="${y + subSize + 12}" font-size="${subSize}" fill="#9fe8dc" font-weight="800" letter-spacing="2">TACTICAL CARD COVENANTS</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs>
      <linearGradient id="title" x1="0" x2="1">
        <stop offset="0" stop-color="#fff4c2"/>
        <stop offset="0.5" stop-color="#ffffff"/>
        <stop offset="1" stop-color="#9fe8dc"/>
      </linearGradient>
    </defs>
    <text x="${x}" y="${y}" font-family="Segoe UI, Arial, sans-serif" font-size="${fontSize}" font-weight="900" fill="#071014" stroke="#071014" stroke-width="${shadow}" paint-order="stroke">Starlit</text>
    <text x="${x}" y="${y}" font-family="Segoe UI, Arial, sans-serif" font-size="${fontSize}" font-weight="900" fill="url(#title)">Starlit</text>
    <text x="${x}" y="${y + fontSize * 0.86}" font-family="Segoe UI, Arial, sans-serif" font-size="${fontSize}" font-weight="900" fill="#071014" stroke="#071014" stroke-width="${shadow}" paint-order="stroke">Covenant</text>
    <text x="${x}" y="${y + fontSize * 0.86}" font-family="Segoe UI, Arial, sans-serif" font-size="${fontSize}" font-weight="900" fill="url(#title)">Covenant</text>
    ${subtitle}
  </svg>`;
}

function iconMarkSvg(width, height) {
  const cx = width / 2;
  const cy = height / 2;
  const r = width * 0.31;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="${width}" height="${height}" rx="${width * 0.16}" fill="#101317"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#55d4c0" opacity="0.28"/>
    <path d="M${cx} ${cy - r} L${cx + r * 0.2} ${cy - r * 0.2} L${cx + r} ${cy} L${cx + r * 0.2} ${cy + r * 0.2} L${cx} ${cy + r} L${cx - r * 0.2} ${cy + r * 0.2} L${cx - r} ${cy} L${cx - r * 0.2} ${cy - r * 0.2} Z" fill="#fff4c2"/>
    <circle cx="${cx}" cy="${cy}" r="${r * 0.28}" fill="#d9b45f"/>
  </svg>`;
}

function vignetteSvg(width, height) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs>
      <radialGradient id="v" cx="50%" cy="45%" r="72%">
        <stop offset="0" stop-color="#000000" stop-opacity="0"/>
        <stop offset="0.66" stop-color="#000000" stop-opacity="0.16"/>
        <stop offset="1" stop-color="#000000" stop-opacity="0.58"/>
      </radialGradient>
      <linearGradient id="b" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stop-color="#000000" stop-opacity="0.18"/>
        <stop offset="0.62" stop-color="#000000" stop-opacity="0"/>
        <stop offset="1" stop-color="#000000" stop-opacity="0.55"/>
      </linearGradient>
    </defs>
    <rect width="${width}" height="${height}" fill="url(#v)"/>
    <rect width="${width}" height="${height}" fill="url(#b)"/>
  </svg>`;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

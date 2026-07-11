const fs = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");

const assetsRoot = path.resolve(__dirname, "../public/assets");
const optimizerMtimeMs = fs.statSync(__filename).mtimeMs;

async function main() {
  const pngFiles = fs
    .readdirSync(assetsRoot, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".png"))
    .map((entry) => path.join(entry.parentPath, entry.name));

  let sourceBytes = 0;
  let outputBytes = 0;
  let converted = 0;

  for (const sourcePath of pngFiles) {
    const outputPath = sourcePath.replace(/\.png$/i, ".webp");
    const sourceStat = fs.statSync(sourcePath);
    sourceBytes += sourceStat.size;

    const outputStat = fs.existsSync(outputPath) ? fs.statSync(outputPath) : null;
    if (!outputStat || outputStat.mtimeMs < Math.max(sourceStat.mtimeMs, optimizerMtimeMs)) {
      const pipeline = sharp(sourcePath);
      const storyProfile = getStoryProfile(sourcePath);
      if (storyProfile) {
        pipeline.resize({
          width: storyProfile.width,
          height: storyProfile.height,
          fit: "inside",
          withoutEnlargement: true
        });
      }
      await pipeline
        .webp({ quality: storyProfile?.quality ?? 82, effort: 5, smartSubsample: true })
        .toFile(outputPath);
      converted += 1;
    }
    outputBytes += fs.statSync(outputPath).size;
  }

  const savedPercent = sourceBytes === 0 ? 0 : Math.round((1 - outputBytes / sourceBytes) * 100);
  console.log(
    `Runtime assets: ${pngFiles.length} WebP files (${converted} updated), ` +
      `${formatBytes(sourceBytes)} -> ${formatBytes(outputBytes)} (${savedPercent}% smaller).`
  );
}

function getStoryProfile(sourcePath) {
  const relativePath = path.relative(assetsRoot, sourcePath).replaceAll("\\", "/");
  if (/^story\/(?:backgrounds|cg)\//.test(relativePath)) {
    return { width: 1280, height: 720, quality: 72 };
  }
  if (/^story\/portraits\//.test(relativePath)) {
    return { width: 720, height: 960, quality: 72 };
  }
  return null;
}

function formatBytes(bytes) {
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

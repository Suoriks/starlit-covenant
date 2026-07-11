const fs = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");

const assetsRoot = path.resolve(__dirname, "../public/assets");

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
    if (!outputStat || outputStat.mtimeMs < sourceStat.mtimeMs) {
      await sharp(sourcePath)
        .webp({ quality: 82, effort: 5, smartSubsample: true })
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

function formatBytes(bytes) {
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

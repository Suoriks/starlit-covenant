const fs = require("node:fs/promises");
const path = require("node:path");
const sharp = require("sharp");
const { _electron: electron } = require("playwright");

const root = path.resolve(__dirname, "..");
const exePath = process.env.STARLIT_EXE_PATH
  ? path.resolve(root, process.env.STARLIT_EXE_PATH)
  : path.join(root, "dist-electron", "win-unpacked", "Starlit Covenant.exe");
const screenshotPath = path.join(root, "test-results", "packaged-electron-smoke.png");

async function main() {
  await assertExists(exePath, "Packaged executable is missing. Run npm run electron:pack first.");
  await fs.mkdir(path.dirname(screenshotPath), { recursive: true });

  const app = await electron.launch({ executablePath: exePath, timeout: 20_000 });
  const pageErrors = [];
  try {
    const page = await app.firstWindow({ timeout: 20_000 });
    page.on("console", (message) => {
      if (message.type() === "error") {
        pageErrors.push(message.text());
      }
    });
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await page.waitForLoadState("domcontentloaded", { timeout: 15_000 });
    await page.waitForSelector(".app-shell", { timeout: 15_000 });
    await page.getByText("Кампания").first().waitFor({ timeout: 10_000 });
    await page.getByText("Starlit Covenant").first().waitFor({ timeout: 10_000 });

    const rootChildCount = await page.locator("#root > *").count();
    const rootText = await page.locator("#root").innerText({ timeout: 5_000 });
    const badImageSources = await page.locator("img").evaluateAll((images) =>
      images
        .map((image) => image.src)
        .filter((src) => src.startsWith("file:///assets/") || src.startsWith("file:/assets/"))
    );

    if (rootChildCount === 0) {
      throw new Error("#root stayed empty after packaged launch.");
    }
    if (!rootText.includes("Кампания")) {
      throw new Error("Packaged app rendered, but the campaign navigation text is missing.");
    }
    if (badImageSources.length > 0) {
      throw new Error(`Packaged app still contains broken absolute asset URLs: ${badImageSources.join(", ")}`);
    }
    if (pageErrors.length > 0) {
      throw new Error(`Renderer console/page errors: ${pageErrors.join(" | ")}`);
    }

    await page.screenshot({ path: screenshotPath });
    const pixelStats = await analyzeScreenshot(screenshotPath);
    if (pixelStats.brightPixels < 1_500 || pixelStats.colorBuckets < 24) {
      throw new Error(
        `Packaged app screenshot looks blank: ${pixelStats.brightPixels} bright pixels, ${pixelStats.colorBuckets} color buckets.`
      );
    }

    console.log(
      JSON.stringify(
        {
          ok: true,
          exe: exePath,
          screenshot: screenshotPath,
          url: page.url(),
          rootChildCount,
          textSample: rootText.slice(0, 120),
          pixelStats
        },
        null,
        2
      )
    );
  } finally {
    await app.close().catch(() => undefined);
  }
}

async function analyzeScreenshot(filePath) {
  const { data, info } = await sharp(filePath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let brightPixels = 0;
  const buckets = new Set();

  for (let index = 0; index < data.length; index += info.channels) {
    const red = data[index];
    const green = data[index + 1];
    const blue = data[index + 2];
    if (red + green + blue > 150) {
      brightPixels += 1;
    }
    buckets.add(`${red >> 4},${green >> 4},${blue >> 4}`);
  }

  return {
    width: info.width,
    height: info.height,
    brightPixels,
    colorBuckets: buckets.size
  };
}

async function assertExists(filePath, message) {
  try {
    await fs.access(filePath);
  } catch {
    throw new Error(message);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

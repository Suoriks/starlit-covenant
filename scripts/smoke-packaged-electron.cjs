const fs = require("node:fs/promises");
const path = require("node:path");
const sharp = require("sharp");
const { _electron: electron } = require("playwright");

const root = path.resolve(__dirname, "..");
const packageMetadata = require(path.join(root, "package.json"));
const productName = packageMetadata.build?.productName || packageMetadata.productName || packageMetadata.name;
const exePath = process.env.STARLIT_EXE_PATH
  ? path.resolve(root, process.env.STARLIT_EXE_PATH)
  : path.join(root, "dist-electron", "win-unpacked", `${productName}.exe`);
const screenshotPath = path.join(root, "test-results", "packaged-electron-smoke.png");
const profilePath = process.env.STARLIT_SMOKE_PROFILE
  ? path.resolve(root, process.env.STARLIT_SMOKE_PROFILE)
  : path.join(root, "test-results", "packaged-electron-profile");

async function main() {
  await assertExists(exePath, "Packaged executable is missing. Run npm run electron:pack first.");
  await fs.mkdir(path.dirname(screenshotPath), { recursive: true });
  await fs.rm(profilePath, { recursive: true, force: true });

  const app = await electron.launch({
    executablePath: exePath,
    args: [`--user-data-dir=${profilePath}`],
    timeout: 20_000
  });
  const pageErrors = [];
  const sectionsVisited = [];
  try {
    const page = await app.firstWindow({ timeout: 20_000 });
    page.on("console", (message) => {
      if (message.type() === "error") {
        pageErrors.push(message.text());
      }
    });
    page.on("pageerror", (error) => pageErrors.push(error.message));
    page.on("requestfailed", (request) => pageErrors.push(`Request failed: ${request.url()} (${request.failure()?.errorText})`));
    page.on("response", (response) => {
      if (response.status() >= 400) pageErrors.push(`HTTP ${response.status()}: ${response.url()}`);
    });

    await page.waitForLoadState("domcontentloaded", { timeout: 15_000 });
    await page.waitForSelector(".app-shell", { timeout: 15_000 });
    const introScene = page.locator('.vn-scene[data-scene-id="intro"]').first();
    await introScene.waitFor({ state: "visible", timeout: 15_000 });
    const introVisibleImageCount = await assertVisibleImagesLoaded(page, "Intro");
    await introScene.locator(".vn-scene__skip").click();
    await introScene.waitFor({ state: "hidden", timeout: 10_000 });

    const tutorialSkip = page.locator(".tutorial-panel .ghost-action").first();
    if (await tutorialSkip.isVisible().catch(() => false)) {
      await tutorialSkip.click();
      await page.locator(".tutorial-panel").waitFor({ state: "hidden", timeout: 10_000 });
    }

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

    const featureScreens = [
      { label: "Призыв", selector: ".summon-layout" },
      { label: "Коллекция", selector: ".collection-layout" },
      { label: "Архив", selector: ".archive-layout" },
      { label: "Магазин", selector: ".shop-layout" }
    ];
    for (const screen of featureScreens) {
      await page.locator(".nav-button", { hasText: screen.label }).click();
      await page.waitForSelector(screen.selector, { state: "visible", timeout: 15_000 });
      const visibleImageCount = await assertVisibleImagesLoaded(page, screen.label);
      sectionsVisited.push({ ...screen, visibleImageCount });
    }

    await page.locator(".nav-button", { hasText: "Кампания" }).click();
    await page.waitForSelector(".campaign-layout", { state: "visible", timeout: 15_000 });
    await assertVisibleImagesLoaded(page, "Кампания");

    if (pageErrors.length > 0) {
      throw new Error(`Renderer/resource errors: ${pageErrors.join(" | ")}`);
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
          profile: profilePath,
          screenshot: screenshotPath,
          url: page.url(),
          rootChildCount,
          introVisibleImageCount,
          sectionsVisited,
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

async function assertVisibleImagesLoaded(page, sectionLabel) {
  await page.waitForFunction(() => {
    const visible = [...document.images].filter((image) => {
      const rect = image.getBoundingClientRect();
      const style = getComputedStyle(image);
      return (
        rect.width > 0 &&
        rect.height > 0 &&
        rect.bottom > 0 &&
        rect.right > 0 &&
        rect.top < innerHeight &&
        rect.left < innerWidth &&
        style.display !== "none" &&
        style.visibility !== "hidden"
      );
    });
    return visible.every((image) => image.complete && image.naturalWidth > 0);
  }, undefined, { timeout: 15_000 }).catch(() => undefined);

  const imageState = await page.locator("img").evaluateAll((images) =>
    images
      .map((image) => {
        const rect = image.getBoundingClientRect();
        const style = getComputedStyle(image);
        return {
          src: image.src,
          visible:
            rect.width > 0 &&
            rect.height > 0 &&
            rect.bottom > 0 &&
            rect.right > 0 &&
            rect.top < innerHeight &&
            rect.left < innerWidth &&
            style.display !== "none" &&
            style.visibility !== "hidden",
          complete: image.complete,
          naturalWidth: image.naturalWidth
        };
      })
      .filter((image) => image.visible)
  );
  const broken = imageState.filter((image) => !image.complete || image.naturalWidth <= 0);
  if (broken.length > 0) {
    throw new Error(`${sectionLabel} contains broken visible images: ${broken.map((image) => image.src).join(", ")}`);
  }
  return imageState.length;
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

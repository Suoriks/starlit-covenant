const fs = require("node:fs/promises");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const packageMetadata = require(path.join(root, "package.json"));
const electronDist = path.join(root, "node_modules", "electron", "dist");
const packageRoot = path.resolve(root, process.env.STARLIT_PACKAGE_ROOT || "dist-electron");
const outDir = path.join(packageRoot, "win-unpacked");
const appDir = path.join(outDir, "resources", "app");
const productName = packageMetadata.build?.productName || packageMetadata.productName || packageMetadata.name;
const productExe = `${productName}.exe`;

async function main() {
  await assertExists(path.join(root, "dist", "index.html"), "Run npm run build before packaging.");
  await assertExists(path.join(electronDist, "electron.exe"), "Electron runtime is missing.");

  await fs.rm(packageRoot, { recursive: true, force: true });
  await fs.mkdir(packageRoot, { recursive: true });
  await fs.cp(electronDist, outDir, { recursive: true });

  await fs.rm(path.join(outDir, "resources", "default_app.asar"), { force: true });
  await fs.mkdir(appDir, { recursive: true });
  await fs.cp(path.join(root, "dist"), path.join(appDir, "dist"), { recursive: true });
  await fs.cp(path.join(root, "electron"), path.join(appDir, "electron"), { recursive: true });
  await fs.writeFile(
    path.join(appDir, "package.json"),
    JSON.stringify(
      {
        name: packageMetadata.name,
        productName,
        version: packageMetadata.version,
        description: packageMetadata.description,
        author: packageMetadata.author,
        main: packageMetadata.main || "electron/main.cjs"
      },
      null,
      2
    )
  );

  const electronExe = path.join(outDir, "electron.exe");
  const productPath = path.join(outDir, productExe);
  await fs.rm(productPath, { force: true });
  await fs.rename(electronExe, productPath);

  console.log(`Packaged ${productExe} -> ${outDir}`);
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

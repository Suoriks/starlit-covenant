const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

const distRoot = path.resolve(__dirname, "../dist");
const MAX_JS_CHUNK_BYTES = 500 * 1024;
const MAX_CSS_CHUNK_BYTES = 150 * 1024;
const MAX_DIST_BYTES = 7 * 1024 * 1024;
const MAX_INITIAL_JS_BYTES = 700 * 1024;
const MAX_INITIAL_JS_GZIP_BYTES = 210 * 1024;

if (!fs.existsSync(distRoot)) {
  fail("dist/ does not exist; run the production build first.");
}

const files = fs
  .readdirSync(distRoot, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => path.join(entry.parentPath, entry.name));
const relative = (file) => path.relative(distRoot, file).replaceAll("\\", "/");
const bytes = (file) => fs.statSync(file).size;
const violations = [];

for (const file of files) {
  const name = relative(file);
  const size = bytes(file);
  if (name.toLowerCase().endsWith(".png")) {
    violations.push(`${name}: source PNG leaked into production output`);
  }
  if (name.endsWith(".js") && size > MAX_JS_CHUNK_BYTES) {
    violations.push(`${name}: ${formatBytes(size)} exceeds the 500 KiB JavaScript chunk budget`);
  }
  if (name.endsWith(".css") && size > MAX_CSS_CHUNK_BYTES) {
    violations.push(`${name}: ${formatBytes(size)} exceeds the 150 KiB CSS chunk budget`);
  }
}

const totalBytes = files.reduce((total, file) => total + bytes(file), 0);
const webpCount = files.filter((file) => file.toLowerCase().endsWith(".webp")).length;
if (totalBytes > MAX_DIST_BYTES) {
  violations.push(`dist total: ${formatBytes(totalBytes)} exceeds the 7 MiB runtime budget`);
}
if (webpCount === 0) {
  violations.push("dist contains no optimized WebP runtime assets");
}

const indexHtmlPath = path.join(distRoot, "index.html");
if (fs.existsSync(indexHtmlPath)) {
  const indexHtml = fs.readFileSync(indexHtmlPath, "utf8");
  if (indexHtml.includes("__STARLIT_DEV_CONNECT__")) {
    violations.push("dist/index.html still contains the unresolved CSP placeholder");
  }
  if (/127\.0\.0\.1|localhost/i.test(indexHtml)) {
    violations.push("dist/index.html production CSP still allows a development localhost origin");
  }
}

const initial = measureInitialJavaScript();
if (initial.rawBytes > MAX_INITIAL_JS_BYTES) {
  violations.push(
    `initial JavaScript: ${formatBytes(initial.rawBytes)} exceeds the ${formatBytes(MAX_INITIAL_JS_BYTES)} eager-load budget`
  );
}
if (initial.gzipBytes > MAX_INITIAL_JS_GZIP_BYTES) {
  violations.push(
    `initial JavaScript gzip: ${formatBytes(initial.gzipBytes)} exceeds the ${formatBytes(MAX_INITIAL_JS_GZIP_BYTES)} transfer budget`
  );
}

if (violations.length > 0) {
  fail(`Production budget failed:\n- ${violations.join("\n- ")}`);
}

console.log(
  `Production budget: ${files.length} files, ${webpCount} WebP, ${formatBytes(totalBytes)} total; ` +
    `${initial.files.length} initial JS chunks, ${formatBytes(initial.rawBytes)} raw / ${formatBytes(initial.gzipBytes)} gzip.`
);

function measureInitialJavaScript() {
  const manifestPath = path.join(distRoot, ".vite", "manifest.json");
  if (!fs.existsSync(manifestPath)) {
    violations.push("Vite manifest is missing; initial-load JavaScript cannot be budgeted");
    return { files: [], rawBytes: 0, gzipBytes: 0 };
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const entries = Object.entries(manifest).filter(([, value]) => value && value.isEntry);
  if (entries.length !== 1) {
    violations.push(`expected one Vite entry in the manifest, found ${entries.length}`);
  }

  const visitedKeys = new Set();
  const initialFiles = new Set();
  function visit(key) {
    if (visitedKeys.has(key)) return;
    visitedKeys.add(key);
    const record = manifest[key];
    if (!record) {
      violations.push(`manifest import ${key} cannot be resolved`);
      return;
    }
    if (typeof record.file === "string" && record.file.endsWith(".js")) {
      initialFiles.add(record.file);
    }
    for (const importedKey of record.imports ?? []) {
      visit(importedKey);
    }
  }
  for (const [key] of entries) visit(key);

  let rawBytes = 0;
  let gzipBytes = 0;
  for (const relativeFile of initialFiles) {
    const absoluteFile = path.join(distRoot, relativeFile);
    const source = fs.readFileSync(absoluteFile);
    rawBytes += source.length;
    gzipBytes += zlib.gzipSync(source, { level: 9 }).length;
  }
  return { files: [...initialFiles].sort(), rawBytes, gzipBytes };
}

function formatBytes(value) {
  return `${(value / 1024).toFixed(1)} KiB`;
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const sourceRoot = path.join(root, "src");
const cyrillicPattern = /[А-Яа-яЁё]/;
const extractionPatterns = [
  /"((?:\\.|[^"\\])*)"/gs,
  /'((?:\\.|[^'\\])*)'/gs,
  /`((?:\\.|[^`\\])*)`/gs,
  />\s*([^<>{}\n][^<>{}]*[А-Яа-яЁё][^<>{}]*)\s*</gs
];

const dictionary = {
  ...readExportedObject(path.join(sourceRoot, "i18n", "ruEnDictionary.generated.ts")),
  ...readExportedObject(path.join(sourceRoot, "i18n", "ruEnNarrativeDictionary.generated.ts")),
  ...readExportedObject(path.join(sourceRoot, "i18n", "ruEnOverrides.ts"))
};
const runtimeStrings = collectRuntimeStrings();
const missing = [...runtimeStrings].filter((source) => !dictionary[source]).sort((left, right) => left.localeCompare(right, "ru"));
const untranslated = [...runtimeStrings]
  .filter((source) => typeof dictionary[source] === "string" && cyrillicPattern.test(dictionary[source]))
  .sort((left, right) => left.localeCompare(right, "ru"));

if (missing.length > 0 || untranslated.length > 0) {
  const sections = [];
  if (missing.length > 0) {
    sections.push(`Missing ${missing.length} runtime translation(s):\n- ${missing.join("\n- ")}`);
  }
  if (untranslated.length > 0) {
    sections.push(
      `English values still contain Cyrillic for ${untranslated.length} runtime string(s):\n- ${untranslated
        .map((source) => `${source} -> ${dictionary[source]}`)
        .join("\n- ")}`
    );
  }
  console.error(sections.join("\n"));
  process.exit(1);
}

console.log(`i18n coverage: ${runtimeStrings.size} Russian runtime strings have offline English entries.`);

function collectRuntimeStrings() {
  const strings = new Set();
  for (const file of walk(sourceRoot)) {
    if (!/\.(tsx?|jsx?)$/.test(file) || file.includes(`${path.sep}i18n${path.sep}`)) continue;
    const source = fs.readFileSync(file, "utf8");
    for (const pattern of extractionPatterns) {
      pattern.lastIndex = 0;
      let match;
      while ((match = pattern.exec(source))) {
        const normalized = normalizeSourceString(match[1]);
        if (cyrillicPattern.test(normalized)) strings.add(normalized);
      }
    }
  }
  return strings;
}

function normalizeSourceString(value) {
  return value.replace(/\\n/g, " ").replace(/\\r/g, " ").replace(/\s+/g, " ").trim();
}

function walk(directory) {
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const resolved = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...walk(resolved));
    else files.push(resolved);
  }
  return files;
}

function readExportedObject(file) {
  const source = fs.readFileSync(file, "utf8");
  const assignment = source.indexOf("=");
  const expression = source
    .slice(assignment + 1)
    .trim()
    .replace(/\s+as const;?\s*$/, "")
    .replace(/;\s*$/, "");
  try {
    // These are trusted, committed project files rather than user input.
    return Function(`"use strict"; return (${expression});`)();
  } catch (error) {
    throw new Error(`Cannot parse ${path.relative(root, file)}: ${error.message}`, { cause: error });
  }
}

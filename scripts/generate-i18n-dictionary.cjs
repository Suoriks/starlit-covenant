const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const sourceRoot = path.join(root, "src");
const outFile = path.join(sourceRoot, "i18n", "ruEnDictionary.generated.ts");
const narrativeOutFile = path.join(sourceRoot, "i18n", "ruEnNarrativeDictionary.generated.ts");
const overridesFile = path.join(sourceRoot, "i18n", "ruEnOverrides.ts");
const cyrillicPattern = /[А-Яа-яЁё]/;

const extractionPatterns = [
  /"((?:\\.|[^"\\])*)"/gs,
  /'((?:\\.|[^'\\])*)'/gs,
  /`((?:\\.|[^`\\])*)`/gs,
  />\s*([^<>{}\n][^<>{}]*[А-Яа-яЁё][^<>{}]*)\s*</gs
];

const manualEntries = {
  "RU": "RU",
  "EN": "EN",
  "Act I": "Act I",
  "Act II": "Act II",
  "Act III": "Act III",
  "Act IV": "Act IV",
  "HP": "HP",
  "UR": "UR",
  "SSR": "SSR",
  "SR": "SR",
  "R": "R",
  "SFX": "SFX"
};

async function main() {
  const { coreStrings, narrativeStrings } = collectRuntimeStrings();
  const strings = new Set([...coreStrings, ...narrativeStrings]);
  // Keep reviewed translations stable across regenerations. The generator only
  // calls the optional translation service for newly introduced Russian copy.
  const existing = {
    ...readExportedObject(outFile),
    ...readExportedObject(narrativeOutFile)
  };
  const overrides = readExportedObject(overridesFile);
  const dictionary = { ...manualEntries, ...existing, ...overrides };
  const toTranslate = [...strings].filter((entry) => cyrillicPattern.test(entry) && !dictionary[entry]);
  const batches = makeBatches(toTranslate, 1200);

  for (let index = 0; index < batches.length; index += 1) {
    const batch = batches[index];
    const translated = await translateBatch(batch);
    batch.forEach((source, batchIndex) => {
      dictionary[source] = cleanTranslation(translated[batchIndex] ?? source);
    });
    process.stdout.write(`Translated ${index + 1}/${batches.length}\r`);
  }

  process.stdout.write("\n");
  const coreDictionary = { ...manualEntries };
  for (const source of coreStrings) {
    if (!Object.hasOwn(overrides, source) && dictionary[source]) {
      coreDictionary[source] = dictionary[source];
    }
  }
  const narrativeDictionary = {};
  for (const source of narrativeStrings) {
    if (!coreStrings.has(source) && !Object.hasOwn(overrides, source) && dictionary[source]) {
      narrativeDictionary[source] = dictionary[source];
    }
  }
  writeDictionary(outFile, "ruEnDictionary", coreDictionary);
  writeDictionary(narrativeOutFile, "ruEnNarrativeDictionary", narrativeDictionary);
  console.log(`Wrote ${Object.keys(coreDictionary).length} core entries -> ${path.relative(root, outFile)}`);
  console.log(`Wrote ${Object.keys(narrativeDictionary).length} narrative entries -> ${path.relative(root, narrativeOutFile)}`);
}

function readExportedObject(file) {
  if (!fs.existsSync(file)) return {};
  const source = fs.readFileSync(file, "utf8");
  const assignment = source.indexOf("=");
  if (assignment < 0) return {};
  const expression = source
    .slice(assignment + 1)
    .trim()
    .replace(/\s+as const;?\s*$/, "")
    .replace(/;\s*$/, "");
  try {
    // These are trusted, committed project files rather than user input.
    return Function(`"use strict"; return (${expression});`)();
  } catch (error) {
    throw new Error(`Cannot read existing translations from ${path.relative(root, file)}: ${error.message}`, { cause: error });
  }
}

function collectRuntimeStrings() {
  const coreStrings = new Set();
  const narrativeStrings = new Set();
  for (const file of walk(sourceRoot)) {
    if (!/\.(tsx?|jsx?)$/.test(file) || file.includes(`${path.sep}i18n${path.sep}`)) {
      continue;
    }
    const source = fs.readFileSync(file, "utf8");
    const strings = isNarrativeFile(file) ? narrativeStrings : coreStrings;
    for (const pattern of extractionPatterns) {
      let match;
      while ((match = pattern.exec(source))) {
        const normalized = normalizeSourceString(match[1]);
        if (cyrillicPattern.test(normalized)) {
          strings.add(normalized);
        }
      }
    }
  }
  return { coreStrings, narrativeStrings };
}

function isNarrativeFile(file) {
  const relative = path.relative(sourceRoot, file).replaceAll("\\", "/");
  return relative === "data/storyScenes.ts" || relative.startsWith("features/story/");
}

function normalizeSourceString(value) {
  return value
    .replace(/\\n/g, " ")
    .replace(/\\r/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function walk(directory) {
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const resolved = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...walk(resolved));
    } else {
      files.push(resolved);
    }
  }
  return files;
}

function makeBatches(strings, maxChars) {
  const batches = [];
  let current = [];
  let length = 0;
  for (const value of strings) {
    if (current.length > 0 && length + value.length + 1 > maxChars) {
      batches.push(current);
      current = [];
      length = 0;
    }
    current.push(value);
    length += value.length + 1;
  }
  if (current.length > 0) {
    batches.push(current);
  }
  return batches;
}

async function translateBatch(batch) {
  const text = batch.join("\n");
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ru&tl=en&dt=t&q=${encodeURIComponent(text)}`;
  const response = await fetch(url, { headers: { "User-Agent": "Codex" } });
  if (!response.ok) {
    throw new Error(`Translate request failed: ${response.status}`);
  }
  const payload = await response.json();
  const translatedText = (payload[0] ?? []).map((segment) => segment[0] ?? "").join("");
  const lines = translatedText.split(/\n/);
  if (lines.length === batch.length || lines.length === batch.length + 1) {
    return lines.slice(0, batch.length);
  }

  const fallback = [];
  for (const value of batch) {
    fallback.push(await translateSingle(value));
  }
  return fallback;
}

async function translateSingle(value) {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ru&tl=en&dt=t&q=${encodeURIComponent(value)}`;
  const response = await fetch(url, { headers: { "User-Agent": "Codex" } });
  if (!response.ok) {
    return value;
  }
  const payload = await response.json();
  return (payload[0] ?? []).map((segment) => segment[0] ?? "").join("");
}

function cleanTranslation(value) {
  return value
    .replace(/\s+/g, " ")
    .replace(/\s+([,.!?;:])/g, "$1")
    .trim();
}

function writeDictionary(file, exportName, dictionary) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const sorted = Object.fromEntries(Object.entries(dictionary).sort(([left], [right]) => left.localeCompare(right, "ru")));
  const body = JSON.stringify(sorted, null, 2)
    .replace(/"([^"]+)":/g, "$&")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
  fs.writeFileSync(
    file,
    `// Generated by scripts/generate-i18n-dictionary.cjs.\n` +
      `// Keep this file committed so the app does not need network access for English UI.\n` +
      `export const ${exportName} = ${body} as const;\n`,
    "utf8"
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

import type { AppLanguage } from "../game/types";
import { ruEnDictionary } from "./ruEnDictionary.generated";
import { ruEnOverrides } from "./ruEnOverrides";

const cyrillicPattern = /[А-Яа-яЁё]/;
const cache = new Map<string, string>();
const translationDictionary: Record<string, string> = { ...ruEnDictionary, ...ruEnOverrides };
let sortedDictionaryEntries = Object.entries(translationDictionary)
  .filter(([source]) => source.length >= 3 && cyrillicPattern.test(source))
  .sort((left, right) => right[0].length - left[0].length);
let dynamicTemplateEntries = compileDynamicTemplateEntries();

let activeLanguage: AppLanguage = "ru";

/**
 * Set by the App before React creates the next element tree. Translation now
 * happens while JSX is rendered (see the Vite Babel transform), never by
 * rewriting DOM nodes after React has committed them.
 */
export function setI18nLanguage(language: AppLanguage): void {
  activeLanguage = language;
}

export function syncDocumentLanguage(language: AppLanguage): void {
  if (typeof document !== "undefined") {
    document.documentElement.lang = language;
  }
}

/** Register translations owned by a lazy feature before that feature renders. */
export function registerTranslations(entries: Readonly<Record<string, string>>): void {
  let changed = false;
  for (const [source, target] of Object.entries(entries)) {
    const preferredTarget = ruEnOverrides[source] ?? target;
    if (translationDictionary[source] !== preferredTarget) {
      translationDictionary[source] = preferredTarget;
      changed = true;
    }
  }
  if (!changed) {
    return;
  }
  sortedDictionaryEntries = Object.entries(translationDictionary)
    .filter(([source]) => source.length >= 3 && cyrillicPattern.test(source))
    .sort((left, right) => right[0].length - left[0].length);
  dynamicTemplateEntries = compileDynamicTemplateEntries();
  cache.clear();
}

export function localizeValue<T>(value: T): T {
  if (activeLanguage !== "en") {
    return value;
  }
  if (typeof value === "string") {
    return translateRussianToEnglish(value) as T;
  }
  if (Array.isArray(value)) {
    return value.map((entry) => localizeValue(entry)) as T;
  }
  return value;
}

export function localizeTemplate(pattern: string, segments: string[], values: unknown[]): string {
  const source = segments.reduce(
    (result, segment, index) => `${result}${index > 0 ? stringifyLocalizedValue(values[index - 1]) : ""}${segment}`,
    ""
  );
  if (activeLanguage !== "en") {
    return source;
  }

  const translatedPattern = translationDictionary[pattern];
  if (!translatedPattern) {
    return translateRussianToEnglish(source);
  }
  const interpolated = interpolateTranslatedTemplate(translatedPattern, values);
  return interpolated ?? translateRussianToEnglish(source);
}

export function translateRussianToEnglish(value: string): string {
  const cached = cache.get(value);
  if (cached !== undefined) {
    return cached;
  }

  const leading = value.match(/^\s*/)?.[0] ?? "";
  const trailing = value.match(/\s*$/)?.[0] ?? "";
  const body = value.trim().replace(/\s+/g, " ");
  let translated: string = translationDictionary[body] ?? "";

  if (!translated) {
    translated = applyDynamicTemplateTranslations(body);
  }
  if (!translated) {
    translated = applyRegexTranslations(body);
  }
  if (!translated || cyrillicPattern.test(translated)) {
    translated = applyPhraseTranslations(translated || body);
  }
  if (cyrillicPattern.test(translated)) {
    translated = applyCommonWordTranslations(translated);
  }
  if (cyrillicPattern.test(translated)) {
    translated = transliterateCyrillic(translated);
  }

  const result = `${leading}${translated}${trailing}`;
  cache.set(value, result);
  return result;
}

function stringifyLocalizedValue(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }
  return String(localizeValue(value));
}

function interpolateTranslatedTemplate(pattern: string, values: unknown[]): string | null {
  let output = "";
  let cursor = 0;
  let valueIndex = 0;

  while (cursor < pattern.length) {
    const opening = pattern.indexOf("${", cursor);
    if (opening < 0) {
      output += pattern.slice(cursor);
      break;
    }
    output += pattern.slice(cursor, opening);
    let index = opening + 2;
    let depth = 1;
    let quote = "";
    let escaped = false;
    for (; index < pattern.length && depth > 0; index += 1) {
      const character = pattern[index];
      if (quote) {
        if (escaped) {
          escaped = false;
        } else if (character === "\\") {
          escaped = true;
        } else if (character === quote) {
          quote = "";
        }
        continue;
      }
      if (character === '"' || character === "'" || character === "`") {
        quote = character;
      } else if (character === "{") {
        depth += 1;
      } else if (character === "}") {
        depth -= 1;
      }
    }
    if (depth !== 0 || valueIndex >= values.length) {
      return null;
    }
    output += stringifyLocalizedValue(values[valueIndex]);
    valueIndex += 1;
    cursor = index;
  }

  return valueIndex === values.length ? output : null;
}

function applyRegexTranslations(value: string): string {
  const replacements: Array<[RegExp, (...match: string[]) => string]> = [
    [/^\+(\d+) стелл[аы]?$/i, (_match, amount) => `+${amount} stella`],
    [/^\+(\d+) кристалл(?:ов|а)?$/i, (_match, amount) => `+${amount} crystals`],
    [/^\+(\d+) билет(?:а|ов)?$/i, (_match, amount) => `+${amount} tickets`],
    [/^\+(\d+) сигил(?:ов|а)?$/i, (_match, amount) => `+${amount} sigils`],
    [/^\+(\d+) опыта$/i, (_match, amount) => `+${amount} XP`],
    [/^День (\d+)$/i, (_match, day) => `Day ${day}`],
    [/^(\d+) дней серии$/i, (_match, days) => `${days}-day streak`],
    [/^Нужно (\d+) (.+)$/i, (_match, amount, rest) => `Need ${amount} ${translateRussianToEnglish(rest)}`],
    [/^Ур\. (\d+) \/ доверие (\d+)$/i, (_match, level, trust) => `Lv. ${level} / trust ${trust}`],
    [/^Сыграно: (.+)\.$/i, (_match, card) => `Played: ${translateRussianToEnglish(card)}.`],
    [/^Нанесено (\d+) урона\.$/i, (_match, amount) => `Dealt ${amount} damage.`],
    [/^Получено (\d+) щита\.$/i, (_match, amount) => `Gained ${amount} shield.`],
    [/^Восстановлено (\d+) HP\.$/i, (_match, amount) => `Restored ${amount} HP.`],
    [/^Слабость врага: (\d+)\.$/i, (_match, amount) => `Enemy Weakness: ${amount}.`],
    [/^Горение врага: (\d+)\.$/i, (_match, amount) => `Enemy Burn: ${amount}.`],
    [/^Возвращено (\d+) энергии\.$/i, (_match, amount) => `Recovered ${amount} energy.`],
    [/^Горение наносит (\d+) урона\.$/i, (_match, amount) => `Burn deals ${amount} damage.`],
    [/^Враг наносит (\d+) урона\.$/i, (_match, amount) => `Enemy deals ${amount} damage.`],
    [/^Следующий ход: -(\d+) энергия\.$/i, (_match, amount) => `Next turn: -${amount} energy.`],
    [/^Разлом разгорается: (\d+)\.$/i, (_match, amount) => `Rift burn: ${amount}.`],
    [/^(.+): \+(\d+) щита\.$/i, (_match, name, amount) => `${translateRussianToEnglish(name)}: +${amount} shield.`],
    [/^(.+) выходит из разлома\.$/i, (_match, name) => `${translateRussianToEnglish(name)} emerges from the rift.`],
    [/^Дубликат: \+(\d+) сигилов$/i, (_match, amount) => `Duplicate: +${amount} sigils`],
    [/^Дубликат \+(\d+)$/i, (_match, amount) => `Duplicate +${amount}`],
    [/^\+(\d+) ОЗ$/i, (_match, amount) => `+${amount} HP`],
    [/^-(\d+) ОЗ$/i, (_match, amount) => `-${amount} HP`],
    [/^ОЗ (\d+) \/ броня (\d+)$/i, (_match, hp, armor) => `HP ${hp} / armor ${armor}`],
    [/^: исправлено полей — (\d+)$/i, (_match, count) => `: ${count} fields repaired`]
  ];

  for (const [pattern, replacer] of replacements) {
    const match = value.match(pattern);
    if (match) {
      return replacer(...match);
    }
  }

  return "";
}

interface ParsedTemplatePattern {
  segments: string[];
  expressions: string[];
}

interface DynamicTemplateEntry {
  matcher: RegExp;
  sourceExpressions: string[];
  target: ParsedTemplatePattern;
  specificity: number;
}

function compileDynamicTemplateEntries(): DynamicTemplateEntry[] {
  const entries: DynamicTemplateEntry[] = [];
  for (const [source, target] of Object.entries(translationDictionary)) {
    if (!source.includes("${") || !cyrillicPattern.test(source)) continue;
    const parsedSource = parseTemplatePattern(source);
    const parsedTarget = parseTemplatePattern(target);
    if (!parsedSource || !parsedTarget || parsedSource.expressions.length === 0) continue;
    const matcherSource = parsedSource.segments
      .map((segment, index) => `${escapeRegExp(segment)}${index < parsedSource.expressions.length ? "(.*?)" : ""}`)
      .join("");
    entries.push({
      matcher: new RegExp(`^${matcherSource}$`, "u"),
      sourceExpressions: parsedSource.expressions,
      target: parsedTarget,
      specificity: parsedSource.segments.reduce((total, segment) => total + segment.length, 0)
    });
  }
  return entries.sort((left, right) => right.specificity - left.specificity);
}

function applyDynamicTemplateTranslations(value: string): string {
  for (const entry of dynamicTemplateEntries) {
    const match = value.match(entry.matcher);
    if (!match) continue;
    const captures = match.slice(1).map((capture) => translateRussianToEnglish(capture));
    return entry.target.segments.reduce((output, segment, index) => {
      if (index >= entry.target.expressions.length) return output + segment;
      const expression = entry.target.expressions[index];
      const sourceIndex = entry.sourceExpressions.indexOf(expression);
      const captureIndex = sourceIndex >= 0 ? sourceIndex : index;
      return `${output}${segment}${captures[captureIndex] ?? ""}`;
    }, "");
  }
  return "";
}

function parseTemplatePattern(pattern: string): ParsedTemplatePattern | null {
  const segments: string[] = [];
  const expressions: string[] = [];
  let cursor = 0;
  while (cursor < pattern.length) {
    const opening = pattern.indexOf("${", cursor);
    if (opening < 0) {
      segments.push(pattern.slice(cursor));
      return { segments, expressions };
    }
    segments.push(pattern.slice(cursor, opening));
    let index = opening + 2;
    let depth = 1;
    let quote = "";
    let escaped = false;
    for (; index < pattern.length && depth > 0; index += 1) {
      const character = pattern[index];
      if (quote) {
        if (escaped) escaped = false;
        else if (character === "\\") escaped = true;
        else if (character === quote) quote = "";
        continue;
      }
      if (character === '"' || character === "'" || character === "`") quote = character;
      else if (character === "{") depth += 1;
      else if (character === "}") depth -= 1;
    }
    if (depth !== 0) return null;
    expressions.push(pattern.slice(opening + 2, index - 1).trim());
    cursor = index;
  }
  segments.push("");
  return { segments, expressions };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function applyPhraseTranslations(value: string): string {
  let translated = value.replace(/Фокуса/g, "Focus");
  for (const [source, target] of sortedDictionaryEntries) {
    if (translated.includes(source)) {
      translated = translated.split(source).join(target);
    }
  }
  return translated
    .replace(/ОЗ/g, "HP")
    .replace(/Фокус/g, "Focus")
    .replace(/Горение/g, "Burn")
    .replace(/Слабость/g, "Weakness")
    .replace(/Щит/g, "Shield")
    .replace(/Энергия/g, "Energy")
    .replace(/\s+([,.!?;:])/g, "$1");
}

function applyCommonWordTranslations(value: string): string {
  const replacements: Array<[RegExp, string]> = [
    [/брон[яи]/gi, "armor"],
    [/урон[а]?/gi, "damage"],
    [/атак[аи]?/gi, "attack"],
    [/щит[а]?/gi, "shield"],
    [/энерги[яию]/gi, "energy"],
    [/фокус[а]?/gi, "focus"],
    [/горени[ея]/gi, "burn"],
    [/слабост[ьи]/gi, "weakness"],
    [/стойкост[ьи]/gi, "fortify"],
    [/стелл[аы]?/gi, "stella"],
    [/кристалл(?:ов|а|ы)?/gi, "crystals"],
    [/билет(?:а|ов|ы)?/gi, "tickets"],
    [/сигил(?:ов|а|ы)?/gi, "sigils"],
    [/опыт[а]?/gi, "XP"],
    [/дубликат/gi, "duplicate"],
    [/нов(?:ая|ый|ое)/gi, "new"],
    [/получено/gi, "claimed"],
    [/закрыто/gi, "locked"],
    [/выбрана/gi, "selected"],
    [/подготовка/gi, "prep"],
    [/следом/gi, "next"]
  ];
  return replacements.reduce((text, [pattern, replacement]) => text.replace(pattern, replacement), value);
}

function transliterateCyrillic(value: string): string {
  const table: Record<string, string> = {
    А: "A",
    Б: "B",
    В: "V",
    Г: "G",
    Д: "D",
    Е: "E",
    Ё: "Yo",
    Ж: "Zh",
    З: "Z",
    И: "I",
    Й: "Y",
    К: "K",
    Л: "L",
    М: "M",
    Н: "N",
    О: "O",
    П: "P",
    Р: "R",
    С: "S",
    Т: "T",
    У: "U",
    Ф: "F",
    Х: "Kh",
    Ц: "Ts",
    Ч: "Ch",
    Ш: "Sh",
    Щ: "Sch",
    Ъ: "",
    Ы: "Y",
    Ь: "",
    Э: "E",
    Ю: "Yu",
    Я: "Ya",
    а: "a",
    б: "b",
    в: "v",
    г: "g",
    д: "d",
    е: "e",
    ё: "yo",
    ж: "zh",
    з: "z",
    и: "i",
    й: "y",
    к: "k",
    л: "l",
    м: "m",
    н: "n",
    о: "o",
    п: "p",
    р: "r",
    с: "s",
    т: "t",
    у: "u",
    ф: "f",
    х: "kh",
    ц: "ts",
    ч: "ch",
    ш: "sh",
    щ: "sch",
    ъ: "",
    ы: "y",
    ь: "",
    э: "e",
    ю: "yu",
    я: "ya"
  };
  return value.replace(/[А-Яа-яЁё]/g, (char) => table[char] ?? char);
}

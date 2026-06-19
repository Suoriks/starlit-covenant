import type { AppLanguage } from "../game/types";
import { ruEnDictionary } from "./ruEnDictionary.generated";

const cyrillicPattern = /[А-Яа-яЁё]/;
const textOriginals = new WeakMap<Text, string>();
const attrOriginals = new WeakMap<Element, Map<string, string>>();
const cache = new Map<string, string>();
const translatableAttributes = ["aria-label", "title", "alt"];
const sortedDictionaryEntries = Object.entries(ruEnDictionary)
  .filter(([source]) => source.length >= 3 && cyrillicPattern.test(source))
  .sort((left, right) => right[0].length - left[0].length);

let observer: MutationObserver | null = null;
let activeLanguage: AppLanguage = "ru";
let pending = false;

export function syncDomLanguage(root: HTMLElement | null, language: AppLanguage): () => void {
  activeLanguage = language;
  observer?.disconnect();
  observer = null;

  if (!root) {
    return () => undefined;
  }

  if (language === "ru") {
    restoreNode(root);
    return () => undefined;
  }

  translateNode(root);
  observer = new MutationObserver(() => {
    if (pending || activeLanguage !== "en") {
      return;
    }
    pending = true;
    window.requestAnimationFrame(() => {
      pending = false;
      if (activeLanguage === "en") {
        translateNode(root);
      }
    });
  });
  observer.observe(root, {
    attributes: true,
    attributeFilter: translatableAttributes,
    characterData: true,
    childList: true,
    subtree: true
  });

  return () => observer?.disconnect();
}

function translateNode(node: Node): void {
  if (node.nodeType === Node.TEXT_NODE) {
    translateTextNode(node as Text);
    return;
  }

  if (node.nodeType !== Node.ELEMENT_NODE) {
    return;
  }

  const element = node as Element;
  translateAttributes(element);

  for (const child of Array.from(element.childNodes)) {
    translateNode(child);
  }
}

function restoreNode(node: Node): void {
  if (node.nodeType === Node.TEXT_NODE) {
    const original = textOriginals.get(node as Text);
    if (original !== undefined) {
      (node as Text).nodeValue = original;
    }
    return;
  }

  if (node.nodeType !== Node.ELEMENT_NODE) {
    return;
  }

  const element = node as Element;
  const originals = attrOriginals.get(element);
  if (originals) {
    for (const [name, value] of originals) {
      element.setAttribute(name, value);
    }
  }

  for (const child of Array.from(element.childNodes)) {
    restoreNode(child);
  }
}

function translateTextNode(node: Text): void {
  const value = textOriginals.get(node) ?? node.nodeValue ?? "";
  if (!cyrillicPattern.test(value)) {
    return;
  }
  if (!textOriginals.has(node)) {
    textOriginals.set(node, value);
  }
  node.nodeValue = translateRussianToEnglish(value);
}

function translateAttributes(element: Element): void {
  for (const name of translatableAttributes) {
    const value = getOriginalAttribute(element, name);
    if (!value || !cyrillicPattern.test(value)) {
      continue;
    }
    setOriginalAttribute(element, name, value);
    element.setAttribute(name, translateRussianToEnglish(value));
  }
}

function getOriginalAttribute(element: Element, name: string): string | null {
  return attrOriginals.get(element)?.get(name) ?? element.getAttribute(name);
}

function setOriginalAttribute(element: Element, name: string, value: string): void {
  let originals = attrOriginals.get(element);
  if (!originals) {
    originals = new Map();
    attrOriginals.set(element, originals);
  }
  if (!originals.has(name)) {
    originals.set(name, value);
  }
}

function translateRussianToEnglish(value: string): string {
  const cached = cache.get(value);
  if (cached !== undefined) {
    return cached;
  }

  const leading = value.match(/^\s*/)?.[0] ?? "";
  const trailing = value.match(/\s*$/)?.[0] ?? "";
  const body = value.trim().replace(/\s+/g, " ");
  let translated: string = ruEnDictionary[body as keyof typeof ruEnDictionary] ?? "";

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
    [/^ОЗ (\d+) \/ броня (\d+)$/i, (_match, hp, armor) => `HP ${hp} / armor ${armor}`]
  ];

  for (const [pattern, replacer] of replacements) {
    const match = value.match(pattern);
    if (match) {
      return replacer(...match);
    }
  }

  return "";
}

function applyPhraseTranslations(value: string): string {
  let translated = value;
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

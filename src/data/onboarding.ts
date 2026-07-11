import type { TutorialCta, TutorialRequirement } from "../game/tutorial";

export type TutorialTabId =
  | "campaign"
  | "summon"
  | "missions"
  | "operations"
  | "season"
  | "collection"
  | "archive"
  | "shop"
  | "settings";

export interface TutorialStep {
  id: string;
  title: string;
  text: string;
  tab: TutorialTabId;
  facts: string[];
  objective: string;
  progressLabel: string;
  requirement: TutorialRequirement;
  cta: TutorialCta;
}

export const tutorialSteps: TutorialStep[] = [
  {
    id: "intro",
    title: "Досмотри вступление",
    text:
      "Познакомься с Куратором и Ирис: эта сцена объясняет, почему отряд идет к Полярной Башне и чем опасен Ночной Архив.",
    tab: "campaign",
    facts: ["Неизвестные имена исчезают из памяти города", "Ирис слышит голос Пустой Звезды", "Сцену можно ускорить, но ее нужно завершить"],
    objective: "Заверши вступительную сцену",
    progressLabel: "Сюжет",
    requirement: { kind: "story-completed", sceneId: "intro" },
    cta: { label: "Продолжить сцену", tab: "campaign", target: "story" }
  },
  {
    id: "start-first-battle",
    title: "Первый бой",
    text: "Выбери первый разлом и начни бой. До нажатия кнопки проверь врага, награду и его особое правило.",
    tab: "campaign",
    facts: ["HP — здоровье отряда", "Энергия восстанавливается в начале хода", "Намерение показывает следующий прием врага"],
    objective: "Начни первый сюжетный бой",
    progressLabel: "Маршрут",
    requirement: { kind: "battle-started", origin: "campaign" },
    cta: { label: "К первому разлому", tab: "campaign", target: "battle" }
  },
  {
    id: "play-tactical-card",
    title: "Ответь картой",
    text:
      "Посмотри на намерение врага и сыграй полезную карту: атакуй, если окно безопасно, или подними защиту перед ударом.",
    tab: "campaign",
    facts: ["Атака снижает HP врага", "Щит принимает урон раньше здоровья", "Сыгранная карта должна укладываться в запас энергии"],
    objective: "Сыграй атакующую или защитную карту",
    progressLabel: "Тактика",
    requirement: { kind: "card-played", role: "attack-or-defense" },
    cta: { label: "Выбрать карту", tab: "campaign", target: "hand" }
  },
  {
    id: "survive-enemy-turn",
    title: "Заверши обмен",
    text:
      "Когда защита собрана, заверши ход и переживи показанный приём. Если успеешь добить врага раньше, обмен тоже считается завершённым.",
    tab: "campaign",
    facts: ["Необязательно тратить всю энергию", "Щит принимает ближайший удар", "Ожоги и слабость меняют итог обмена"],
    objective: "Заверши ход или победи до ответа врага",
    progressLabel: "Ход врага",
    requirement: { kind: "turn-ended" },
    cta: { label: "Вернуться в бой", tab: "campaign", target: "end-turn" }
  },
  {
    id: "win-first-battle",
    title: "Доведи бой до победы",
    text:
      "Чередуй защиту и урон, пока здоровье врага не опустится до нуля. Поражение не стирает прогресс обучения — бой можно повторить.",
    tab: "campaign",
    facts: ["Намерение меняется каждый ход", "Слабость снижает входящий урон", "Победа открывает награду разлома"],
    objective: "Победи в первом сюжетном бою",
    progressLabel: "Победа",
    requirement: { kind: "battle-won", origin: "campaign" },
    cta: { label: "Продолжить бой", tab: "campaign", target: "battle" }
  },
  {
    id: "claim-first-reward",
    title: "Забери награду",
    text:
      "После победы забери стеллы и выбери карту, если разлом предлагает выбор. Награда попадет в библиотеку только после подтверждения.",
    tab: "campaign",
    facts: ["Стеллы идут на развитие героинь", "Выбранная карта попадает в библиотеку", "Награду нельзя потерять из-за перехода между вкладками"],
    objective: "Подтверди награду за бой",
    progressLabel: "Награда",
    requirement: { kind: "reward-claimed", source: "battle" },
    cta: { label: "Забрать награду", tab: "campaign", target: "reward" }
  },
  {
    id: "inspect-collection",
    title: "Проверь колоду",
    text:
      "Открой коллекцию и найди полученную карту. Здесь можно менять состав колоды, не опуская его ниже минимального размера.",
    tab: "collection",
    facts: ["Счетчик показывает размер колоды", "Карты вне колоды остаются в библиотеке", "Разные героини поддерживают разные стили"],
    objective: "Открой вкладку коллекции",
    progressLabel: "Колода",
    requirement: { kind: "tab-opened", tab: "collection" },
    cta: { label: "Открыть коллекцию", tab: "collection", target: "collection" }
  }
];

export const worldBriefing = [
  {
    label: "Кто мы",
    text: "Куратор Обсерватории Астреи ведет отряд героинь по записям будущего."
  },
  {
    label: "Где мы",
    text: "Астрея - город вокруг Полярной Башни; первый маршрут идет через Ночной рынок и Сады памяти."
  },
  {
    label: "Зачем сражаемся",
    text: "Ночной Архив крадет имена, меняет победы на удобные версии истории и стирает союзниц."
  },
  {
    label: "Куда идем",
    text: "К сердцу башни, где Королева пустого эфира держит финальную запись первого акта."
  }
];

export const campaignRoadmap = [
  {
    title: "Акт I",
    location: "Ночной рынок / Сады памяти",
    detail: "Текущий вертикальный срез: 10 узлов, две битвы с боссами и первое правило перезаписи."
  },
  {
    title: "Акт II",
    location: "Небесный вокзал",
    detail: "Играбельная зона с поездом разломов, временными билетами, маршрутными развилками и Арбитром."
  },
  {
    title: "Акт III",
    location: "Подводный архив",
    detail: "Играбельная зона про затонувшие записи, давление глубины, выбор Нижнего купола и Сердце утонувшей звезды."
  },
  {
    title: "Акт IV",
    location: "Край кометы",
    detail: "Новая играбельная зона после Нижнего купола: метеорные маршруты, Горение, перигелий и ответ о происхождении Пустой Звезды."
  },
  {
    title: "Финал сезона",
    location: "Сердце башни",
    detail: "Следующая цель после Кометного края: вернуть первого стертого Куратора и закрыть Ночной Архив."
  }
];

export const currencyGuide = [
  {
    label: "Стеллы",
    use: "улучшения героинь и мягкий рост после боев"
  },
  {
    label: "Кристаллы",
    use: "редкие призывы; стартовый запас ограничен"
  },
  {
    label: "Билеты",
    use: "бесплатный разовый призыв без траты кристаллов"
  },
  {
    label: "Сигилы",
    use: "дубликаты и поздняя прокачка, не требуются для первых побед"
  }
];

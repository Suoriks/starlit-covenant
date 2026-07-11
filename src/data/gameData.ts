import type {
  CampaignNode,
  CardDefinition,
  DailyLoginReward,
  DailyQuestDefinition,
  DeckEntry,
  EnemyDefinition,
  Heroine,
  OperationDefinition,
  QuestDefinition,
  SeasonPassMilestone,
  ShopProduct
} from "../game/types";

export const heroines: Heroine[] = [
  {
    id: "aya",
    name: "Ая Мицуки",
    title: "Лунный Разрез",
    role: "Основной атакующий",
    rarity: "SSR",
    archetype: "Burst",
    constellation: "Серп Луны",
    hp: 19,
    passive: "Первая критическая карта боя дает +2 Фокуса.",
    accent: "#d9b45f"
  },
  {
    id: "rin",
    name: "Рин Касуми",
    title: "Сад Туманных Печатей",
    role: "Контроль",
    rarity: "SSR",
    archetype: "Control",
    constellation: "Туманный Сад",
    hp: 18,
    passive: "Первая слабость на боссе длится на 1 заряд дольше.",
    accent: "#8fcbd5"
  },
  {
    id: "elisa",
    name: "Элиса Вейн",
    title: "Золотой Барьер",
    role: "Защитник",
    rarity: "SSR",
    archetype: "Barrier",
    constellation: "Солнечный Щит",
    hp: 24,
    passive: "Каждый третий щит в бою дает 2 контратаки.",
    accent: "#f2c45c"
  },
  {
    id: "mira",
    name: "Мира Сайон",
    title: "Комета На Бис",
    role: "Поддержка урона",
    rarity: "SR",
    archetype: "Tempo",
    constellation: "Кометная Сцена",
    hp: 16,
    passive: "После трех сыгранных карт один раз за бой добирает карту.",
    accent: "#ff6f9f"
  },
  {
    id: "nao",
    name: "Нао Ширабе",
    title: "Семь Струн Орбиты",
    role: "Лекарь",
    rarity: "SR",
    archetype: "Barrier",
    constellation: "Орбитальная Арфа",
    hp: 17,
    passive: "Первое лечение сверх максимума превращается в 4 щита.",
    accent: "#7ddc9b"
  },
  {
    id: "vesta",
    name: "Веста Рэй",
    title: "Пепельный Марш",
    role: "Массовый урон",
    rarity: "SR",
    archetype: "Burst",
    constellation: "Пепельная Комета",
    hp: 18,
    passive: "Горение наносит +1 урон на элитных врагах.",
    accent: "#e75b42"
  },
  {
    id: "yuna",
    name: "Юна Хошино",
    title: "Малый Спутник",
    role: "Призыв",
    rarity: "SR",
    archetype: "Summon",
    constellation: "Малый Спутник",
    hp: 18,
    passive: "Первая атака в бою наносит +2 урона.",
    accent: "#5eb6ff"
  },
  {
    id: "sera",
    name: "Сэра Клайн",
    title: "Зеркальный Протокол",
    role: "Тактическая поддержка",
    rarity: "SSR",
    archetype: "Combo",
    constellation: "Зеркальный Архив",
    hp: 17,
    passive: "Первая исчерпываемая карта боя возвращает 1 энергию.",
    accent: "#a889ff"
  },
  {
    id: "tomoe",
    name: "Томоэ Араши",
    title: "Громовой Укол",
    role: "Темповый атакующий",
    rarity: "R",
    archetype: "Tempo",
    constellation: "Штормовой Путь",
    hp: 15,
    passive: "Первая карта каждого боя стоит на 1 дешевле.",
    accent: "#55d4c0"
  },
  {
    id: "lilia",
    name: "Лилия Форс",
    title: "Сонный Гербарий",
    role: "Ослабления",
    rarity: "R",
    archetype: "Control",
    constellation: "Тихая Роща",
    hp: 15,
    passive: "Первое Горение также накладывает 1 Слабость.",
    accent: "#8bd35d"
  },
  {
    id: "karen",
    name: "Карен Орт",
    title: "Северный Дозор",
    role: "Защитник",
    rarity: "R",
    archetype: "Barrier",
    constellation: "Северный Мост",
    hp: 22,
    passive: "Первая карта щита в каждом бою дает +2 щита.",
    accent: "#b9c7d8"
  },
  {
    id: "iris",
    name: "Ирис Нова",
    title: "Пустая Звезда",
    role: "Универсальная",
    rarity: "UR",
    archetype: "Combo",
    constellation: "Пустая Звезда",
    hp: 20,
    passive: "Адаптирует первую карту боя под самый редкий архетип отряда.",
    accent: "#f0f4ff"
  }
];

export const cards: CardDefinition[] = [
  {
    id: "quick_slash",
    name: "Быстрый удар",
    type: "attack",
    rarity: "R",
    cost: 1,
    attack: 6,
    text: "6 атаки."
  },
  {
    id: "concentration",
    name: "Концентрация",
    type: "skill",
    rarity: "R",
    cost: 1,
    focus: 2,
    draw: 1,
    text: "+2 Фокуса, добрать 1."
  },
  {
    id: "guard_stance",
    name: "Защитная стойка",
    type: "skill",
    rarity: "R",
    cost: 1,
    block: 5,
    text: "5 щита."
  },
  {
    id: "barrier",
    name: "Барьер",
    type: "skill",
    rarity: "R",
    cost: 2,
    block: 12,
    text: "12 щита."
  },
  {
    id: "spark",
    name: "Искра",
    type: "attack",
    rarity: "R",
    cost: 1,
    attack: 4,
    energy: 1,
    text: "4 атаки. Если враг ослаблен, +1 энергия."
  },
  {
    id: "weak_spot",
    name: "Слабое место",
    type: "attack",
    rarity: "R",
    cost: 1,
    attack: 3,
    weak: 1,
    text: "3 атаки, 1 Слабость."
  },
  {
    id: "respite",
    name: "Передышка",
    type: "skill",
    rarity: "R",
    cost: 1,
    heal: 4,
    exhaust: true,
    text: "Восстановить 4 ОЗ. Исчерпать."
  },
  {
    id: "dash",
    name: "Рывок",
    type: "skill",
    rarity: "R",
    cost: 0,
    draw: 1,
    costDown: 1,
    exhaust: true,
    text: "Добрать 1. Следующая карта стоит на 1 меньше. Исчерпать."
  },
  {
    id: "lunar_cut",
    name: "Лунный Разрез",
    heroineId: "aya",
    art: "assets/cards/lunar_cut.png",
    type: "attack",
    rarity: "SSR",
    cost: 2,
    attack: 16,
    focus: 1,
    text: "16 атаки, +1 Фокус."
  },
  {
    id: "mist_seal",
    name: "Сад Туманных Печатей",
    heroineId: "rin",
    art: "assets/cards/mist_seal.png",
    type: "skill",
    rarity: "SSR",
    cost: 1,
    weak: 2,
    draw: 1,
    text: "2 Слабости, добрать 1."
  },
  {
    id: "golden_barrier",
    name: "Золотой Барьер",
    heroineId: "elisa",
    art: "assets/cards/golden_barrier.png",
    type: "skill",
    rarity: "SSR",
    cost: 2,
    block: 15,
    fortify: 2,
    text: "15 щита, +2 Стойкость."
  },
  {
    id: "comet_encore",
    name: "Комета На Бис",
    heroineId: "mira",
    art: "assets/cards/comet_encore.png",
    type: "skill",
    rarity: "SR",
    cost: 1,
    draw: 2,
    energy: 1,
    exhaust: true,
    text: "Добрать 2, +1 энергия. Исчерпать."
  },
  {
    id: "seven_strings",
    name: "Семь Струн Орбиты",
    heroineId: "nao",
    art: "assets/cards/seven_strings.png",
    type: "skill",
    rarity: "SR",
    cost: 1,
    heal: 7,
    block: 4,
    text: "7 лечения, 4 щита."
  },
  {
    id: "ash_march",
    name: "Пепельный Марш",
    heroineId: "vesta",
    art: "assets/cards/ash_march.png",
    type: "attack",
    rarity: "SR",
    cost: 2,
    attack: 12,
    burn: 4,
    text: "12 атаки, 4 Горения."
  },
  {
    id: "small_satellite",
    name: "Малый Спутник",
    heroineId: "yuna",
    art: "assets/cards/small_satellite.png",
    type: "skill",
    rarity: "SR",
    cost: 1,
    attack: 5,
    draw: 1,
    text: "5 атаки, добрать 1."
  },
  {
    id: "mirror_protocol",
    name: "Зеркальный Протокол",
    heroineId: "sera",
    art: "assets/cards/mirror_protocol.png",
    type: "skill",
    rarity: "SSR",
    cost: 0,
    draw: 2,
    focus: 1,
    exhaust: true,
    text: "Добрать 2, +1 Фокус. Исчерпать."
  },
  {
    id: "thunder_sting",
    name: "Громовой Укол",
    heroineId: "tomoe",
    art: "assets/cards/thunder_sting.png",
    type: "attack",
    rarity: "R",
    cost: 1,
    attack: 7,
    text: "7 атаки."
  },
  {
    id: "sleepy_herbarium",
    name: "Сонный Гербарий",
    heroineId: "lilia",
    art: "assets/cards/sleepy_herbarium.png",
    type: "skill",
    rarity: "R",
    cost: 1,
    weak: 1,
    burn: 2,
    text: "1 Слабость, 2 Горения."
  },
  {
    id: "northern_watch",
    name: "Северный Дозор",
    heroineId: "karen",
    art: "assets/cards/northern_watch.png",
    type: "skill",
    rarity: "R",
    cost: 1,
    block: 7,
    fortify: 1,
    text: "7 щита, +1 Стойкость."
  },
  {
    id: "empty_star",
    name: "Пустая Звезда",
    heroineId: "iris",
    art: "assets/cards/empty_star.png",
    type: "ultimate",
    rarity: "UR",
    cost: 2,
    attack: 10,
    block: 10,
    draw: 1,
    text: "10 атаки, 10 щита, добрать 1."
  }
];

export const starterDeck: DeckEntry[] = [
  { cardId: "quick_slash", count: 4 },
  { cardId: "concentration", count: 2 },
  { cardId: "guard_stance", count: 4 },
  { cardId: "barrier", count: 2 },
  { cardId: "spark", count: 3 },
  { cardId: "weak_spot", count: 2 },
  { cardId: "respite", count: 2 },
  { cardId: "dash", count: 1 }
];

export const enemyDefinitions: EnemyDefinition[] = [
  {
    id: "street_duelist",
    name: "Уличный дуэлянт",
    type: "normal",
    hp: 32,
    armor: 0,
    accent: "#55d4c0",
    special: "Каждый 3-й ход наносит усиленный удар.",
    reward: { stella: 12, crystals: 40 },
    intents: [
      { label: "Точный выпад", damage: 6 },
      { label: "Смена стойки", damage: 6 },
      { label: "Комбо-выпад", damage: 9 }
    ]
  },
  {
    id: "scout_drone",
    name: "Дрон-разведчик",
    type: "normal",
    hp: 26,
    armor: 0,
    accent: "#5eb6ff",
    special: "После атаки получает щит.",
    reward: { stella: 12, crystals: 40 },
    intents: [
      { label: "Сканирующий луч", damage: 5, shield: 2 },
      { label: "Стабилизация", damage: 5, shield: 2 }
    ]
  },
  {
    id: "possessed_doll",
    name: "Одержимая кукла",
    type: "normal",
    hp: 38,
    armor: 1,
    accent: "#ff6f9f",
    special: "Пугающий ритм накладывает слабость.",
    reward: { stella: 15, crystals: 60, cardChoice: true },
    intents: [
      { label: "Рваный поклон", damage: 7 },
      { label: "Стеклянный шепот", damage: 4, weak: 1 }
    ]
  },
  {
    id: "neon_ninja",
    name: "Неоновый ниндзя",
    type: "elite",
    hp: 44,
    armor: 0,
    accent: "#a889ff",
    special: "Атакует дважды и срывает темп.",
    reward: { stella: 25, crystals: 80, cardChoice: true },
    intents: [
      { label: "Двойной след", damage: 6, hits: 2 },
      { label: "Дымовой рывок", damage: 5, energyTax: 1 },
      { label: "Двойной след", damage: 6, hits: 2 },
      { label: "Уклонение", shield: 8 }
    ]
  },
  {
    id: "archive_golem",
    name: "Архивный голем",
    type: "elite",
    hp: 54,
    armor: 1,
    accent: "#f2c45c",
    special: "Толстая броня и регулярный щит.",
    reward: { stella: 28, crystals: 80 },
    intents: [
      { label: "Каменный пресс", damage: 9 },
      { label: "Опись повреждений", damage: 6 },
      { label: "Архивная печать", shield: 6 }
    ]
  },
  {
    id: "mirror_witch",
    name: "Ведьма зеркал",
    type: "elite",
    hp: 58,
    armor: 0,
    accent: "#d9b45f",
    special: "Отражает часть первого удара через давление уроном.",
    reward: { stella: 30, crystals: 100 },
    intents: [
      { label: "Осколочный взгляд", damage: 10 },
      { label: "Зеркальный налог", damage: 7, weak: 1 },
      { label: "Осколочный взгляд", damage: 10 }
    ]
  },
  {
    id: "sky_railway_arbiter",
    name: "Босс: Арбитр Небесного вокзала",
    type: "boss",
    hp: 72,
    armor: 0,
    accent: "#75e4ff",
    special: "Сверяет выбранную подготовку и отвечает на все метки, оставленные по пути к Нулевой платформе.",
    reward: { stella: 90, crystals: 220, tickets: 1, cardChoice: true },
    intents: [
      { label: "Проверка билета", damage: 7 },
      { label: "Печать платформы", damage: 5, shield: 5 },
      { label: "Суд расписания", damage: 6, energyTax: 1 },
      { label: "Вердикт маршрута", damage: 4, hits: 2 }
    ]
  },
  {
    id: "abyss_scribe",
    name: "Писец Подводного архива",
    type: "elite",
    hp: 62,
    armor: 0,
    accent: "#3fb7ff",
    special: "Проверяет, умеет ли отряд держать щит под давлением глубины.",
    reward: { stella: 42, crystals: 120, cardChoice: true },
    intents: [
      { label: "Соленый нажим", damage: 7 },
      { label: "Чернильный прилив", damage: 5, weak: 1 },
      { label: "Сжатие купола", damage: 6, energyTax: 1 },
      { label: "Всплывающая печать", shield: 7 }
    ]
  },
  {
    id: "oxygen_warden",
    name: "Надсмотрщик кислородной башни",
    type: "elite",
    hp: 58,
    armor: 0,
    accent: "#9bd8ff",
    special: "Превращает оставшуюся энергию игрока в защиту, заставляя тратить ход до конца.",
    reward: { stella: 46, crystals: 130, cardChoice: true },
    intents: [
      { label: "Счетчик вдохов", damage: 6, shield: 3 },
      { label: "Долговой клапан", damage: 5, energyTax: 1 },
      { label: "Стеклянный скафандр", shield: 9 },
      { label: "Срыв подачи", damage: 8 }
    ]
  },
  {
    id: "echo_reef_siren",
    name: "Сирена обратного эха",
    type: "elite",
    hp: 66,
    armor: 0,
    accent: "#ff7a7f",
    special: "Наказывает пустой резонанс и раскрывается против подготовленного Фокуса.",
    reward: { stella: 52, crystals: 140, tickets: 1, cardChoice: true },
    intents: [
      { label: "Песня обратного хода", damage: 7, weak: 1 },
      { label: "Коралловый рывок", damage: 6, hits: 2 },
      { label: "Эхо-панцирь", shield: 8 },
      { label: "Срыв резонанса", damage: 8, energyTax: 1 }
    ]
  },
  {
    id: "drowned_star_heart",
    name: "Босс: Сердце утонувшей звезды",
    type: "boss",
    hp: 96,
    armor: 0,
    accent: "#8fd9ff",
    special: "Выбор Нижнего купола меняет старт; архивный барьер раскрывается на 70% и 35% HP.",
    reward: { stella: 120, crystals: 260, tickets: 1, cardChoice: true },
    intents: [
      { label: "Пульс купола", damage: 8, shield: 4 },
      { label: "Соль в легких", damage: 6, energyTax: 1 },
      { label: "Имена всплывают", damage: 5, hits: 2 },
      { label: "Архивный барьер", shield: 12 }
    ]
  },
  {
    id: "comet_cartographer",
    name: "Картограф хвоста кометы",
    type: "elite",
    hp: 68,
    armor: 0,
    accent: "#ff9a6a",
    special: "Закрывается метеорным щитом, если игрок не направляет осколки через Горение.",
    reward: { stella: 58, crystals: 150, cardChoice: true },
    intents: [
      { label: "Красная линза", damage: 7, shield: 3 },
      { label: "Разметка орбиты", damage: 5, energyTax: 1 },
      { label: "Метеорный зонт", shield: 10 },
      { label: "Срыв траектории", damage: 8 }
    ]
  },
  {
    id: "perihelion_dancer",
    name: "Танцовщица перигелия",
    type: "elite",
    hp: 72,
    armor: 0,
    accent: "#55d4c0",
    special: "Проверяет точную трату энергии: почти пустой ход раздувает Горение, осторожный ход режет темп.",
    reward: { stella: 62, crystals: 160, tickets: 1, cardChoice: true },
    intents: [
      { label: "Пируэт хвоста", damage: 6, hits: 2 },
      { label: "Пауза перигелия", damage: 7, weak: 1 },
      { label: "Стеклянная сцена", shield: 9 },
      { label: "Солнечный рывок", damage: 10 }
    ]
  },
  {
    id: "comet_sister",
    name: "Босс: Сестра кометы",
    type: "boss",
    hp: 62,
    armor: 0,
    accent: "#e75b42",
    special: "Босс Пепельной сцены: проверяет щит против огня и добивание через броню.",
    reward: { stella: 60, crystals: 160, tickets: 1, cardChoice: true },
    intents: [
      { label: "Кометный поклон", damage: 7 },
      { label: "Пепельная метка", damage: 4, weak: 1, burn: 2 },
      { label: "Две орбиты", damage: 4, hits: 2 },
      { label: "Пепельный плащ", shield: 7 }
    ]
  },
  {
    id: "comet_sister_finale",
    name: "Босс: Сестра кометы",
    type: "boss",
    hp: 104,
    armor: 0,
    accent: "#e75b42",
    special: "Раскрывает перигелий на 66% HP и ломает орбиту метеорным ударом на 33% HP.",
    reward: { stella: 140, crystals: 300, tickets: 1, cardChoice: true },
    intents: [
      { label: "Кометный поклон", damage: 9 },
      { label: "Пепельная метка", damage: 5, weak: 1, burn: 2 },
      { label: "Две орбиты", damage: 5, hits: 2 },
      { label: "Плащ перигелия", shield: 12 }
    ]
  },
  {
    id: "void_queen",
    name: "Босс: Королева пустого эфира",
    type: "boss",
    hp: 82,
    armor: 0,
    accent: "#f0f4ff",
    special: "Если команда теряет темп, Ночной Архив переписывает победу в поражение.",
    reward: { stella: 100, crystals: 320, tickets: 1 },
    intents: [
      { label: "Перезапись через 2 хода", damage: 8 },
      { label: "Фантомный приказ: щит +4", damage: 6, shield: 4 },
      { label: "Налог эфира: -1 энергия", damage: 5, energyTax: 1 }
    ]
  }
];

export const storyChapters = [
  {
    id: "prologue",
    title: "Пролог: Тринадцатый удар",
    district: "Обсерватория Полярной Башни",
    text:
      "В 04:17 башенные часы бьют тринадцать раз. На стол Куратора падает белая карта с лицом Ирис и предупреждением: через три часа город забудет 2341 человека."
  },
  {
    id: "market",
    title: "Акт I: Люди, которых нет в списках",
    district: "Штормовой район",
    text:
      "Отряд идёт за живым свидетелем Падения Башни. Ночной Архив посылает дронов, курьера и Королеву эфира, чтобы запустить протокол «Тихая заря» до рассвета."
  },
  {
    id: "archive",
    title: "Акт II: Последний поезд вниз",
    district: "Небесный вокзал",
    text:
      "Сэра вскрывает расписание тайных рейсов: вычеркнутых горожан вывозят на Нулевую платформу. Команда садится в поезд, пока тот не увёз последнего свидетеля."
  },
  {
    id: "drowned-city",
    title: "Акт III: Город под городом",
    district: "Сады памяти",
    text:
      "Под садами лежат затопленные кварталы и подлинный журнал пожарной бригады. Веста спускается за именем командира, которого бросили у запертых дверей Башни."
  },
  {
    id: "comet-edge",
    title: "Акт IV: Дом до Архива",
    district: "Кометный край",
    text:
      "След ведёт в приют, где выросли Ирис и первый Куратор Элиан. Здесь хранится его исходная подпись — единственный ключ, способный остановить «Тихую зарю»."
  }
];

export const campaignNodes: CampaignNode[] = [
  {
    id: "node_01_duelist",
    title: "Первый разлом",
    district: "Ночной рынок",
    story:
      "В 04:23 вывески Ночного рынка гаснут вокруг чайной лавки Мако Лин. На её двери уже висит белая печать: «Житель не обнаружен».",
    scene: {
      heroineId: "yuna",
      mood: "04:23 — чайная лавка под белой печатью",
      line: "Мако держит оригинал вызова пожарных в ночь Падения. Дуэлянт пришёл за ней, не за нами. Я отвлеку его спутником — выведите хозяйку через кухню.",
      stakes: "Если Мако исчезнет, у команды не останется живого свидетеля приказа запереть Полярную Башню.",
      choices: ["Юна отвлекает дуэлянта", "Куратор выводит Мако"]
    },
    kind: "battle",
    enemyId: "street_duelist",
    reward: { stella: 12, crystals: 40, exp: 35 }
  },
  {
    id: "node_02_drone",
    title: "Слепой наблюдатель",
    district: "Трамвайная арка",
    story:
      "Мако успевает назвать номер пожарного рейса, но над трамваем зависает служебный дрон. Он собирает голоса пассажиров для поддельного согласия на эвакуацию.",
    scene: {
      heroineId: "karen",
      mood: "04:31 — трамвай застрял над каналом",
      line: "Дрон уже склеил двадцать голосов в одно «я согласен». Прикрой пассажиров. Я собью передатчик, пока он не подписал ими билет на Нулевую платформу.",
      stakes: "Запись докажет, что людей вывозят не добровольно, и укажет номер тайного рейса.",
      choices: ["Закрыть окна щитом", "Бить по передатчику"]
    },
    kind: "battle",
    enemyId: "scout_drone",
    reward: { stella: 12, crystals: 40, exp: 35 }
  },
  {
    id: "node_03_doll",
    title: "Кукольный павильон",
    district: "Сады памяти",
    story:
      "В запертом павильоне играет детский свисток Ирис. Кукла в выцветшей форме снова и снова произносит: «Элиан, не закрывай двери».",
    scene: {
      heroineId: "rin",
      mood: "04:46 — павильон списанного реквизита",
      line: "Кукла не предсказывает будущее. Она доигрывает запись, которую кто-то оборвал двенадцать лет назад. Ирис узнала свисток — значит, голос тоже её.",
      stakes: "Внутри куклы спрятана первая половина аварийной записи Падения Башни.",
      choices: ["Снять печати Рин", "Сохранить голос Ирис"]
    },
    kind: "battle",
    enemyId: "possessed_doll",
    reward: { stella: 15, crystals: 60, exp: 45, cardChoice: true }
  },
  {
    id: "node_04_ninja",
    title: "Неоновая погоня",
    district: "Штормовой мост",
    story:
      "Курьер вырывает звуковой цилиндр из куклы и уходит на Штормовой мост. До разведения пролёта остаётся девяносто секунд.",
    scene: {
      heroineId: "tomoe",
      mood: "04:49 — мост разводится под ногами",
      line: "Он быстрый, но проверяет карман после каждого прыжка. На третьем оглянется. Я заберу цилиндр, а ты не дай мосту решить, кто из нас умеет летать.",
      stakes: "Без цилиндра нельзя восстановить приказ, который слышала Ирис перед катастрофой.",
      choices: ["Перехватить на третьем прыжке", "Заблокировать дальний пролёт"]
    },
    kind: "battle",
    enemyId: "neon_ninja",
    reward: { stella: 25, crystals: 80, exp: 65, cardChoice: true }
  },
  {
    id: "node_05_golem",
    title: "Опись невозможного",
    district: "Нижний архив",
    story:
      "Цилиндр открывает служебный лифт. Внизу голем штампует 2341 карточку умерших — на каждой адрес живого человека и время удаления: 07:17.",
    scene: {
      heroineId: "elisa",
      mood: "05:02 — типография под ратушей",
      line: "Здесь карточка Мако. И моя. Архив не ошибся — он заранее оформил нас мёртвыми. Срываем печати, пока голем не разнёс приговоры по городу.",
      stakes: "Опись раскрывает масштаб «Тихой зари» и точное время запуска протокола.",
      choices: ["Разбить штамповочный пресс", "Унести список приговорённых"]
    },
    kind: "battle",
    enemyId: "archive_golem",
    reward: { stella: 28, crystals: 80, exp: 70 }
  },
  {
    id: "node_06_observatory",
    title: "Костер обсерватории",
    district: "Разбитый купол",
    story:
      "В Разбитом куполе Мира соединяет две половины записи. На фоне сирен слышен спокойный мужской голос: «Закрыть восточные двери. Подпись: Куратор Элиан».",
    scene: {
      heroineId: "mira",
      mood: "05:14 — одна горелка и плохая правда",
      line: "Я обычно объявляю антракт веселее. Элиан запер пожарных внутри Башни, а потом вырезал свой приказ из городской записи. Выбирай приём — дальше нас уже ждут.",
      stakes: "Команда сохраняет копию приказа и готовит колоду к прорыву в Галерею контрактов.",
      choices: ["Взять быстрый приём", "Укрепить защиту"]
    },
    kind: "event",
    reward: { stella: 18, crystals: 80, exp: 50, cardChoice: true }
  },
  {
    id: "node_07_witch",
    title: "Зеркальная ведьма",
    district: "Галерея контрактов",
    story:
      "Ведьма показывает сто вариантов ночи. В девяноста девяти Куратор бросает Мако и успевает спасти больше людей — но ни один спасённый не помнит своего имени.",
    scene: {
      heroineId: "sera",
      mood: "05:27 — зал удобных решений",
      line: "Архив считает человека помехой в расчёте. Очень аккуратная математика. Я внесу одну переменную, которой у него нет: мы не отдадим Мако.",
      stakes: "Победа откроет неизменённую запись о пожарной бригаде Весты.",
      choices: ["Сломать лучший прогноз", "Защитить единственного свидетеля"]
    },
    kind: "battle",
    enemyId: "mirror_witch",
    reward: { stella: 30, crystals: 100, exp: 75 }
  },
  {
    id: "node_08_sister",
    title: "Сестра кометы",
    district: "Пепельная сцена",
    story:
      "За зеркалом хранится чёрный ящик седьмой пожарной бригады. Его сторожит Сестра кометы — боевая копия капитана Реи Нолл.",
    scene: {
      heroineId: "vesta",
      mood: "05:39 — голос капитана за огнём",
      line: "Рея учила меня не спорить с пожаром, а искать, что он защищает. Эта копия держит дверь, у которой погибла настоящая бригада. Я открою её сама.",
      stakes: "Чёрный ящик назовёт тех, кто остался за запертыми дверями, и направление тайной эвакуации.",
      choices: ["Идти за Вестой в огонь", "Снять защиту с чёрного ящика"]
    },
    kind: "boss",
    enemyId: "comet_sister",
    reward: { stella: 60, crystals: 160, tickets: 1, exp: 120 }
  },
  {
    id: "node_09_signal",
    title: "Сигнал без имени",
    district: "Полярный лифт",
    story:
      "В чёрном ящике Ирис слышит себя: она держит восточную дверь и кричит Элиану, чтобы тот отменил приказ. Следующая минута записи вырезана.",
    scene: {
      heroineId: "iris",
      mood: "05:52 — лифт узнаёт белую карту",
      line: "Я была там. Не оружием, не картой — человеком. Элиан услышал меня и всё равно закрыл дверь. Я хочу вспомнить остальное, но не одна.",
      stakes: "Голос Ирис даёт доступ к сердцу Башни, где Королева эфира готовит запуск «Тихой зари».",
      choices: ["Ответить: «Мы рядом»", "Открыть аварийный канал"]
    },
    kind: "event",
    reward: { stella: 30, crystals: 160, memorySigils: 20, exp: 80 }
  },
  {
    id: "node_10_queen",
    title: "Королева пустого эфира",
    district: "Сердце башни",
    story:
      "Королева запускает пробный удар «Тихой зари»: Мако на секунду исчезает с камер и из речи команды. До полного запуска остаётся час и девять минут.",
    scene: {
      heroineId: "iris",
      mood: "06:08 — секундная стрелка идёт назад",
      line: "Она предлагает безопасный город: без свидетелей, без виновных, без меня. Разбейте часы. Я удержу имя Мако, пока вы не вернёте ей время.",
      stakes: "Победа остановит пробный запуск и откроет расписание поездов, на которых Архив вывозит приговорённых.",
      choices: ["Разбить часы протокола", "Удержать имя Мако"]
    },
    kind: "boss",
    enemyId: "void_queen",
    reward: { stella: 100, crystals: 320, tickets: 1, memorySigils: 40, exp: 180 }
  }
];

export const questDefinitions: QuestDefinition[] = [
  {
    id: "q_first_rift",
    title: "Первый контракт",
    description: "Стабилизировать 1 разлом кампании.",
    metric: "battlesWon",
    target: 1,
    reward: { stella: 40, crystals: 120, exp: 30 }
  },
  {
    id: "q_card_flow",
    title: "Ритм колоды",
    description: "Сыграть 12 карт в боях.",
    metric: "cardsPlayed",
    target: 12,
    reward: { stella: 35, crystals: 80, exp: 35 }
  },
  {
    id: "q_first_summon",
    title: "Зов созвездий",
    description: "Выполнить 3 призыва на баннере.",
    metric: "summons",
    target: 3,
    reward: { stella: 30, crystals: 160, exp: 30 }
  },
  {
    id: "q_wider_roster",
    title: "Разные фракции",
    description: "Собрать 5 героинь в коллекции.",
    metric: "collectionSize",
    target: 5,
    reward: { stella: 60, memorySigils: 25, exp: 60 }
  },
  {
    id: "q_deck_growth",
    title: "Полевой тюнинг",
    description: "Довести боевую колоду до 23 карт.",
    metric: "deckSize",
    target: 23,
    reward: { stella: 80, crystals: 120, exp: 55 }
  },
  {
    id: "q_first_boss",
    title: "Память босса",
    description: "Победить 1 босса акта.",
    metric: "bossesDefeated",
    target: 1,
    reward: { stella: 90, crystals: 240, tickets: 1, exp: 90 }
  },
  {
    id: "q_archive_events",
    title: "Следы Пустой Звезды",
    description: "Разобрать 2 сюжетных события.",
    metric: "eventsResolved",
    target: 2,
    reward: { stella: 70, memorySigils: 30, exp: 80 }
  }
];

export const dailyLoginRewards: DailyLoginReward[] = [
  {
    day: 1,
    title: "Пыль обсерватории",
    reward: { stella: 20, crystals: 40, exp: 12 }
  },
  {
    day: 2,
    title: "Сигил наставника",
    reward: { stella: 25, memorySigils: 8, exp: 14 }
  },
  {
    day: 3,
    title: "Малый билет",
    reward: { stella: 30, crystals: 60, tickets: 1, exp: 18 }
  },
  {
    day: 4,
    title: "Архивный ключ",
    reward: { stella: 35, memorySigils: 12, exp: 22 }
  },
  {
    day: 5,
    title: "Звездный запас",
    reward: { stella: 45, crystals: 100, exp: 28 }
  },
  {
    day: 6,
    title: "Пульс созвездий",
    reward: { stella: 60, memorySigils: 20, exp: 34 }
  },
  {
    day: 7,
    title: "Недельный контракт",
    reward: { stella: 90, crystals: 180, tickets: 1, memorySigils: 25, exp: 45 }
  }
];

export const dailyQuestDefinitions: DailyQuestDefinition[] = [
  {
    id: "daily_stabilize_rift",
    title: "Стабилизация смены",
    description: "Выиграть 1 бой кампании сегодня.",
    metric: "battlesWon",
    target: 1,
    reward: { stella: 28, crystals: 45, exp: 18 }
  },
  {
    id: "daily_card_flow",
    title: "Полевой темп",
    description: "Сыграть 8 карт в боях сегодня.",
    metric: "cardsPlayed",
    target: 8,
    reward: { stella: 22, crystals: 35, exp: 16 }
  },
  {
    id: "daily_constellation_call",
    title: "Короткий зов",
    description: "Сделать 1 призыв сегодня.",
    metric: "summons",
    target: 1,
    reward: { stella: 20, memorySigils: 10, exp: 16 }
  },
  {
    id: "daily_operation_report",
    title: "Отчет куратору",
    description: "Закрыть 1 операцию сегодня.",
    metric: "operationsCleared",
    target: 1,
    reward: { stella: 34, crystals: 55, exp: 20 }
  }
];

export const seasonPassMilestones: SeasonPassMilestone[] = [
  {
    level: 1,
    xp: 0,
    title: "Пробуждение куратора",
    freeReward: { stella: 40, crystals: 80, exp: 20 },
    premiumReward: { stella: 70, crystals: 120, memorySigils: 15, exp: 30 }
  },
  {
    level: 2,
    xp: 180,
    title: "Пыль ночного рынка",
    freeReward: { stella: 55, crystals: 100, exp: 35 },
    premiumReward: { stella: 90, crystals: 160, tickets: 1, exp: 40 }
  },
  {
    level: 3,
    xp: 420,
    title: "Контракт созвездий",
    freeReward: { stella: 70, memorySigils: 20, exp: 45 },
    premiumReward: { stella: 110, crystals: 220, memorySigils: 35, exp: 55 }
  },
  {
    level: 4,
    xp: 720,
    title: "Архивный ключ",
    freeReward: { stella: 90, crystals: 180, exp: 55 },
    premiumReward: { stella: 140, crystals: 280, tickets: 1, exp: 70 }
  },
  {
    level: 5,
    xp: 1080,
    title: "Пепельная сцена",
    freeReward: { stella: 120, memorySigils: 30, exp: 70 },
    premiumReward: { stella: 180, crystals: 360, memorySigils: 55, exp: 90 }
  },
  {
    level: 6,
    xp: 1500,
    title: "Пустая Звезда",
    freeReward: { stella: 160, crystals: 260, tickets: 1, exp: 100 },
    premiumReward: { stella: 260, crystals: 520, tickets: 2, memorySigils: 80, exp: 130 }
  }
];

export const operationDefinitions: OperationDefinition[] = [
  {
    id: "op_night_market_patrol",
    title: "Патруль Ночного рынка",
    district: "Штормовой район",
    threat: "low",
    unlockGate: "start",
    recommendedArchetypes: ["Tempo", "Barrier"],
    masteryLabel: "Патруль рынка",
    recommendedPower: 220,
    scoreTarget: 320,
    modifier: "Первая зачистка дня даёт больше стеллы; слаженный отряд повышает итоговую оценку.",
    description:
      "После спасения Мако вокруг рынка остаются белые печати. Патруль срывает их до того, как они успеют вычеркнуть новые лавки.",
    reward: { stella: 45, crystals: 70, exp: 35 }
  },
  {
    id: "op_archive_lockdown",
    title: "Карантин Зеркального архива",
    district: "Сады памяти",
    threat: "medium",
    unlockGate: "actTwoMiniBoss",
    recommendedArchetypes: ["Control", "Barrier"],
    masteryLabel: "Печать архива",
    recommendedPower: 420,
    scoreTarget: 620,
    modifier: "Контроль и защитные героини повышают оценку операции.",
    description:
      "Зеркала снова подменяют указатели к восточному сектору. Отряд держит двери, пока Ирис сверяет их с картой спасённых жителей.",
    reward: { stella: 70, crystals: 120, memorySigils: 18, exp: 55 }
  },
  {
    id: "op_void_elevator",
    title: "Восхождение пустого лифта",
    district: "Полярная башня",
    threat: "high",
    unlockGate: "actThreeBoss",
    recommendedArchetypes: ["Burst", "Combo", "Summon"],
    masteryLabel: "Этаж башни",
    recommendedPower: 700,
    scoreTarget: 980,
    modifier: "Высокий риск: боссы, UR/SSR контракты и улучшения дают максимальный вклад.",
    description:
      "Пустой лифт каждый раз останавливается на других служебных этажах Башни. На верхних площадках остаются охранные копии Королевы эфира.",
    reward: { stella: 110, crystals: 180, tickets: 1, memorySigils: 35, exp: 85 }
  },
  {
    id: "op_lower_dome_relay",
    title: "Ретранслятор Нижнего купола",
    district: "Подводный архив",
    threat: "medium",
    unlockGate: "actThreeBoss",
    endgame: true,
    recommendedArchetypes: ["Control", "Tempo"],
    masteryLabel: "Глубинная смена",
    recommendedPower: 760,
    scoreTarget: 1060,
    modifier: "Фокус и контроль повышают счёт; первая победа даёт билет кометного призыва.",
    description:
      "Ночные ретрансляторы всё ещё глушат имена восточного сектора. Каждая смена поднимает на поверхность ещё одну страницу подлинного журнала.",
    reward: { stella: 120, crystals: 190, memorySigils: 38, exp: 95 },
    firstClearReward: { stella: 40, crystals: 80, tickets: 1, exp: 35 }
  },
  {
    id: "op_comet_tail_salvage",
    title: "Сбор хвоста кометы",
    district: "Кометный край",
    threat: "high",
    unlockGate: "actFourBoss",
    endgame: true,
    recommendedArchetypes: ["Tempo", "Burst", "Combo"],
    masteryLabel: "Кометный ранг",
    recommendedPower: 880,
    scoreTarget: 1320,
    modifier: "Темп, Горение и быстрые атаки дают лучший счёт; первая победа приносит билет и сигилы Элиана.",
    description:
      "В хвосте кометы застряли обрывки писем Элиана к Ирис. Отряд собирает их раньше картографов Архива и возвращает Селене утраченные страницы.",
    reward: { stella: 150, crystals: 240, memorySigils: 45, exp: 120 },
    firstClearReward: { stella: 60, crystals: 120, tickets: 1, memorySigils: 20, exp: 55 }
  },
  {
    id: "op_elian_trace",
    title: "След Элиана",
    district: "Полярная орбита",
    threat: "high",
    unlockGate: "actFourBoss",
    endgame: true,
    recommendedArchetypes: ["Summon", "Control", "Barrier"],
    masteryLabel: "След первого Куратора",
    recommendedPower: 1080,
    scoreTarget: 1580,
    modifier: "Развитая коллекция и защитные сборки повышают счёт; повторные победы растят рейтинг мастерства.",
    description:
      "После рассвета в Полярной орбите остаются фрагменты признания Элиана. Защитные карты удерживают их от стирания, пока Ирис собирает полную запись.",
    reward: { stella: 180, crystals: 300, tickets: 1, memorySigils: 60, exp: 150 },
    firstClearReward: { stella: 80, crystals: 180, tickets: 1, memorySigils: 30, exp: 70 }
  }
];

export const shopProducts: ShopProduct[] = [
  {
    id: "founder_archive",
    title: "Косметика основателя: Ночной Архив",
    type: "cosmetic",
    priceUsd: 14.99,
    description: "Опциональный supporter-набор: костюм, рубашка карт, артбук и музыка без боевого преимущества.",
    contents: ["костюм Ирис Ночного Архива", "анимированная рубашка Ночного Архива", "цифровой артбук", "саундтрек акта", "имя в титрах Стены основателей"],
    disabledReason: "В прототипе кнопка записывает предпросмотр; релизная версия должна идти через Steam checkout."
  },
  {
    id: "artbook_soundtrack",
    title: "Цифровой артбук и саундтрек",
    type: "cosmetic",
    priceUsd: 7.99,
    description: "Отдельная покупка для игроков, которым важны персонажи, музыка и лор Астреи.",
    contents: ["40 страниц концепт-арта", "12 треков первого акта", "комментарии художника", "набор обоев"],
    disabledReason: "Контент требует финальной обложки, EULA и проверки региональных цен."
  },
  {
    id: "season_pass_01",
    title: "Сезонный пропуск: Расколотое небо",
    type: "pass",
    priceUsd: 9.99,
    description: "Платная дорожка с косметикой и удобными материалами. Сюжет, PvE и ключевые карты не продаются за деньги.",
    contents: ["костюм для Юны", "косметическая рубашка карты", "портретные рамки", "материалы без эксклюзивной силы"],
    disabledReason: "Сезонный пропуск требует финального liveops-календаря, refund policy и юридической проверки."
  },
  {
    id: "charity_starlight",
    title: "Благотворительный набор Звездного света",
    type: "charity",
    priceUsd: 7.99,
    description: "Отдельный charity SKU для будущей кампании с проверенным партнером и раскрытыми условиями.",
    contents: ["эксклюзивная рамка профиля", "эффект призыва Звездного света", "набор обоев"],
    charityEligible: true,
    disabledReason: "Благотворительный SKU заблокирован до утверждения партнера, региона, базы расчета и отчетности."
  },
  {
    id: "cosmetic_lunar",
    title: "Косметический набор Лунной Академии",
    type: "cosmetic",
    priceUsd: 5.99,
    description: "Косметический набор без боевого преимущества.",
    contents: ["рубашка карты Лунной Академии", "иконка профиля Аи", "2 анимированных эффекта карты"],
    disabledReason: "Косметика требует финального character art и рейтинговой проверки."
  }
];

export const rarityOrder: Record<string, number> = {
  R: 1,
  SR: 2,
  SSR: 3,
  UR: 4
};

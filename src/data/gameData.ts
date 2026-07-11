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
      "В 04:17 первого дня Куратор узнаёт точный план Элиана: завтра в 07:17, когда истечёт срок секретности дела о Падении Башни, «Тихая заря» удалит записи 2341 человека и заставит город перестать их узнавать. Для двухключевой отмены нужны автономная запись Мако и исходная подпись Элиана."
  },
  {
    id: "market",
    title: "Акт I: Люди, которых нет в списках",
    district: "Штормовой район",
    text:
      "Отряд спасает Мако — единственную гражданскую свидетельницу приказа Элиана — и её автономный самописец. По дороге команда устанавливает триггер и эффект стирания, доказывает монтаж обычной эвакуационной инструкции Ирис и узнаёт, почему подписанные карты переживают правки главного реестра."
  },
  {
    id: "archive",
    title: "Акт II: Последний поезд вниз",
    district: "Небесный вокзал",
    text:
      "На Небесной железной дороге Леви аутентифицирует только служебный код на записи Мако, не выдавая себя за второго свидетеля. Команда останавливает тайный поезд, освобождает 203 пассажиров и спускается за технической схемой двухключевой отмены."
  },
  {
    id: "drowned-city",
    title: "Акт III: Город под городом",
    district: "Сады памяти",
    text:
      "В затопленном восточном секторе отряд находит живой квартал, который Архив двенадцать лет выдавал за технический резервуар, восстанавливает полный доклад Реи и получает спецификацию двухключевой отмены."
  },
  {
    id: "comet-edge",
    title: "Акт IV: Дом до Архива",
    district: "Кометный край",
    text:
      "В Кометном приюте Ирис узнаёт, как страх Элиана перед новым пожаром превратился в систему принудительного забвения. Когда Элиан перехватывает защитницу Селены, команда освобождает исходную подпись, не повреждая её ядро."
  }
];

export const campaignNodes: CampaignNode[] = [
  {
    id: "node_01_duelist",
    title: "Первый разлом",
    district: "Ночной рынок",
    story:
      "В 04:23 первого дня отряд приходит в чайную Мако Лин. Она — единственная гражданская свидетельница приказа Элиана; её автономный механический самописец хранит звук, записанный вне городской сети.",
    scene: {
      heroineId: "yuna",
      mood: "04:23, день первый — чайная под белой печатью",
      line: "Юна: «Дуэлянт пришёл за самописцем и Мако. Я удержу вход, а вы выведите их через кухню; оригинал не включать, служебный тон выдаст нас Архиву».",
      stakes: "Без автономной записи Мако команда лишится внешнего ключа двухключевой отмены «Тихой зари».",
      choices: ["Удержать дуэлянта у входа", "Вывести Мако с самописцем"]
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
      "Служебный дрон ищет Мако по связям в реестре и помечает всех знакомых для коррекции. Архив хочет удалить не только свидетельницу, но и людей, способных заметить её исчезновение.",
    scene: {
      heroineId: "karen",
      mood: "04:41, день первый — трамвай над каналом",
      line: "Карен: «Передатчик под синей линзой. Сломаем его до конца отсчёта — тогда метка Мако не попадёт в очередь стирания вместе со всеми её связями».",
      stakes: "Если дрон закончит передачу, импульс памяти завтра затронет каждого, кто способен узнать Мако.",
      choices: ["Закрыть Мако щитом", "Разбить передатчик дрона"]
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
      "Учебная кукла хранит исходную эвакуационную инструкцию Ирис: оставить багаж, назвать имя спасателю и идти на рыночную площадь. Архив вырезал слова и превратил её в приказ оставить имя на перроне.",
    scene: {
      heroineId: "rin",
      mood: "05:06, день первый — павильон учебной эвакуации",
      line: "Рин: «Нам нужен целый цилиндр. Он докажет, что голос Ирис давал нормальную инструкцию, а Элиан смонтировал её после превращения Ирис в карту».",
      stakes: "Цилиндр и самописец Мако позволят показать каждую склейку в ложном сообщении Архива.",
      choices: ["Снять архивные печати", "Извлечь цилиндр без повреждений"]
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
      "Курьер Архива крадёт цилиндр вместе с журналом монтажа. Элиан приказывает уничтожить и оригинал, и самописец Мако: независимое свидетельство нужно самой системе как один из ключей отмены.",
    scene: {
      heroineId: "tomoe",
      mood: "05:12, день первый — мост разводится под ногами",
      line: "Томоэ: «Он оглянется после третьего прыжка. Я заберу цилиндр и журнал, а вы перекройте дальний пролёт до того, как мост разойдётся».",
      stakes: "Журнал монтажа докажет намеренную подмену слов Ирис и сохранит цепочку происхождения второго ключа.",
      choices: ["Перехватить на третьем прыжке", "Сохранить цилиндр и журнал"]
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
      "В Нижнем архиве голем печатает метки для 2341 живого человека. Документ прямо называет триггер: истечение секретности завтра в 07:17; эффект: удаление мастер-записей и импульс коррекции памяти.",
    scene: {
      heroineId: "elisa",
      mood: "05:38, день первый — типография под ратушей",
      line: "Элиса: «Список уже готов. Схема подтверждает подпись и внешнюю запись, но скрывает формат проверки. Ломаем пресс, забираем опись и ищем полную спецификацию».",
      stakes: "Остановка пресса не отменит запуск, но не даст разнести новые метки и раскроет точное правило стирания.",
      choices: ["Разбить штамповочный пресс", "Унести опись 2341 цели"]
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
      "Мира ставит рядом исходную инструкцию Ирис и монтаж Архива. Становится слышно, как Элиан превратил фразу «оставьте багаж и назовите имя спасателю» в приказ «оставьте имя».",
    scene: {
      heroineId: "mira",
      mood: "06:20, день первый — сравнение оригинала и монтажа",
      line: "Мира: «Контрольная дорожка показывает каждую склейку. Запечатываем копию и идём в Галерею: там Элиан хранит расчёты, которыми оправдывает подмену».",
      stakes: "Неизменённая копия доказывает, что голос Ирис использовали без её согласия и вопреки смыслу исходной инструкции.",
      choices: ["Запечатать доказательство", "Подготовиться к Галерее"]
    },
    kind: "event",
    reward: { stella: 18, crystals: 80, exp: 50, cardChoice: true }
  },
  {
    id: "node_07_witch",
    title: "Зеркальная ведьма",
    district: "Галерея контрактов",
    story:
      "Зеркальная ведьма показывает только модели, где стирание сохраняет власть Архива. Сэра обнаруживает, что открытые выходы, ремонт ядра и публичный аудит исключили ещё до расчёта.",
    scene: {
      heroineId: "sera",
      mood: "07:05, день первый — зал исключённых решений",
      line: "Сэра: «Открываем конфигурацию и возвращаем исключённые параметры. За ней спрятан диспетчерский фрагмент Реи с адресом полного доклада».",
      stakes: "Фрагмент должен подтвердить цепочку событий и указать, где Архив спрятал последний доклад седьмой бригады.",
      choices: ["Открыть конфигурацию модели", "Забрать диспетчерский фрагмент"]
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
      "За зеркалами находится диспетчерский фрагмент Реи Нолл с адресом подводного сервера. Боевая копия в её доспехе должна уничтожить ящик; сама Рея погибла, вернувшись за оставшимися.",
    scene: {
      heroineId: "vesta",
      mood: "08:02, день первый — официальный голос Реи",
      line: "Веста: «Ирис передала Рее 42 человека. Бригада вывела их за внешние ворота и вернулась за остальными. Сохраняем фрагмент и адрес полного доклада».",
      stakes: "Фрагмент подтверждает последствия приказа и ведёт к последнему докладу; Мако остаётся единственной гражданской свидетельницей его содержания.",
      choices: ["Отключить управление копией", "Сохранить фрагмент Реи"]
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
      "Запись показывает, как Элиан применил к Ирис аварийное копирование без согласия: поместил тело в медицинский стазис, перенёс активную личность в белую карту и скрыл капсулу от реестра.",
    scene: {
      heroineId: "iris",
      mood: "09:10, день первый — лифт узнаёт белую карту",
      line: "Ирис: «Обычные карты хранят слепок навыка. Моя белая карта содержит полную личность, а тело заперто в стазисе. Только я решу, когда и как их объединить».",
      stakes: "Подпись белой карты открывает путь к Королеве, которая уже испытывает эффект «Тихой зари» на Мако.",
      choices: ["Поддержать Ирис", "Открыть служебный канал"]
    },
    kind: "event",
    reward: { stella: 30, crystals: 160, memorySigils: 20, exp: 80 }
  },
  {
    id: "node_10_queen",
    title: "Королева пустого эфира",
    district: "Сердце башни",
    story:
      "Королева запускает пробную коррекцию на Мако: камеры и двери перестают видеть её, а команда теряет узнавание лица. Автономный самописец и бумажная опись сохраняют внешние ориентиры.",
    scene: {
      heroineId: "iris",
      mood: "10:00, день первый — пробный импульс коррекции",
      line: "Ирис: «Повторяйте имя с самописца и сверяйтесь с бумажной описью. Разбиваем узел вещания, пока эффект не закрепился».",
      stakes: "Победа вернёт Мако в восприятие команды и откроет манифест тайного поезда с остальными целями протокола.",
      choices: ["Разбить узел вещания", "Удерживать имя Мако"]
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

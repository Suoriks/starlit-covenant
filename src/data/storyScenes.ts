import type { StoryScene } from "../features/story/types";

const cityBackdrop = "assets/generated/starlit-covenant-key-art-codex.png";
const archiveBackdrop = "assets/generated/starlit-covenant-summon-chamber-codex.png";
const cometBackdrop = "assets/generated/starlit-covenant-comet-edge-codex.png";

export const introScene: StoryScene = {
  id: "intro",
  title: "Тринадцатый удар",
  location: "Полярная Башня, дежурная обсерватория — 04:17",
  backdrop: cityBackdrop,
  tone: "ominous",
  beats: [
    {
      id: "intro-clock",
      speaker: "Башенные часы",
      cue: "Колокол бьёт тринадцать раз. За окном на секунду гаснет целый квартал.",
      text: "04:17. До запуска протокола «Тихая заря» — три часа.",
      mood: "ominous"
    },
    {
      id: "intro-terminal",
      speaker: "Дежурный терминал",
      cue: "Принтер выплёвывает пустую звёздную карту без номера и редкости.",
      text: "Ошибка реестра: 2341 житель не обнаружен. Исправление будет завершено в 07:17.",
      mood: "urgent"
    },
    {
      id: "intro-iris",
      speaker: "Ирис",
      heroineId: "iris",
      text: "Не верьте слову «исправление». В 07:17 они останутся живы, но город перестанет видеть их, слышать и помнить. Я уже знаю, каково это.",
      mood: "sorrowful"
    },
    {
      id: "intro-yuna",
      speaker: "Юна",
      heroineId: "yuna",
      cue: "Юна влетает в обсерваторию с чайником и одним ботинком в руке.",
      text: "Три часа? Отлично. На обычное спасение города у нас уходило четыре. Кто первый в списке?",
      mood: "hopeful"
    },
    {
      id: "intro-karen",
      speaker: "Карен",
      heroineId: "karen",
      text: "Мако Лин, Ночной рынок. Единственный живой диспетчерский свидетель Падения Башни. Архив уже отправил за ней дуэлянта.",
      mood: "tense"
    },
    {
      id: "intro-vow",
      speaker: "Ирис",
      heroineId: "iris",
      cue: "Белая карта впервые загорается собственным светом.",
      text: "Верните Мако её имя. По дороге я постараюсь вернуть своё.",
      mood: "urgent"
    }
  ]
};

export const finaleScene: StoryScene = {
  id: "finale",
  title: "Имена на рассвете",
  location: "Сердце Полярной Башни — 07:16",
  backdrop: cityBackdrop,
  tone: "urgent",
  beats: [
    {
      id: "finale-countdown",
      speaker: "Протокол «Тихая заря»",
      cue: "Исходная подпись Элиана входит в разъём. На табло остаётся шестьдесят секунд.",
      text: "Команда отмены принята. Требуется подтверждение первого Куратора.",
      mood: "urgent"
    },
    {
      id: "finale-elian",
      speaker: "Элиан Вейр",
      text: "Я закрыл двери, потому что расчёт обещал спасти остальной город. Потом я стёр тех, кто мог заставить меня произнести это вслух. Отмена вернёт и пожар, и панику.",
      mood: "sorrowful"
    },
    {
      id: "finale-iris",
      speaker: "Ирис",
      heroineId: "iris",
      text: "Боль не делает людей ошибкой. Ты хотел город без страха и построил город, где боятся назвать погибших. Подтверди отмену — не как Архив. Как мой брат.",
      mood: "tense"
    },
    {
      id: "finale-mako",
      speaker: "Мако Лин",
      cue: "Сэра открывает городской эфир. За голосом Мако слышны сотни спасённых пассажиров.",
      text: "Я помню приказ. Я помню тех, кто не вышел. И я помню, что Ирис держала дверь до последнего. Начинай с моего имени, Элиан.",
      mood: "hopeful"
    },
    {
      id: "finale-choice",
      speaker: "Элиан Вейр",
      cue: "Впервые за двенадцать лет голос отвечает без хора Архива.",
      text: "Мако Лин. Рея Нолл. Сорок два спасённых. Триста восемьдесят семь запертых. Ирис Нова. Я подтверждаю отмену и оставляю запись неизменной.",
      mood: "sorrowful"
    },
    {
      id: "finale-dawn",
      speaker: "Городской эфир",
      cue: "В 07:17 часы бьют один раз. На улицах люди читают вслух вернувшиеся имена.",
      text: "«Тихая заря» остановлена. Реестр открыт для свидетельств. Первая новая запись: никто больше не исчезает в одиночку.",
      mood: "triumphant"
    }
  ]
};

export const preBattleScenes: Record<string, StoryScene> = {
  node_01_duelist: {
    id: "node_01_duelist",
    title: "Белая печать на чайной",
    location: "Ночной рынок — 04:23",
    backdrop: cityBackdrop,
    tone: "urgent",
    beats: [
      {
        speaker: "Мако Лин",
        cue: "Хозяйка держит дверь плечом, пока снаружи дуэлянт режет вывеску на полосы.",
        text: "Я двенадцать лет берегла тот вызов. Если Архиву нужен чай — пусть сначала назовёт моё имя.",
        mood: "tense"
      },
      {
        speaker: "Юна",
        heroineId: "yuna",
        text: "Мако Лин, лучшая заварка на западной улице. Видите? Уже запомнила. Куратор, выводите её, а я познакомлю гостя со спутником.",
        mood: "hopeful"
      },
      {
        speaker: "Уличный дуэлянт",
        text: "Исправление реестра не требует согласия отсутствующего жителя.",
        mood: "ominous"
      }
    ]
  },
  node_02_drone: {
    id: "node_02_drone",
    title: "Голосовое согласие",
    location: "Трамвайная арка — 04:31",
    backdrop: cityBackdrop,
    tone: "tense",
    beats: [
      {
        speaker: "Служебный дрон",
        text: "Образец голоса принят. Двадцать один пассажир подтверждает добровольный отъезд.",
        mood: "ominous"
      },
      {
        speaker: "Карен",
        heroineId: "karen",
        text: "Никто ничего не подтверждал. Юна, пригни людей. Куратор, синяя линза — это передатчик, не глаз.",
        mood: "urgent"
      },
      {
        speaker: "Юна",
        heroineId: "yuna",
        text: "А жаль. Я как раз хотела посмотреть ему в глаз, когда он упадёт в канал.",
        mood: "hopeful"
      }
    ]
  },
  node_03_doll: {
    id: "node_03_doll",
    title: "Свисток из павильона",
    location: "Сады памяти — 04:46",
    backdrop: archiveBackdrop,
    tone: "ominous",
    beats: [
      {
        speaker: "Кукла",
        cue: "Внутри треснувшего корпуса крутится звуковой цилиндр.",
        text: "Элиан, не закрывай восточные двери. Там ещё люди.",
        mood: "sorrowful"
      },
      {
        speaker: "Ирис",
        heroineId: "iris",
        text: "Это мой голос. Я не помню комнаты, но помню, что перед этой фразой трижды свистнула.",
        mood: "sorrowful"
      },
      {
        speaker: "Рин",
        heroineId: "rin",
        text: "Тогда не будем ломать куклу вместе с записью. Я сниму печати по одной. Если она бросится на нас — поправишь мой план на ходу.",
        mood: "tense"
      }
    ]
  },
  node_04_ninja: {
    id: "node_04_ninja",
    title: "Третий прыжок",
    location: "Штормовой мост — 04:49",
    backdrop: cityBackdrop,
    tone: "urgent",
    beats: [
      {
        speaker: "Курьер Архива",
        cue: "Он прячет цилиндр под плащом и прыгает на расходящийся пролёт.",
        text: "Мост закроется через восемьдесят семь секунд. Ваше показание не успеет к рассмотрению.",
        mood: "ominous"
      },
      {
        speaker: "Томоэ",
        heroineId: "tomoe",
        text: "После каждого прыжка он проверяет левый карман. На третьем оглянется. Я заберу запись, ты оставь мне место для приземления.",
        mood: "hopeful"
      },
      {
        speaker: "Сэра",
        heroineId: "sera",
        text: "Восемьдесят две секунды. И Томоэ, мост не обязан пережить твою импровизацию, но мы — обязаны.",
        mood: "tense"
      }
    ]
  },
  node_05_golem: {
    id: "node_05_golem",
    title: "Опись живых",
    location: "Типография Нижнего архива — 05:02",
    backdrop: archiveBackdrop,
    tone: "ominous",
    beats: [
      {
        speaker: "Архивный голем",
        cue: "Пресс штампует новую карточку: ЭЛИСА ВЕЙН — НЕ ОБНАРУЖЕНА.",
        text: "Расхождение будет устранено в 07:17. Просьба не препятствовать учёту.",
        mood: "ominous"
      },
      {
        speaker: "Элиса",
        heroineId: "elisa",
        text: "Удобно объявить мёртвыми тех, кто может возразить. Куратор, забирайте опись. Я объясню прессу основы делопроизводства.",
        mood: "tense"
      },
      {
        speaker: "Мако Лин",
        text: "Моя карточка в первом лотке. А рядом — билет моей дочери. Значит, они стирают не свидетелей. Они стирают семьи.",
        mood: "sorrowful"
      }
    ]
  },
  node_06_observatory: {
    id: "node_06_observatory",
    title: "Запись у одной горелки",
    location: "Разбитый купол — 05:14",
    backdrop: cityBackdrop,
    tone: "calm",
    beats: [
      {
        speaker: "Мира",
        heroineId: "mira",
        cue: "Она склеивает цилиндр лентой от сценического прожектора.",
        text: "Премьера через три, два... Не морщись, Сэра. Иногда технике нужна драматическая пауза.",
        mood: "hopeful"
      },
      {
        speaker: "Элиан Вейр — запись",
        text: "Закрыть восточные двери. Потеря сектора допустима. Подпись: первый Куратор.",
        mood: "ominous"
      },
      {
        speaker: "Ирис",
        heroineId: "iris",
        text: "Элиан был мне братом. Я узнаю, как он делает вдох перед ложью. Дайте мне минуту — потом идём дальше.",
        mood: "sorrowful"
      }
    ]
  },
  node_07_witch: {
    id: "node_07_witch",
    title: "Девяносто девять удобных миров",
    location: "Галерея контрактов — 05:27",
    backdrop: archiveBackdrop,
    tone: "tense",
    beats: [
      {
        speaker: "Зеркальная ведьма",
        text: "В девяноста девяти расчётах вы бросаете свидетеля и спасаете больше жителей. Выберите разумный мир.",
        mood: "ominous"
      },
      {
        speaker: "Сэра",
        heroineId: "sera",
        text: "В каждом вашем мире спасённые забывают собственные имена. Это не оптимум, а подмена условия.",
        mood: "tense"
      },
      {
        speaker: "Ирис",
        heroineId: "iris",
        text: "Покажи сотый мир. Тот, которого ты не рассчитала, потому что мы не отдадим Мако.",
        mood: "hopeful"
      }
    ]
  },
  node_08_sister: {
    id: "node_08_sister",
    title: "Шлем капитана Реи",
    location: "Пепельная сцена — 05:39",
    backdrop: archiveBackdrop,
    tone: "sorrowful",
    beats: [
      {
        speaker: "Сестра кометы",
        text: "Чёрный ящик опечатан. Седьмая бригада признана причиной распространения пожара.",
        mood: "ominous"
      },
      {
        speaker: "Веста",
        heroineId: "vesta",
        cue: "Веста проводит пальцем по обгоревшей семёрке на шлеме.",
        text: "Рея вытаскивала людей, пока ваши двери были закрыты. Сними её лицо и скажи это своим голосом.",
        mood: "urgent"
      },
      {
        speaker: "Ирис",
        heroineId: "iris",
        text: "Веста, я открою ящик. Ты верни капитану её имя.",
        mood: "hopeful"
      }
    ]
  },
  node_09_signal: {
    id: "node_09_signal",
    title: "Минута, которой не было",
    location: "Полярный лифт — 05:52",
    backdrop: cityBackdrop,
    tone: "sorrowful",
    beats: [
      {
        speaker: "Ирис — аварийная запись",
        text: "Элиан, открой дверь. Рея ещё держит лестницу. Элиан? Ты меня слышишь?",
        mood: "sorrowful"
      },
      {
        speaker: "Ирис",
        heroineId: "iris",
        text: "После этого я вошла в Сердце Башни. Там он сделал меня белой картой. Я хочу вспомнить остальное, но боюсь, что снова выбрала его.",
        mood: "sorrowful"
      },
      {
        speaker: "Веста",
        heroineId: "vesta",
        text: "Тогда вспомним вместе. А если выбрала плохо — у нас богатый опыт исправлять чужие решения.",
        mood: "hopeful"
      }
    ]
  },
  node_10_queen: {
    id: "node_10_queen",
    title: "Пробная заря",
    location: "Сердце Полярной Башни — 06:08",
    backdrop: archiveBackdrop,
    tone: "urgent",
    beats: [
      {
        speaker: "Королева пустого эфира",
        cue: "На экранах исчезает лицо Мако. Юна пытается произнести её имя и запинается.",
        text: "Пробное исправление успешно. Противоречивый свидетель удалён из общего восприятия.",
        mood: "ominous"
      },
      {
        speaker: "Юна",
        heroineId: "yuna",
        text: "Ма... чайная, синяя дверь... Нет. Ирис, держи её. Я доберусь до часов.",
        mood: "urgent"
      },
      {
        speaker: "Ирис",
        heroineId: "iris",
        text: "Мако Лин. Мэй Лин. Седьмая бригада. Повторяйте имена и бейте по секундной стрелке.",
        mood: "urgent"
      }
    ]
  },
  act2_railway_manifest: {
    id: "act2_railway_manifest",
    title: "Рейс, который не прибыл",
    location: "Небесный вокзал — 06:19",
    backdrop: cityBackdrop,
    tone: "tense",
    beats: [
      {
        speaker: "Леви Арно",
        cue: "За стеклом вагона пожилой диспетчер снова пробивает один и тот же билет.",
        text: "Элиан, восточный сектор ещё отвечает. Не заставляй меня повторять приказ... сколько уже прошло?",
        mood: "sorrowful"
      },
      {
        speaker: "Сэра",
        heroineId: "sera",
        text: "Двенадцать лет и пять минут, Леви. Сейчас мы закончим эту смену.",
        mood: "hopeful"
      },
      {
        speaker: "Зеркальная ведьма",
        text: "Опоздание не отменяет расписание. Пассажир останется до признания ошибки.",
        mood: "ominous"
      }
    ]
  },
  act2_ticket_hunter: {
    id: "act2_ticket_hunter",
    title: "Билет на имя Мэй",
    location: "Платформа разломов — 06:31",
    backdrop: cityBackdrop,
    tone: "urgent",
    beats: [
      {
        speaker: "Билетный гонец",
        text: "Мэй Лин, восемь лет. Одно место до Подводного архива. Возврат имени не предусмотрен.",
        mood: "ominous"
      },
      {
        speaker: "Томоэ",
        heroineId: "tomoe",
        text: "Она дома, рисует на стене и никуда не едет. А вот ты сейчас сдашь билет, кассу и очень убедительное признание.",
        mood: "hopeful"
      },
      {
        speaker: "Сэра",
        heroineId: "sera",
        text: "Признание можно потом. Сначала кассу: последний поезд через шесть минут.",
        mood: "urgent"
      }
    ]
  },
  act2_conductor_oath: {
    id: "act2_conductor_oath",
    title: "Чужое обещание голосом Ирис",
    location: "Серебряный перрон — 06:43",
    backdrop: archiveBackdrop,
    tone: "sorrowful",
    beats: [
      {
        speaker: "Проводница",
        heroineId: "iris",
        text: "Оставьте имя на перроне. Архив гарантирует путь без страха, потери и боли.",
        mood: "ominous"
      },
      {
        speaker: "Ирис",
        heroineId: "iris",
        text: "Мой голос. Его монтаж. Я не обещала безопасность ценой человека.",
        mood: "sorrowful"
      },
      {
        speaker: "Сэра",
        heroineId: "sera",
        text: "Тогда аннулируй контракт. Мы засвидетельствуем твой настоящий ответ.",
        mood: "hopeful"
      }
    ]
  },
  act2_sky_arbiter: {
    id: "act2_sky_arbiter",
    title: "Нулевая платформа",
    location: "Небесный вокзал — 06:54",
    backdrop: cityBackdrop,
    tone: "urgent",
    beats: [
      {
        speaker: "Арбитр",
        cue: "За её спиной трогается состав с запертыми пассажирами.",
        text: "Двести три единицы багажа приняты. Грузовой лифт будет затоплен в 07:05.",
        mood: "ominous"
      },
      {
        speaker: "Сэра",
        heroineId: "sera",
        text: "Леви, считайте людей. Ирис, двери. Куратор — со мной. Я давно хотела обжаловать расписание ударом по составителю.",
        mood: "urgent"
      },
      {
        speaker: "Ирис",
        heroineId: "iris",
        text: "Я открываю вагоны. Никто больше не остаётся в поезде только потому, что так напечатано в билете.",
        mood: "hopeful"
      }
    ]
  },
  act3_salt_memory_hall: {
    id: "act3_salt_memory_hall",
    title: "Ужин под водой",
    location: "Затопленный восточный сектор — 07:02",
    backdrop: archiveBackdrop,
    tone: "sorrowful",
    beats: [
      {
        speaker: "Нао",
        heroineId: "nao",
        cue: "За стеклом квартиры всё ещё накрыт стол на четверых.",
        text: "Архив назвал это декорацией. Но на чашке скол, на стене рост детей. Здесь жили люди.",
        mood: "sorrowful"
      },
      {
        speaker: "Бездонный писец",
        text: "Восточный сектор не существовал. Давление устранит ошибочное наблюдение.",
        mood: "ominous"
      },
      {
        speaker: "Карен",
        heroineId: "karen",
        text: "Барьер на купол. Нао, бери журнал. Пусть писец попробует утопить то, что уже всплыло.",
        mood: "urgent"
      }
    ]
  },
  act3_oxygen_clock: {
    id: "act3_oxygen_clock",
    title: "Пять минут воздуха",
    location: "Кислородная башня",
    backdrop: archiveBackdrop,
    tone: "tense",
    beats: [
      {
        speaker: "Кислородный надсмотрщик",
        text: "Один вдох — одно добровольно сданное воспоминание. Тариф не менялся двенадцать лет.",
        mood: "ominous"
      },
      {
        speaker: "Карен",
        heroineId: "karen",
        text: "Тогда у вас двенадцать лет просроченных жалоб. Тратим энергию до конца — ни одного вдоха ему.",
        mood: "tense"
      },
      {
        speaker: "Нао",
        heroineId: "nao",
        text: "В верхнем баллоне кто-то стучит: три коротких, два длинных. Веста говорила, это сбор седьмой бригады.",
        mood: "hopeful"
      }
    ]
  },
  act3_echo_reef: {
    id: "act3_echo_reef",
    title: "Три коротких, два длинных",
    location: "Риф обратного эха",
    backdrop: archiveBackdrop,
    tone: "sorrowful",
    beats: [
      {
        speaker: "Рея Нолл — запись",
        cue: "Кораллы поют её голосом, но переставляют слова местами.",
        text: "...сорок два... дверь держит Ирис... восточная лестница...",
        mood: "sorrowful"
      },
      {
        speaker: "Веста",
        heroineId: "vesta",
        text: "Капитан не просила спасать её. Она передавала число выживших. Соберём ритм — сирена вернёт слова на место.",
        mood: "tense"
      },
      {
        speaker: "Ирис",
        heroineId: "iris",
        text: "Я держала дверь рядом с ней. Теперь помню её руку на своём плече. Вернём голос Реи, Веста.",
        mood: "hopeful"
      }
    ]
  },
  act3_drowned_star_heart: {
    id: "act3_drowned_star_heart",
    title: "Правда без обезболивания",
    location: "Нижний купол",
    backdrop: archiveBackdrop,
    tone: "ominous",
    beats: [
      {
        speaker: "Сердце Архива",
        text: "Удалите приказ Элиана. Погибшие останутся героями, выжившие вернут имена, виновного не будет. Оптимальная милость.",
        mood: "ominous"
      },
      {
        speaker: "Ирис",
        heroineId: "iris",
        text: "Милость без согласия — та же запертая дверь. Мы поднимем весь журнал.",
        mood: "tense"
      },
      {
        speaker: "Веста",
        heroineId: "vesta",
        text: "И имена погибших. И имя того, кто закрыл дверь. Рея не просила удобной версии.",
        mood: "urgent"
      }
    ]
  },
  act4_comet_rim: {
    id: "act4_comet_rim",
    title: "Детская тропа",
    location: "Кромка Кометного края",
    backdrop: cometBackdrop,
    tone: "urgent",
    beats: [
      {
        speaker: "Кометный картограф",
        text: "Маршрут к приюту удалён. Посетители будут возвращены в Астрею после рассвета.",
        mood: "ominous"
      },
      {
        speaker: "Мира",
        heroineId: "mira",
        text: "Он рисует красиво, но врёт в тенях. Поджигаем ложные дороги — детская карта Ирис была на негорючей ткани.",
        mood: "hopeful"
      },
      {
        speaker: "Ирис",
        heroineId: "iris",
        text: "Я нарисовала пожарные выходы. Элиан смеялся, что в его башнях пожаров не будет.",
        mood: "sorrowful"
      }
    ]
  },
  act4_perihelion_stage: {
    id: "act4_perihelion_stage",
    title: "Праздник для пустого зала",
    location: "Сцена Кометного приюта",
    backdrop: cometBackdrop,
    tone: "tense",
    beats: [
      {
        speaker: "Танцовщица перигелия",
        cue: "Оркестр играет громче, когда за декорациями заводятся старые грузовики.",
        text: "Праздник продолжается. Просьба не смотреть за кулисы.",
        mood: "ominous"
      },
      {
        speaker: "Томоэ",
        heroineId: "tomoe",
        text: "Музыка прячет моторы. Если закончим ход в её ритме, услышим запись под последним тактом.",
        mood: "tense"
      },
      {
        speaker: "Селена Аркт — запись",
        text: "Ирис, ключ в ядре. Не дай Элиану сделать страх законом, даже если он назовёт это спасением.",
        mood: "sorrowful"
      }
    ]
  },
  act4_comet_sister_finale: {
    id: "act4_comet_sister_finale",
    title: "Обещание Селены",
    location: "Ядро Кометного края",
    backdrop: cometBackdrop,
    tone: "sorrowful",
    beats: [
      {
        speaker: "Селена Аркт",
        cue: "Защитница снимает шлем. У неё лицо воспитательницы с выцветшей фотографии.",
        text: "Если отдам подпись, вы сможете стереть Элиана так же легко, как он стёр остальных. Скажи, Ирис: ты пришла за братом или за удобным виновным?",
        mood: "sorrowful"
      },
      {
        speaker: "Ирис",
        heroineId: "iris",
        text: "Я пришла заставить его назвать свой выбор. Потом город решит, что делать с правдой. Не я и не Архив.",
        mood: "tense"
      },
      {
        speaker: "Веста",
        heroineId: "vesta",
        text: "Рея не получит справедливость от ещё одного исчезновения. Но подпись мы заберём, Селена. Даже если придётся выбить её из орбиты.",
        mood: "urgent"
      }
    ]
  }
};

export const storyScenes: Record<string, StoryScene> = {
  [introScene.id]: introScene,
  ...preBattleScenes,
  [finaleScene.id]: finaleScene
};

export function getStoryScene(sceneId: string): StoryScene | undefined {
  return storyScenes[sceneId];
}

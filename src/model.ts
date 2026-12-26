export type Named = { id: string; name: string };
export type Product = Named & {
  price: number;
  image: string;
  description: string;
  kind: string;
  category: string;
  season: string | null;
  featured: boolean;
  availability: string;
  prize: string | null;
};
export type Student = Named & {
  age?: number;
  avatar: string;
  color: string;
  started: string;
  note: string;
  archived: boolean;
  pinned: boolean;
  style: Record<string, string>;
  card: string;
  favorite: string;
  interior: number;
  house_style: number | null;
  house_name: string | null;
};
export type Wallet = {
  student: string;
  balance: number;
  savings: number;
  goal: string;
  separate: boolean;
  reached: boolean;
};
export type Purchase = Named & {
  student: string;
  product: string;
  reward: string;
  image: string;
  kind: string;
  price: number;
  status: string;
  created: string;
};
export type Operation = {
  id: string;
  student: string;
  seq: number;
  kind: string;
  title: string;
  prior: number;
  balance: number;
  delta: number;
  created: string;
  comment: string;
  purchase: string;
};
export type EventItem = Named & { active: boolean; starts: string | null };
export type State = {
  version: number;
  revision: number;
  settings: { id: string; data: { reasons: string[]; quick: number[] } }[];
  students: Student[];
  wallets: Wallet[];
  products: Product[];
  categories: Named[];
  events: EventItem[];
  albums: (Named & { image: string; target: number })[];
  medals: (Named & { image: string })[];
  purchases: Purchase[];
  operations: Operation[];
  wishes: { student: string; product: string; list: string }[];
  stickers: {
    student: string;
    album: string;
    image: string;
    amount: number;
    created: string;
    id: string;
  }[];
  inventory: {
    id: string;
    student: string;
    product: string;
    scale_pct: number;
  }[];
  pets: { id: string; nickname: string; accessories: string[] }[];
  furniture: { id: string }[];
  room: { id: string; x: number; y: number; zone: number }[];
  awards: { student: string; medal: string; created: string }[];
  diary: { student: string; body: string; created: string }[];
};
export type Command = {
  op: string;
  student?: string;
  revision?: number;
  request?: string;
  [key: string]: unknown;
};
export const kinds: Record<string, string> = {
  coupon: "Привилегия",
  gift: "Подарок к выдаче",
  pet: "Питомец",
  wear: "Аксессуар",
  toy: "Игрушка",
  furniture: "Мебель",
  card: "Дизайн карты",
  avatar: "Аватар",
  background: "Фон",
  box: "Коробочка",
};
export const levels = [
  "Искатель приключений",
  "Исследователь",
  "Мастер открытий",
  "Волшебник слов",
  "Герой ЛогоМаркета",
  "Легенда ЛогоМаркета",
];
export const thresholds = [0, 10, 30, 50, 75, 100];
export const interiors = [
  "Уютная спальня",
  "Комната геймера",
  "Волшебный лес",
  "Сказочный замок",
  "Студия",
  "Мастерская художника",
  "Подводный мир",
  "Домик на дереве",
  "Зимний домик",
];
export const cards = [
  "Классическая оливковая",
  "Золотая",
  "Морская",
  "Радужная",
  "Геймерская",
  "Ледяная",
  "Волшебная",
  "Драконья",
  "Цветочная",
  "С любимым питомцем",
];
export const status: Record<string, string> = {
  bought: "Куплено",
  pending: "Ожидает выдачи",
  ready: "Доступен",
  used: "Использован",
  given: "Выдано",
  cancelled: "Отменено",
};
export const types: Record<string, string> = {
  credit: "Начисление",
  bonus: "Бонус",
  adjust: "Корректировка",
  saving: "Перевод",
  buy: "Покупка",
  gift: "Подарок",
  refund: "Возврат",
};
export const colors = [
  "#efe8ca",
  "#d9edcc",
  "#f9d5d9",
  "#d6eafe",
  "#e6dbff",
  "#ffdbb0",
];
export const lessonGames = [
  [
    "cross",
    "Крестики-нолики",
    15,
    "Сыграй против логопеда. Собери три знака в ряд.",
  ],
  ["memory", "Мемори", 15, "Переворачивай карточки и найди все пары."],
  [
    "who",
    "Угадай, кто я",
    20,
    "Задавай вопросы и угадай, кого загадал логопед.",
  ],
  ["missing", "Что пропало?", 15, "Запомни картинки и угадай, что исчезло."],
  [
    "ships",
    "Морской бой",
    30,
    "Выбирайте клетки по очереди. Кто первым найдёт три корабля?",
  ],
  [
    "detail",
    "Угадай по фрагменту",
    20,
    "Узнай предмет или персонажа по маленькой детали.",
  ],
  [
    "facts",
    "Правда или ложь",
    20,
    "Проверь, каким удивительным фактам можно верить.",
  ],
  [
    "draw",
    "Нарисуй и угадай",
    25,
    "Рисуйте по очереди и угадывайте рисунки друг друга.",
  ],
  ["room", "Тайная комната", 35, "Найди спрятанные вещи и разгадай загадки."],
  ["wheel", "Колесо испытаний", 25, "Крути колесо и выполняй весёлые задания."],
  [
    "quiz",
    "Викторина по интересам",
    40,
    "Выбери любимую тему и ответь на вопросы.",
  ],
  [
    "maze",
    "Побег из лабиринта",
    35,
    "Проложи путь к выходу из зелёного лабиринта.",
  ],
  [
    "duel",
    "Битва с логопедом",
    30,
    "Сыграйте на внимательность. Кто заметит больше отличий?",
  ],
  [
    "quest",
    "Секретный квест",
    50,
    "Пройди историю с загадками и отыщи сокровище.",
  ],
] as const;
export type GameId = (typeof lessonGames)[number][0];
export const shortGames: GameId[] = ["cross", "memory", "missing"];
export function ticketGame(id: string) {
  return lessonGames.find(([key]) => "game-" + key === id)?.[0];
}
const choices = [
  [
    "coupon1",
    "Я выбираю",
    15,
    "Выбери одну игру на занятии — «Крестики-нолики», «Мемори» или «Что пропало?».",
  ],
  [
    "coupon6",
    "Сегодня я логопед",
    20,
    "Поменяемся ролями. Ты даёшь мне задание и проверяешь, как я справилась.",
  ],
  [
    "topic",
    "Моя любимая тема",
    25,
    "Выбери тему следующего занятия. Например, динозавры, море или спорт.",
  ],
  [
    "coupon8",
    "Занятие моей мечты",
    50,
    "Выбери тему, персонажей и игры следующего занятия.",
  ],
] as const;
const presents = [
  [
    "gift0",
    "Именная раскраска",
    25,
    5,
    "Раскраска с твоим именем и любимыми героями.",
  ],
  [
    "gift3",
    "Персональная открытка",
    30,
    6,
    "Открытка с иллюстрацией и пожеланием для тебя.",
  ],
  [
    "gift1",
    "Обои для телефона или планшета",
    35,
    5,
    "Выбери сюжет и цвета для своего экрана.",
  ],
  [
    "gift2",
    "Собственный набор наклеек",
    40,
    5,
    "Придумай тему и получи свой лист наклеек для печати.",
  ],
  [
    "gift4",
    "Персональный постер",
    50,
    6,
    "Плакат для твоей комнаты на любимую тему.",
  ],
  [
    "gift5",
    "Персонаж по описанию ребёнка",
    50,
    6,
    "Опиши героя, а я превращу его в иллюстрацию.",
  ],
  [
    "gift6",
    "Персональный комикс",
    75,
    6,
    "Твоё приключение в картинках и диалогах.",
  ],
  [
    "gift7",
    "Сказка про ученика",
    80,
    6,
    "Ты в главной роли. Выбери, где начнётся твоя история.",
  ],
  [
    "board",
    "Персональная настольная игра для печати",
    100,
    6,
    "Игровое поле и правила на твою любимую тему.",
  ],
  [
    "gift9",
    "Индивидуальная интерактивная игра",
    150,
    6,
    "Я создам для тебя отдельную игру с твоими героями.",
  ],
  [
    "gift10",
    "Настоящий подарок от логопеда",
    200,
    7,
    "Заранее договоримся о подарке с родителями.",
  ],
] as const;

// Positions are persistent product IDs. Images 12–15 belong to other collections.
export const characters = [
  {
    name: "Котёнок",
    price: 15,
    image: "pets0",
  },
  {
    name: "Щенок",
    price: 15,
    image: "pets1",
  },
  {
    name: "Аксолотль",
    price: 20,
    image: "pets2",
  },
  {
    name: "Дракончик",
    price: 20,
    image: "pets3",
  },
  {
    name: "Единорог",
    price: 50,
    image: "pets4",
  },
  {
    name: "Лисёнок",
    price: 20,
    image: "pets5",
  },
  {
    name: "Панда",
    price: 20,
    image: "pets6",
  },
  {
    name: "Капибара",
    price: 25,
    image: "pets7",
  },
  {
    name: "Кролик",
    price: 15,
    image: "pets8",
  },
  {
    name: "Совёнок",
    price: 20,
    image: "pets9",
  },
  {
    name: "Динозаврик",
    price: 25,
    image: "pets10",
  },
  {
    name: "Маленький робот",
    price: 30,
    image: "pets11",
  },
  {
    name: "Лошадь",
    price: 25,
    image: "pets16",
  },
] as const;

export function seed(): State {
  const products: Product[] = [];
  const categories = [
    "Игровые привилегии",
    "Виртуальные питомцы",
    "Аксессуары",
    "Мебель и декор",
    "Секретные коробочки",
    "Цифровые подарки",
    "Персональные подарки",
    "Настоящие подарки",
    "Банковские карты",
    "Сезонные коллекции",
    "Игры на занятии",
  ].map((name, i) => ({ name, id: "cat" + i }));
  function add(
    id: string,
    name: string,
    price: number,
    image: string,
    category: number,
    kind: string,
    description: string,
    featured = false,
    season: string | null = null,
    prize: string | null = null,
  ) {
    products.push({
      id,
      name,
      price,
      image,
      category: "cat" + category,
      kind,
      description,
      availability: "active",
      featured,
      season,
      prize,
    });
  }
  characters.forEach(({ name, price, image }, i) =>
    add(
      "pet" + i,
      name,
      price,
      image,
      1,
      "pet",
      "Новый друг для твоего домика",
      [3, 4, 12].includes(i),
    ),
  );
  choices.forEach(([id, name, price, note], i) =>
    add(id, name, price, "reward" + (14 + i), 0, "coupon", note, i === 0),
  );
  lessonGames.forEach(([key, name, price, note], i) =>
    add(
      "game-" + key,
      name,
      price,
      "reward" + i,
      10,
      "coupon",
      note,
      i === 1 || i === 8,
    ),
  );
  presents.forEach(([id, name, price, cat, note], i) =>
    add(id, name, price, "reward" + (18 + i), cat, "gift", note),
  );
  [
    "Кровать",
    "Диван",
    "Кресло",
    "Стол",
    "Ковёр",
    "Растение",
    "Лампа",
    "Полка",
    "Картина",
    "Мишка",
    "Аквариум",
    "Телевизор",
    "Компьютер",
    "Игровая приставка",
  ].forEach((name, i) =>
    add(
      "decor" + i,
      name,
      [10, 8, 6, 5, 4, 3, 4, 6, 3, 5, 7, 12, 15, 12][i],
      "stuff" + i,
      3,
      "furniture",
      "Уютная деталь для ЛогоДома",
      i === 2,
    ),
  );
  [
    "Бантик",
    "Очки",
    "Шляпка",
    "Корона",
    "Шарф",
    "Рюкзак",
    "Костюм волшебника",
    "Игрушка для питомца",
  ].forEach((name, i) =>
    add(
      "wear" + i,
      name,
      [3, 4, 5, 6, 3, 5, 7, 5][i],
      "extra" + i,
      2,
      i === 7 ? "toy" : "wear",
      "Для любимого питомца",
    ),
  );
  add("ava", "Аватар «Мишка»", 5, "pets14", 2, "avatar", "Для твоего профиля");
  add("bg", "Фон «Лес»", 5, "rooms2", 2, "background", "Для твоего кабинета");
  add(
    "box",
    "Секретная коробочка",
    10,
    "stuff15",
    4,
    "box",
    "Внутри гарантированный подарок",
    true,
    null,
    "decor10",
  );
  cards.forEach((name, i) => {
    if (i)
      add(
        "card" + i,
        name,
        9 + i,
        [
          "",
          "tiles8",
          "pets15",
          "extra15",
          "stuff13",
          "extra12",
          "pets9",
          "pets3",
          "extra13",
          "pets0",
        ][i],
        8,
        "card",
        "Оформление карты ЛогоБанка",
      );
  });
  const events = [
    "Новый год",
    "Весна",
    "Летние каникулы",
    "Хеллоуин",
    "День рождения",
    "Неделя творчества",
    "Неделя динозавров",
    "Колесо подарков",
  ].map((name, i) => ({
    id: i === 7 ? "wheel" : "event" + i,
    name,
    starts: null,
    active: false,
  }));
  events
    .slice(0, 7)
    .forEach(({ id, name }, i) =>
      add(
        "season" + i,
        [
          "Пингвин",
          "Ромашка",
          "Китёнок",
          "Совёнок-маг",
          "Праздничный кекс",
          "Пейзаж",
          "Дино",
        ][i],
        10,
        ["pets13", "extra13", "pets15", "pets9", "extra9", "stuff8", "pets10"][
          i
        ],
        9,
        [0, 2, 3, 6].includes(i) ? "pet" : "furniture",
        name,
        true,
        id,
      ),
    );
  return {
    version: 1,
    revision: 0,
    products,
    categories,
    events,
    settings: [
      {
        id: "rules",
        data: {
          quick: [1, 3, 5, 10],
          reasons: [
            "Награда за занятие",
            "Домашнее задание",
            "Старание",
            "Дополнительное задание",
            "Праздничный бонус",
            "Подарок от логопеда",
            "Другая причина",
          ],
        },
      },
    ],
    albums: [{ id: "base", name: "Мои наклейки", target: 30, image: "tiles9" }],
    medals: [
      "Первые шаги",
      "Коллекционер",
      "Большая коллекция",
      "Первая покупка",
      "Мой первый питомец",
      "Дизайнер интерьера",
      "Мечты сбываются",
      "Суперстарание",
      "Большое приключение",
      "100 маленьких побед",
    ].map((name, i) => ({
      name,
      id: [
        "first",
        "ten",
        "album",
        "buy",
        "pet",
        "home",
        "dream",
        "effort",
        "adventure",
        "hundred",
      ][i],
      image: [
        "tiles15",
        "tiles9",
        "tiles9",
        "tiles6",
        "tiles5",
        "tiles4",
        "extra15",
        "tiles14",
        "extra11",
        "tiles7",
      ][i],
    })),
    students: [],
    wallets: [],
    wishes: [],
    purchases: [],
    operations: [],
    inventory: [],
    room: [],
    furniture: [],
    pets: [],
    stickers: [],
    awards: [],
    diary: [],
  };
}

export function studio(s?: Student) {
  return (
    s?.style.theme === "studio" ||
    (!["meadow", "studio"].includes(s?.style.theme || "") && (s?.age ?? 0) >= 9)
  );
}
export function stickerLabel(count: number) {
  const units = count % 10;
  const noun =
    count % 100 >= 11 && count % 100 <= 14
      ? "наклеек"
      : units === 1
        ? "наклейка"
        : units >= 2 && units <= 4
          ? "наклейки"
          : "наклеек";
  return count + " " + noun;
}

const shelfOrder = new Map(
  [
    ...choices.map(([id]) => id),
    ...lessonGames.map(([id]) => "game-" + id),
    ...presents.map(([id]) => id),
  ].map((id, i) => [id, i]),
);
export function shelf(p: Product) {
  if (p.kind === "coupon") return p.category === "cat10" ? 1 : 0;
  if (p.kind === "gift") return 2;
  return 3;
}
export const shelfTitles = [
  "Что выбрать на занятии?",
  "Игры на занятии",
  "Подарки",
  "Питомцы и обустройство",
];
export function catalogOrder() {
  const rank = (p: Product) => shelfOrder.get(p.id) ?? 100;
  const priority = (p: Product) =>
    p.kind === "pet"
      ? 0
      : p.kind === "wear" || p.kind === "toy"
        ? 1
        : p.kind === "furniture"
          ? 2
          : 3;
  return (a: Product, b: Product) =>
    shelf(a) - shelf(b) ||
    rank(a) - rank(b) ||
    priority(a) - priority(b) ||
    Number(b.featured) - Number(a.featured) ||
    a.price - b.price ||
    a.name.localeCompare(b.name, "ru");
}

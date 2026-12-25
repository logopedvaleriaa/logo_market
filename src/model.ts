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
  inventory: { id: string; student: string; product: string }[];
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
  [
    "Котёнок",
    "Щенок",
    "Аксолотль",
    "Дракончик",
    "Единорог",
    "Лисёнок",
    "Панда",
    "Капибара",
    "Кролик",
    "Совёнок",
    "Динозаврик",
    "Маленький робот",
  ].forEach((name, i) =>
    add(
      "pet" + i,
      name,
      [15, 15, 20, 20, 50, 20, 20, 25, 15, 20, 25, 30][i],
      "pets" + i,
      1,
      "pet",
      "Новый друг для твоего домика",
      [3, 4].includes(i),
    ),
  );
  [
    "Суперподсказка|Ещё одна подсказка",
    "Сам себе режиссёр|Выбери игру на занятие",
    "Золотой билет|Замени задание на другое с той же речевой целью",
    "Повелитель игр|Выбери порядок заданий",
    "Тайное приключение|Открой дополнительную мини-игру",
    "Игровые 5 минут|Пять минут любимой игры",
    "Сегодня я логопед|Поменяйтесь ролями с логопедом",
    "Выбираю всё|Выбери несколько игр",
    "Занятие моей мечты|Выбери тему следующего занятия",
  ].forEach((v, i) => {
    const [name, d] = v.split("|");
    add(
      "coupon" + i,
      name,
      [3, 5, 7, 8, 8, 10, 10, 15, 20][i],
      [
        "tiles9",
        "stuff13",
        "tiles13",
        "extra3",
        "extra11",
        "extra7",
        "tiles15",
        "stuff12",
        "extra15",
      ][i],
      0,
      "coupon",
      d,
      i === 2,
    );
  });
  [
    "Именная раскраска",
    "Персональные обои для телефона или планшета",
    "Набор наклеек для печати",
    "Именная открытка",
    "Персональный постер",
    "Цифровой персонаж по твоему описанию",
    "Персональный комикс",
    "Сказка с тобой в главной роли",
    "Набор игровых карточек по интересам",
    "Игра специально для тебя",
    "Настоящий подарок от логопеда",
  ].forEach((name, i) =>
    add(
      "gift" + i,
      name,
      [10, 10, 15, 15, 15, 20, 25, 25, 30, 50, 100][i],
      [
        "tiles3",
        "stuff8",
        "tiles9",
        "tiles14",
        "extra15",
        "pets11",
        "tiles3",
        "pets9",
        "tiles13",
        "stuff13",
        "stuff14",
      ][i],
      i === 10 ? 7 : i < 3 ? 5 : 6,
      "gift",
      i === 10
        ? "По договорённости с родителями"
        : "Логопед подготовит подарок для тебя",
    ),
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
export function catalogOrder(older = false) {
  const priority = (p: Product) =>
    p.kind === "coupon"
      ? 0
      : p.kind === "gift"
        ? 1
        : p.kind === "pet"
          ? 2
          : p.kind === "wear" || p.kind === "toy"
            ? 3
            : p.kind === "furniture"
              ? 4
              : 5;
  const highlight = (p: Product) =>
    p.kind === "coupon"
      ? ["coupon1", "coupon3", "coupon7", "coupon8"].includes(p.id)
        ? older && p.id === "coupon8"
          ? -1
          : 0
        : 1
      : p.featured
        ? 0
        : 1;
  return (a: Product, b: Product) =>
    priority(a) - priority(b) ||
    highlight(a) - highlight(b) ||
    a.price - b.price ||
    a.name.localeCompare(b.name, "ru");
}

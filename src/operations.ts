import {
  type State,
  type Command,
  type Product,
  type Student,
  type EventItem,
  seed,
} from "./model.ts";
import { transferData } from "./transfer.ts";
import { amount, check, readProgress, validate } from "./check.ts";
const id = () => crypto.randomUUID();
const now = () => new Date().toISOString();
function total(db: State, student: string) {
  return db.stickers.reduce(
    (n, row) => n + (row.student === student ? row.amount : 0),
    0,
  );
}
function progress(db: State, student: string) {
  const count = total(db, student),
    w = db.wallets.find((w) => w.student === student)!;
  const goal = db.products.find((p) => p.id === w.goal);
  const reached = !!goal && (w.separate ? w.savings : w.balance) >= goal.price;
  if (reached && !w.reached)
    db.diary.push({
      student,
      body: "Исполнилась мечта · " + goal.name,
      created: now(),
    });
  w.reached = reached;
  const purchases = db.purchases.filter((p) => p.student === student);
  const earned: Record<string, boolean> = {
    first: count >= 1,
    ten: count >= 10,
    hundred: count >= 100,
    album: count >= 30,
    dream: reached,
    buy: purchases.some((p) => p.price > 0),
    pet: purchases.some((p) => p.kind === "pet"),
    home: db.room.some((r) =>
      db.inventory.some((i) => i.student === student && i.id === r.id),
    ),
  };
  for (const { id: medal } of db.medals)
    if (
      earned[medal] === true &&
      !db.awards.some((a) => a.student === student && a.medal === medal)
    )
      db.awards.push({ student, medal, created: now() });
}
function upsert<T extends { id: string }>(rows: T[], row: T) {
  const i = rows.findIndex((o) => o.id === row.id);
  if (i === -1) rows.push(row);
  else rows[i] = row;
}
function apply(db: State, c: Command): State {
  const { op } = c,
    key = String(c.id ?? ""),
    title = String(c.title ?? "").trim(),
    n = Number(c.amount),
    f = c.data as Record<string, string>;
  let student = c.student;
  if (op === "restore") return readProgress(c.data as State);
  if (op === "migrate") {
    check(
      db.revision === 1 && !db.students.length,
      "Перенос возможен только в новый пустой кабинет",
    );
    const next = readProgress(c.data as State);
    check(next.students.length, "Выберите учеников для переноса");
    return next;
  }
  switch (op) {
    case "product": {
      const p = c.data as Product,
        original = db.products.find((t) => t.id === p.id);
      check(
        !original || original.kind === p.kind,
        "Создайте новый товар с нужным типом",
      );
      upsert(db.products, p);
      for (const s of db.students) progress(db, s.id);
      return db;
    }
    case "event":
      upsert(db.events, c.data as EventItem);
      return db;
    case "category":
      check(!db.categories.some((t) => t.name === title), "Категория уже есть");
      db.categories.push({ id: key, name: title });
      return db;
    case "medal":
      db.medals.push({ id: key, name: title, image: String(c.image) });
      return db;
    case "rules":
      db.settings.find((t) => t.id === "rules")!.data =
        c.data as State["settings"][number]["data"];
      return db;
  }
  const adding = op === "student" && !student;
  if (adding) {
    student = id();
    db.students.push({
      id: student,
      style: {},
      archived: false,
      pinned: false,
      interior: 0,
      house_style: null,
      house_name: null,
      card: "",
      favorite: "",
    } as Student);
    db.wallets.push({
      student,
      balance: 0,
      savings: 0,
      goal: "",
      separate: false,
      reached: false,
    });
  }
  const s = db.students.find((t) => t.id === student),
    w = db.wallets.find((t) => t.student === student);
  check(s && student && w, "Выберите ученика");
  check(
    !s.archived ||
      ["archive", "delete", "student", "pin", "deliver"].includes(op),
    "Сначала восстановите профиль из архива",
  );
  const owner = student;
  const post = (kind: string, label: string, delta: number, purchase = "") => {
    const prior = w.balance;
    check(amount(prior + delta), "Проверьте доступный баланс");
    w.balance += delta;
    db.operations.push({
      id: id(),
      student: owner,
      seq: 1 + db.operations.filter((row) => row.student === owner).length,
      kind,
      title: label,
      prior,
      balance: w.balance,
      delta: delta || 0,
      comment: String(c.comment ?? ""),
      purchase,
      created: now(),
    });
  };
  const sticker = (qty: number) => {
    if (qty)
      db.stickers.push({
        id: id(),
        student: owner,
        album: "base",
        image: "tiles9",
        amount: qty,
        created: now(),
      });
  };
  switch (op) {
    case "student": {
      Object.assign(s, {
        name: f.name.trim(),
        age: f.age ? Number(f.age) : undefined,
        avatar: f.avatar,
        color: f.color,
        started: f.started || "",
        note: f.note || "",
      });
      s.style.theme = f.theme || s.style.theme || "auto";
      if (adding) {
        const stars = Number(f.stickers ?? 0);
        check(
          amount(stars) && amount(n),
          "Проверьте количество наклеек и баланс",
        );
        if (n) post("adjust", "Начальный баланс", n);
        sticker(stars);
      }
      break;
    }
    case "pin":
      s.pinned = !s.pinned;
      break;
    case "archive":
      s.archived = !s.archived;
      break;
    case "delete":
      return transferData(
        db,
        new Set(db.students.filter((t) => t.id !== student).map((t) => t.id)),
      );
    case "import":
    case "sticker":
    case "setStickers":
      check(
        amount(n) && (op === "setStickers" || n > 0),
        "Проверьте количество наклеек",
      );
      sticker(op === "setStickers" ? n - total(db, student) : n);
      break;
    case "credit":
    case "bonus":
    case "adjust":
    case "save":
    case "take":
    case "wheel":
      check(amount(n) && (op === "adjust" || n > 0), "Проверьте сумму");
      if (op === "adjust")
        post("adjust", "Корректировка баланса", n - w.balance);
      else if (op === "save" || op === "take") {
        const delta = op === "save" ? -n : n;
        w.savings -= delta;
        check(amount(w.savings), "Проверьте сумму в копилке");
        post("saving", delta > 0 ? "Из копилки" : "В копилку", delta);
      } else if (op === "wheel") {
        check(
          n <= 5 && db.events.some((e) => e.id === "wheel" && e.active),
          "Колесо отключено",
        );
        post("bonus", "Колесо подарков", n);
      } else post(op, title, n);
      break;
    case "buy":
    case "gift": {
      const ids = c.data;
      check(
        Array.isArray(ids) && ids.length && new Set(ids).size === ids.length,
        "Проверьте корзину",
      );
      for (const product of ids) {
        const p = db.products.find((t) => t.id === product);
        check(
          p &&
            p.availability === "active" &&
            (!p.season || db.events.some((e) => e.id === p.season && e.active)),
          "Проверьте доступность товара",
        );
        const reward = db.products.find((t) => t.id === (p.prize || p.id))!;
        const { kind, image } = reward,
          ref = id(),
          price = op === "gift" ? 0 : p.price,
          name = p.kind === "box" ? p.name + " · " + reward.name : p.name;
        const status =
          kind === "coupon" ? "ready" : kind === "gift" ? "pending" : "bought";
        db.purchases.push({
          id: ref,
          student,
          product,
          reward: reward.id,
          name,
          image,
          price,
          kind,
          status,
          created: now(),
        });
        post(op, name, -price, ref);
        if (status === "bought") {
          db.inventory.push({
            id: ref,
            student,
            product: reward.id,
            scale_pct: 100,
          });
          if (kind === "pet") {
            db.pets.push({ id: ref, nickname: reward.name, accessories: [] });
            s.favorite ||= ref;
          }
          if (kind === "toy" || kind === "furniture")
            db.furniture.push({ id: ref });
        }
        db.wishes = db.wishes.filter(
          (x) => x.student !== student || x.product !== product,
        );
        if (w.goal === product) w.goal = "";
      }
      break;
    }
    case "use":
    case "deliver":
    case "refund": {
      const p = db.purchases.find((p) => p.id === key && p.student === student);
      check(p, "Покупка не найдена");
      if (op === "use" && p.status === "ready") p.status = "used";
      else if (op === "deliver" && p.status === "pending") p.status = "given";
      else if (
        op === "refund" &&
        ["ready", "pending", "bought"].includes(p.status)
      ) {
        p.status = "cancelled";
        db.inventory = db.inventory.filter((i) => i.id !== key);
        db.room = db.room.filter((r) => r.id !== key);
        db.furniture = db.furniture.filter((r) => r.id !== key);
        db.pets = db.pets.filter((r) => r.id !== key);
        if (s.favorite === key) s.favorite = "";
        if (
          s.card === p.reward &&
          !db.inventory.some(
            (i) => i.student === student && i.product === p.reward,
          )
        )
          s.card = "";
        post("refund", "Возврат · " + p.name, p.price, p.id);
      } else throw Error("Награда уже обработана");
      break;
    }
    case "wish":
    case "cart": {
      const i = db.wishes.findIndex(
        (x) => x.student === student && x.product === key && x.list === op,
      );
      if (i === -1) db.wishes.push({ student, product: key, list: op });
      else db.wishes.splice(i, 1);
      break;
    }
    case "goal":
      if (w.goal !== key || w.separate !== !!c.separate) w.reached = false;
      w.goal = key;
      w.separate = !!c.separate;
      if (
        key &&
        !db.wishes.some(
          (x) =>
            x.student === student && x.product === key && x.list === "wish",
        )
      )
        db.wishes.push({ student, product: key, list: "wish" });
      break;
    case "award":
      check(
        !db.awards.some((a) => a.medal === key && a.student === student),
        "Медаль уже получена",
      );
      db.awards.push({ student, medal: key, created: now() });
      break;
    case "diary":
      db.diary.push({ student, body: title, created: now() });
      break;
    case "card":
      check(
        !key ||
          (db.inventory.some(
            (i) => i.student === student && i.product === key,
          ) &&
            db.products.some((p) => p.id === key && p.kind === "card")),
        "Выберите купленную карту",
      );
      s.card = key;
      break;
    case "avatar":
      s.style = f;
      s.avatar = String(c.image);
      s.color = String(c.color);
      break;
    case "interior":
      s.interior = n;
      break;
    case "house":
      check(
        title && title.length <= 32 && [0, 1, 2].includes(n),
        "Выберите стиль и укажите название дома",
      );
      s.house_name = title;
      s.house_style = n;
      break;
    case "pet":
    case "favorite":
    case "place":
    case "resize":
    case "remove": {
      const item = db.inventory.find(
          (i) => i.student === student && i.id === key,
        ),
        pet = db.pets.find((p) => p.id === key);
      check(item, "Объект не найден");
      if (op === "favorite" || op === "pet") {
        check(pet, "Выберите питомца");
        if (op === "favorite") s.favorite = key;
        else {
          pet.nickname = title;
          pet.accessories = c.data as string[];
        }
      } else if (op === "remove") db.room = db.room.filter((r) => r.id !== key);
      else {
        check(
          pet || db.furniture.some((i) => i.id === key),
          "Выберите питомца или предмет",
        );
        if (op === "resize") {
          check(amount(n) && n >= 50 && n <= 160, "Проверьте размер");
          item.scale_pct = n;
        } else
          upsert(db.room, {
            id: key,
            zone: Number(f.zone ?? 0),
            x: Number(f.x),
            y: Number(f.y),
          });
      }
      break;
    }
    default:
      throw Error("Неизвестная операция");
  }
  progress(db, student);
  return db;
}
export function transact(state: State, c: Command) {
  if (c.op === "read") return state;
  check(
    state.revision === c.revision,
    "Данные изменились. Обновите страницу и проверьте операцию",
  );
  const next = apply(structuredClone(state), structuredClone(c));
  next.revision = state.revision + 1;
  return validate(next);
}
export function fresh() {
  return validate({ ...seed(), revision: 1 });
}
export function example() {
  let state = fresh();
  const run = (c: Command) =>
    (state = transact(state, { ...c, revision: state.revision }));
  run({
    op: "student",
    amount: 50,
    data: {
      name: "Миша",
      age: 7,
      avatar: "tiles10",
      color: "#efe8ca",
      note: "Вымышленный профиль для знакомства с ЛогоМаркетом.",
      stickers: 24,
    },
  });
  const student = state.students[0].id;
  run({ op: "buy", student, data: ["pet0", "decor5"] });
  run({ op: "sticker", student, amount: 3 });
  run({ op: "goal", student, id: "pet4" });
  return state;
}

// A repeated request returns the committed snapshot. Older retries also carry
// a stale revision, so trimming this list cannot apply an operation twice.
export type Journal = State & { requests?: string[] };
export function commit(state: Journal, c: Command): Journal {
  if (c.op === "read") return state;
  check(c.request, "Не указан номер операции");
  if (state.requests?.includes(c.request)) return state;
  const next = transact(state, c);
  return {
    ...next,
    requests: [...(state.requests ?? []).slice(-255), c.request],
  };
}

import { seed, kinds, status, types, type State } from "./model.ts";

export function check(
  value: unknown,
  reason = "Копия не прошла проверку целостности",
): asserts value {
  if (!value) throw new Error(reason);
}
export const amount = (n: number) =>
  Number.isInteger(n) && n >= 0 && n <= 2147483647;
const nonempty = (s: string) => typeof s === "string" && !!s.trim();
function unique<T extends { id: string }>(rows: T[]) {
  const map = new Map(rows.map((row) => [row.id, row]));
  check(map.size === rows.length && rows.every((r) => nonempty(r.id)));
  return map;
}
export function validate(db: State) {
  check(
    db.version === 1 && Number.isSafeInteger(db.revision) && db.revision >= 0,
  );
  const students = unique(db.students),
    products = unique(db.products),
    categories = unique(db.categories),
    events = unique(db.events),
    medals = unique(db.medals),
    albums = unique(db.albums);
  const purchases = unique(db.purchases),
    inventory = unique(db.inventory),
    pets = unique(db.pets),
    furniture = unique(db.furniture);
  unique(db.room);
  unique(db.operations);
  unique(db.stickers);
  const rules = unique(db.settings).get("rules")?.data;
  check(
    rules &&
      rules.quick.length &&
      rules.quick.every((n) => amount(n) && n > 0) &&
      rules.reasons.length &&
      rules.reasons.every(nonempty),
  );
  check(albums.has("base") && products.size && categories.size);
  for (const rows of [db.categories, db.events, db.medals, db.albums])
    check(rows.every((row) => nonempty(row.name)));
  for (const p of db.products) {
    check(
      nonempty(p.name) &&
        nonempty(p.image) &&
        typeof p.description === "string" &&
        amount(p.price) &&
        p.price > 0 &&
        p.price <= 1000000 &&
        categories.has(p.category) &&
        Object.hasOwn(kinds, p.kind) &&
        ["active", "hidden", "archived"].includes(p.availability) &&
        (!p.season || events.has(p.season)),
    );
    check(
      p.kind === "box"
        ? products.has(p.prize!) && products.get(p.prize!)?.kind !== "box"
        : !p.prize,
      "Укажите подарок",
    );
  }
  for (const s of db.students) {
    check(
      nonempty(s.name) &&
        s.name.length <= 40 &&
        s.style &&
        typeof s.style === "object" &&
        nonempty(s.avatar) &&
        nonempty(s.color) &&
        (!s.age || (amount(s.age) && s.age <= 99)),
    );
    check(
      !s.favorite ||
        (pets.has(s.favorite) && inventory.get(s.favorite)?.student === s.id),
    );
    check(
      (s.house_style == null && s.house_name == null) ||
        ([0, 1, 2].includes(s.house_style!) &&
          nonempty(s.house_name!) &&
          s.house_name!.length <= 32),
    );
    check(amount(s.interior) && s.interior <= 8);
  }
  const totals = new Map(
    db.students.map((s) => [
      s.id,
      { balance: 0, savings: 0, seq: 0, count: 0 },
    ]),
  );
  const paid = new Set<string>(),
    returned = new Set<string>();
  for (const o of db.operations.slice().sort((a, b) => a.seq - b.seq)) {
    const t = totals.get(o.student);
    check(
      t &&
        o.seq === ++t.seq &&
        Object.hasOwn(types, o.kind) &&
        nonempty(o.title) &&
        Number.isFinite(Date.parse(o.created)),
    );
    check(
      o.prior === t.balance &&
        amount(o.balance) &&
        Number.isInteger(o.delta) &&
        o.balance === o.prior + o.delta,
    );
    t.balance = o.balance;
    if (o.kind === "saving") t.savings -= o.delta;
    check(amount(t.savings));
    if (["buy", "gift", "refund"].includes(o.kind)) {
      const p = purchases.get(o.purchase);
      check(p && p.student === o.student);
      if (o.kind === "refund") {
        check(paid.has(p.id) && !returned.has(p.id) && o.delta === p.price);
        returned.add(p.id);
      } else {
        check(
          !paid.has(p.id) &&
            o.delta === -p.price &&
            (o.kind !== "gift" || p.price === 0),
        );
        paid.add(p.id);
      }
    } else check(!o.purchase);
  }
  for (const row of db.stickers) {
    const t = totals.get(row.student);
    check(
      t &&
        albums.has(row.album) &&
        Number.isInteger(row.amount) &&
        row.amount !== 0,
    );
    t.count += row.amount;
  }
  for (const w of db.wallets) {
    const t = totals.get(w.student);
    check(
      t &&
        amount(t.count) &&
        t.balance === w.balance &&
        t.savings === w.savings &&
        (!w.goal || products.has(w.goal)),
    );
    totals.delete(w.student);
  }
  check(!totals.size);
  for (const p of db.purchases) {
    check(
      products.has(p.product) &&
        products.has(p.reward) &&
        paid.has(p.id) &&
        amount(p.price) &&
        nonempty(p.name) &&
        Object.hasOwn(status, p.status) &&
        Object.hasOwn(kinds, p.kind) &&
        Number.isFinite(Date.parse(p.created)),
    );
    check(
      (p.status === "cancelled") === returned.has(p.id) &&
        (p.status === "bought") === inventory.has(p.id),
    );
    check(
      p.status === "cancelled" ||
        (p.kind === "coupon"
          ? ["ready", "used"].includes(p.status)
          : p.kind === "gift"
            ? ["pending", "given"].includes(p.status)
            : p.status === "bought"),
    );
  }
  for (const i of db.inventory) {
    const p = purchases.get(i.id);
    check(
      p &&
        p.reward === i.product &&
        p.student === i.student &&
        amount(i.scale_pct) &&
        i.scale_pct >= 50 &&
        i.scale_pct <= 160,
    );
    check(
      (p.kind === "pet") === pets.has(i.id) &&
        ["toy", "furniture"].includes(p.kind) === furniture.has(i.id),
    );
  }
  for (const p of db.pets)
    check(
      inventory.has(p.id) &&
        nonempty(p.nickname) &&
        Array.isArray(p.accessories),
    );
  for (const f of db.furniture) check(inventory.has(f.id));
  for (const r of db.room) {
    check(
      (pets.has(r.id) || furniture.has(r.id)) &&
        amount(r.zone) &&
        r.zone <= 4 &&
        [r.x, r.y].every((n) => Number.isFinite(n) && n >= 0 && n <= 100),
    );
    check(
      !r.zone ||
        students.get(inventory.get(r.id)!.student)?.house_style != null,
      "Сначала создайте дом",
    );
  }
  for (const w of db.wishes)
    check(
      students.has(w.student) &&
        products.has(w.product) &&
        ["wish", "cart"].includes(w.list),
    );
  for (const a of db.awards)
    check(students.has(a.student) && medals.has(a.medal));
  for (const d of db.diary) check(students.has(d.student) && nonempty(d.body));
  return db;
}

// Normalize pre-house and pre-game exports without changing receipts or custom prices.
export function readProgress(input: State) {
  const db = structuredClone(input),
    base = seed();
  for (const [key, value] of Object.entries(base))
    if (Array.isArray(value)) check(Array.isArray(db[key as keyof State]));
  for (const i of db.inventory) i.scale_pct ??= 100;
  for (const r of db.room) r.zone ??= 0;
  for (const s of db.students) {
    s.house_style ??= null;
    s.house_name ??= null;
  }
  if (!db.products.some((p) => p.id === "pet12"))
    db.products.push(base.products.find((p) => p.id === "pet12")!);
  if (db.products.length && !db.categories.some((c) => c.id === "cat10")) {
    db.categories.push(base.categories.find((c) => c.id === "cat10")!);
    const retired = [
      "Суперподсказка",
      "Золотой билет",
      "Повелитель игр",
      "Тайное приключение",
      "Игровые 5 минут",
      "Выбираю всё",
      "Набор игровых карточек по интересам",
    ];
    for (const p of db.products)
      if (retired.includes(p.name) && /^(coupon[023457]|gift8)$/.test(p.id))
        p.availability = "archived";
    for (const item of base.products.filter((p) =>
      ["coupon", "gift"].includes(p.kind),
    )) {
      const old = db.products.find((p) => p.id === item.id);
      if (!old) db.products.push(item);
      else if (
        old.kind === item.kind &&
        [
          item.name,
          "Сам себе режиссёр",
          "Именная открытка",
          "Персональные обои для телефона или планшета",
          "Набор наклеек для печати",
          "Цифровой персонаж",
          "Сказка про ученика",
          "Персональная игра",
        ].includes(old.name)
      ) {
        Object.assign(old, {
          ...item,
          image: old.image.startsWith("data:") ? old.image : item.image,
          availability: old.availability,
        });
      }
    }
  }
  return validate(db);
}

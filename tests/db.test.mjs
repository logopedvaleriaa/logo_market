import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { seed } from "../src/model.ts";
import { transferData } from "../src/transfer.ts";
// SQL snapshots don't guarantee the order of rows within each table.
function ordered(snapshot) {
  return Object.fromEntries(
    Object.entries(snapshot).map(([key, rows]) => [
      key,
      Array.isArray(rows)
        ? rows.map((row) => JSON.stringify(row)).sort()
        : rows,
    ]),
  );
}
test("База, права и покупки", async () => {
  const db = new PGlite();
  try {
    for (const f of ["src/mock.sql", "supabase/schema.sql"])
      await db.exec(readFileSync(f, "utf8"));
    await db.exec("update lm.control set admin=auth.uid(); set role anon");
    const run = async (cmd) =>
      (
        await db.query("select public.market($1::jsonb) as doc", [
          JSON.stringify(cmd),
        ])
      ).rows[0].doc;
    await assert.rejects(run({ op: "read" }), /permission denied/);
    await db.exec("set role authenticated; set demo.aal='aal1'");
    await assert.rejects(run({ op: "read" }), /администратора/);
    await db.exec(
      "set demo.aal='aal2'; set demo.uid='22222222-2222-4222-8222-222222222222'",
    );
    await assert.rejects(run({ op: "read" }), /администратора/);
    await db.exec("set demo.uid='11111111-1111-4111-8111-111111111111'");
    await assert.rejects(
      db.query("select * from lm.students"),
      /permission denied/,
    );
    let state = await run({
      op: "seed",
      revision: 0,
      request: crypto.randomUUID(),
      data: seed(),
    });
    let student;
    const send = async (op, fields = {}) =>
      (state = await run({
        op,
        revision: state.revision,
        request: crypto.randomUUID(),
        student,
        ...fields,
      }));
    await send("student", {
      amount: 5,
      data: { name: "Тест", avatar: "tiles10", color: "#ffffff", stickers: 3 },
    });
    student = state.students[0].id;
    const req = {
      student,
      op: "sticker",
      id: "base",
      amount: 3,
      image: "tiles9",
      revision: state.revision,
      request: crypto.randomUUID(),
    };
    await send("sticker", req);
    assert.equal((await run(req)).wallets[0].balance, 5);
    assert.equal(state.operations.length, 1);
    assert.equal(
      state.stickers.reduce((sum, row) => sum + row.amount, 0),
      6,
    );
    assert.equal(
      state.products.filter((row) => row.kind === "coupon").length,
      18,
    );
    await assert.rejects(
      run({ ...req, request: crypto.randomUUID() }),
      /изменились/,
    );
    await send("import", {
      id: "base",
      image: "tiles9",
      amount: 8,
      confirmed: true,
    });
    assert.equal(state.wallets[0].balance, 5);
    await send("setStickers", { amount: 0 });
    assert.equal(
      state.stickers.reduce((sum, row) => sum + row.amount, 0),
      0,
    );
    await assert.rejects(send("setStickers", { amount: -1 }));
    await send("setStickers", { amount: 14 });
    assert.equal(state.wallets[0].balance, 5);
    await send("credit", { title: "Старание", amount: 3 });
    assert.equal(state.wallets[0].balance, 8);
    await assert.rejects(send("buy", { data: ["coupon1", "pet0"] }));
    assert.equal((await run({ op: "read" })).purchases.length, 0);
    await send("credit", { title: "Занятие", amount: 12 });
    await send("buy", { data: ["coupon1"] });
    const id = state.purchases[0].id;
    await send("use", { id });
    await assert.rejects(send("use", { id }));
    await assert.rejects(send("refund", { id }));
    await send("bonus", { amount: 30, title: "Бонус" });
    await send("goal", { id: "pet3", separate: true });
    await send("save", { amount: 20 });
    assert.equal(state.wallets[0].reached, true);
    await send("take", { amount: 20 });
    await send("buy", { data: ["pet3"] });
    const pet = state.pets[0].id;
    await send("place", { id: pet, data: { x: 50, y: 50 } });
    const old = structuredClone(state);
    delete old.students[0].house_style;
    delete old.students[0].house_name;
    delete old.room[0].zone;
    delete old.inventory[0].scale_pct;
    old.products = old.products.filter((row) => row.id !== "pet12");
    await send("restore", { data: old, student: undefined });
    const horse = state.products.find((row) => row.id === "pet12");
    assert.deepEqual(
      horse,
      seed().products.find((row) => row.id === "pet12"),
    );
    assert.equal(horse.name, "Лошадь");
    await send("product", {
      data: { ...horse, price: 37, availability: "hidden" },
    });
    assert.equal(state.room[0].zone, 0);
    assert.equal(state.inventory[0].scale_pct, 100);
    await assert.rejects(send("resize", { id: pet, amount: 49 }), /размер/);
    await assert.rejects(send("resize", { id: pet, amount: 161 }), /размер/);
    await send("resize", { id: pet, amount: 135 });
    assert.equal(state.inventory[0].scale_pct, 135);
    await assert.rejects(
      send("place", { id: pet, data: { zone: 2, x: 23, y: 76 } }),
      /создайте дом/,
    );
    await assert.rejects(send("house", { title: " ", amount: 1 }));
    await send("house", { title: "Дача", amount: 2 });
    assert.equal(state.room[0].zone, 0);
    await send("place", { id: pet, data: { zone: 2, x: 23, y: 76 } });
    await send("house", { title: "У моря", amount: 1 });
    await send("restore", { data: state, student: undefined });
    assert.equal(state.students[0].house_style, 1);
    assert.deepEqual(
      state.products.filter((row) => row.id === "pet12"),
      [{ ...horse, price: 37, availability: "hidden" }],
    );
    assert.equal(state.inventory[0].scale_pct, 135);
    assert.equal(state.students[0].house_name, "У моря");
    assert.deepEqual(state.room, [{ id: pet, zone: 2, x: 23, y: 76 }]);
    await assert.rejects(
      send("place", { id: pet, data: { zone: 5, x: 25, y: 76 } }),
    );
    await send("place", { id: pet, data: { zone: 4, x: 66, y: 75 } });
    assert.equal(state.room.length, 1);
    assert.equal(state.room[0].zone, 4);
    await send("remove", { id: pet });
    assert.equal(state.room.length, 0);
    assert.equal(state.inventory[0].scale_pct, 135);
    await send("place", { id: pet, data: { zone: 3, x: 66, y: 75 } });
    await send("refund", { id: pet });
    assert.equal(state.room.length, 0);
    await assert.rejects(send("refund", { id: pet }));
    assert.equal(state.wallets[0].balance, 35);
    await send("restore", { data: state, student: undefined });
    assert.equal(
      state.stickers.reduce((sum, r) => sum + r.amount, 0),
      14,
    );
    await assert.rejects(
      send("restore", { data: { ...state, wallets: [] }, student: undefined }),
    );
    await send("adjust", { amount: 100, comment: "Проверка" });
    const box = state.products.find((p) => p.id === "box");
    await send("buy", { data: ["box", "card1"] });
    await send("card", { id: "card1" });
    const saved = state.purchases.find((r) => r.product === "box");
    assert.equal(saved.reward, box.prize);
    await send("product", { data: { ...box, price: 50 } });
    assert.equal(state.purchases.find((r) => r.id === saved.id).price, 10);
    await send("gift", { data: ["gift10"] });
    assert.equal(state.wallets[0].balance, 80);
    await send("deliver", {
      id: state.purchases.find((r) => r.product === "gift10").id,
    });
    await send("wish", { id: "pet1" });
    await send("cart", { id: "pet1" });
    assert.equal(state.wallets[0].balance, 80);
    await send("archive");
    await assert.rejects(send("buy", { data: ["topic"] }), /архива/);
    await send("archive");
    await send("event", {
      data: { ...state.events.find((e) => e.id === "wheel"), active: true },
    });
    await send("wheel", { amount: 4 });
    assert.equal(state.wallets[0].balance, 84);
    await send("restore", { data: state, student: undefined });
    const previous = structuredClone(state);
    previous.categories = previous.categories.filter((c) => c.id !== "cat10");
    previous.products = previous.products.filter((p) => p.category !== "cat10");
    previous.products.push({
      ...previous.products.find((p) => p.id === "coupon1"),
      id: "coupon0",
      name: "Суперподсказка",
    });
    Object.assign(
      previous.products.find((p) => p.id === "coupon1"),
      { name: "Сам себе режиссёр", price: 5 },
    );
    Object.assign(
      previous.products.find((p) => p.id === "gift10"),
      { price: 100 },
    );
    await send("restore", { data: previous, student: undefined });
    assert.equal(
      state.products.find((p) => p.id === "coupon0").availability,
      "archived",
    );
    for (const p of seed().products.filter((p) =>
      ["gift", "coupon"].includes(p.kind),
    )) {
      const actual = state.products.find((a) => a.id === p.id);
      assert.equal(actual.price, p.price, p.id);
      assert.equal(actual.name, p.name, p.id);
    }
    assert.deepEqual(
      state.purchases.find((p) => p.id === id),
      previous.purchases.find((p) => p.id === id),
    );
    await send("product", {
      data: { ...state.products.find((p) => p.id === "coupon1"), price: 29 },
    });
    await send("restore", { data: state, student: undefined });
    assert.equal(state.products.find((p) => p.id === "coupon1").price, 29);
    assert.equal(state.purchases.find((p) => p.id === id).price, 15);
    const before = state;
    await assert.rejects(
      send("restore", {
        data: { ...state, wallets: [{ ...state.wallets[0], balance: 400 }] },
        student: undefined,
      }),
    );
    assert.equal((await run({ op: "read" })).wallets[0].balance, 84);
    await send("student", {
      student: undefined,
      amount: 0,
      data: {
        name: "Другой",
        avatar: "tiles11",
        color: "#ffffff",
        stickers: 0,
      },
    });
    assert.equal(state.wallets.find((w) => w.student !== student).balance, 0);
    const other = state.students.find((row) => row.id !== student).id;
    await send("gift", { student: other, data: ["decor0"] });
    await send("gift", { student: other, data: ["decor0"] });
    const copies = state.inventory.filter((row) => row.student === other);
    await assert.rejects(
      send("resize", { id: copies[0].id, amount: 160 }),
      /не найден/,
    );
    await send("resize", { student: other, id: copies[0].id, amount: 160 });
    const subset = transferData(state, new Set([student]));
    assert.deepEqual(
      ordered(subset),
      ordered({ ...before, revision: state.revision }),
    );
    assert.equal(
      state.inventory.find((row) => row.id === copies[1].id).scale_pct,
      100,
    );
    assert.equal(
      state.inventory.find((row) => row.id === copies[0].id).scale_pct,
      160,
    );
    await send("delete");
    assert.equal(state.students.length, 1);
    assert.equal(
      state.operations.filter((row) => row.student === student).length,
      0,
    );
    await send("restore", { data: before, student: undefined });
    assert.equal(state.students[0].id, student);
    await assert.rejects(
      send("migrate", { student: undefined, data: subset }),
      /пустую базу/,
    );
    // Simulate a second installation after its first authenticated read.
    await db.exec(
      "reset role; update lm.control set revision=0; set role authenticated",
    );
    state = await run({
      op: "seed",
      revision: 0,
      request: crypto.randomUUID(),
      data: seed(),
    });
    const migrate = {
      op: "migrate",
      request: crypto.randomUUID(),
      revision: state.revision,
      data: subset,
    };
    await assert.rejects(run({ ...migrate, data: { ...subset, wallets: [] } }));
    assert.deepEqual(await run({ op: "read" }), state);
    const migrated = await run(migrate);
    assert.deepEqual(ordered(migrated), ordered({ ...subset, revision: 2 }));
    assert.deepEqual(await run(migrate), migrated);
    await assert.rejects(
      run({ ...migrate, revision: 2, request: crypto.randomUUID() }),
      /пустую базу/,
    );
    assert.deepEqual(await run({ op: "read" }), migrated);
  } finally {
    await db.close();
  }
});

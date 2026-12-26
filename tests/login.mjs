import { chromium, webkit } from "playwright";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { example, transact } from "../src/operations.ts";
const engine = process.env.WEBKIT ? webkit : chromium;
const context = await engine.launchPersistentContext("", {
  executablePath:
    engine === webkit ? process.env.WEBKIT_PATH : process.env.CHROMIUM_PATH,
});
const preview = process.env.APP_URL || "http://127.0.0.1:4173/";
const local =
  "http://127.0.0.1:" + (15000 + Math.floor(Math.random() * 35000)) + "/";
const site = "https://" + crypto.randomUUID() + ".test/logo_market/";
const password = crypto.randomUUID().slice(0, 8);
const errors = [];

context.setDefaultTimeout(7500);
context.on("weberror", (e) => errors.push(e.error().message));
for (const origin of [local, site])
  await context.route(origin + "**", async (route) => {
    const req = route.request();
    if (req.method() !== "GET") errors.push(req.method());
    const url = req.url().replace(origin, preview);
    await route.fulfill({ response: await context.request.get(url) });
  });
const click = (page, text) =>
  page.getByRole("button", { name: text, exact: true }).first().click();
const fill = (page, pass = password) =>
  page.locator("input[name=password]").fill(pass);
const download = async (page) => {
  const file = page.waitForEvent("download");
  await click(page, "Скачать защищённую копию");
  const result = await file;
  return {
    name: result.suggestedFilename(),
    mimeType: "application/json",
    buffer: await readFile(await result.path()),
  };
};
let page = await context.newPage();
try {
  const sample = example();
  const data = transact(sample, {
    op: "student",
    revision: sample.revision,
    amount: 42,
    data: {
      name: "Проверка",
      avatar: "pets16",
      color: "#efe8ca",
      stickers: 20,
    },
  });
  await page.goto(local);
  await page.getByText("Защитить кабинет").waitFor();
  await page.evaluate(async (data) => {
    const db = await new Promise((resolve, reject) => {
      const req = indexedDB.open("keyval-store");
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    await new Promise((resolve, reject) => {
      const tx = db.transaction("keyval", "readwrite");
      tx.objectStore("keyval").put(data, "lm-fiction-v1");
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }, data);
  await page.reload();
  await page.getByText(/Перенести профили · 1/).waitFor();
  await fill(page);
  await page.locator("input[name=repeat]").fill(password);
  await click(page, "Сохранить кабинет");
  await page.getByText("Кабинет логопеда", { exact: true }).first().waitFor();
  assert.equal(await page.getByText("Миша", { exact: true }).count(), 0);
  await page.getByText("Проверка", { exact: true }).first().waitFor();
  const file = await download(page);
  assert(!file.buffer.toString().includes("Проверка"));
  assert(!file.buffer.toString().includes(password));
  console.log("Прежний профиль найден, Миша исключён, копия зашифрована");
  page = await context.newPage();
  await page.goto(site + "#admin");
  await page.getByText("Открыть кабинет").waitFor();
  assert.equal(await page.getByText("Проверка", { exact: true }).count(), 0);
  assert.equal(await page.getByText("Попробовать с Мишей").count(), 0);
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 860 });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "Ширина " + width,
    );
  }
  if (process.env.LM_PREVIEW)
    await page.screenshot({ path: process.env.LM_PREVIEW });
  await page.locator("input[type=file]").setInputFiles(file);
  await fill(page, password + "no");
  await click(page, "Войти");
  await page.getByText(/Проверьте пароль/).waitFor();
  await fill(page);
  await click(page, "Войти");
  await page.getByText("Проверка", { exact: true }).first().click();
  assert.match(await page.locator(".stats").innerText(), /42 LC/);
  await click(page, "Начислить");
  await click(page, "+3 LC");
  await click(page.locator("dialog[open]"), "Начислить");
  await page.locator("dialog[open]").waitFor({ state: "hidden" });
  await page.reload();
  await page.getByText("Вход для логопеда").waitFor();
  await fill(page);
  await click(page, "Войти");
  assert.match(await page.locator(".stats").innerText(), /45 LC/);
  await page.locator('button[title="Настройки"]').first().click();
  await page.locator("dialog input[type=file]").setInputFiles(file);
  await fill(page);
  await click(page, "Проверить копию");
  const previous = page.waitForEvent("download");
  await click(page, "Подтвердить замену");
  await previous;
  await page.getByText("Проверка", { exact: true }).first().click();
  assert.match(await page.locator(".stats").innerText(), /42 LC/);
  await page.locator('button[title="Настройки"]').first().click();
  await click(page, "Закрыть кабинет");
  await page.getByText("Вход для логопеда").waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Первый вход, неверный пароль, начисление, повторный вход, восстановление и блокировка прошли",
  );
} catch (e) {
  console.log(errors, (await page.locator("body").innerText()).slice(0, 600));
  throw e;
} finally {
  await context.close();
}

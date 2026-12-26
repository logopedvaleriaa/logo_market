import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
const browser = await (process.env.WEBKIT ? webkit : chromium).launch({
  executablePath: process.env.WEBKIT
    ? process.env.WEBKIT_PATH
    : process.env.CHROMIUM_PATH,
});
const page = await browser.newPage({
  viewport: { width: 1280, height: 940 },
  reducedMotion: "reduce",
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.setDefaultTimeout(7500);
const dialog = page.locator("dialog[open]");
const button = (name, root = page) =>
  root.getByRole("button", { name, exact: true }).first();
const click = (name, root = page) => button(name, root).click();
const card = (name, type = ".product") =>
  page
    .locator(type)
    .filter({ has: page.getByRole("heading", { name, exact: true }) });
const activities = [
  ["Крестики-нолики", 15],
  ["Мемори", 15],
  ["Угадай, кто я", 20],
  ["Что пропало?", 15],
  ["Морской бой", 30],
  ["Угадай по фрагменту", 20],
  ["Правда или ложь", 20],
  ["Нарисуй и угадай", 25],
  ["Тайная комната", 35],
  ["Колесо испытаний", 25],
  ["Викторина по интересам", 40],
  ["Побег из лабиринта", 35],
  ["Битва с логопедом", 30],
  ["Секретный квест", 50],
  ["Я выбираю", 15],
];
try {
  await page.goto(process.env.APP_URL || "http://127.0.0.1:5173/");
  await page.getByText("Попробовать с Мишей").click();
  await click("Магазин");
  await page.locator(".product").first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  assert.deepEqual(
    (await page.locator(".product h3").allTextContents()).slice(0, 4),
    [
      "Я выбираю",
      "Сегодня я логопед",
      "Моя любимая тема",
      "Занятие моей мечты",
    ],
  );
  assert.match(
    await card("Настоящий подарок от логопеда").innerText(),
    /200 LC/,
  );
  if (process.env.GAME_PREVIEW) {
    await page.evaluate(() =>
      Promise.all(
        [...document.querySelectorAll(".product img")]
          .slice(0, 4)
          .map((img) => img.decode()),
      ),
    );
    await page.screenshot({
      path: process.env.GAME_PREVIEW,
      animations: "disabled",
    });
  }
  await page.getByLabel("Категория").selectOption("cat10");
  assert.deepEqual(
    await page.locator(".product h3").allTextContents(),
    activities.slice(0, 14).map(([v]) => v),
  );
  await page.evaluate(() =>
    Promise.all(
      [...document.querySelectorAll(".product img")].map((img) => img.decode()),
    ),
  );
  await click("Мой мир");
  await click("Начислить");
  await dialog.locator('input[type="number"]').fill("1000");
  await click("Начислить", dialog);
  await dialog.waitFor({ state: "hidden" });
  await click("Магазин");
  for (const [i, [name, cost]] of activities.entries()) {
    await click("Купить", card(name));
    await click("Подтвердить · " + cost + " LC", dialog);
    await click("Закрыть", dialog);
    await click("Покупки");
    await click("Сыграть", card(name, ".ticket"));
    if (i === 14) await click("Крестики-нолики", dialog);
    await click("Начать игру", dialog);
    await page.locator(".play").waitFor();
    await page.setViewportSize({ width: 375, height: 780 });
    assert.ok(
      await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      name,
    );
    await page.setViewportSize({ width: 1280, height: 940 });
    switch (i) {
      case 0:
      case 14:
        for (let n of [1, 4, 2, 5, 3]) await click("Клетка " + n);
        await dialog.locator(".win").waitFor();
        break;
      case 1:
        await click("Карточка 1");
        await click("Карточка 2");
        break;
      case 2:
        await dialog.locator(".playboard button").first().click();
        await click("Вернуть всех");
        break;
      case 3:
        await click("Я запомнил");
        await dialog.locator(".play .row button").first().click();
        break;
      case 4:
        await click("Миша А1");
        await click("Логопед А1");
        break;
      case 5:
        await click("Показать целиком");
        await click("Дальше");
        break;
      case 6:
        await click("Правда");
        await click("Дальше");
        break;
      case 7:
        await click("Красный");
        await dialog.locator("canvas").click();
        await click("Сменить роли");
        break;
      case 8:
        for (let j = 1; j <= 6; j++) await click("Предмет " + j);
        await dialog.locator(".win").waitFor();
        break;
      case 9:
        await click("Крутить колесо");
        break;
      case 10:
        await click("Спорт");
        await click("Хоккей");
        await click("Дальше");
        break;
      case 11:
        for (const step of "RRDDLLDDRRRRDDDDRRRR")
          await click({ R: "Вправо", D: "Вниз", L: "Влево" }[step]);
        await dialog.locator(".win").waitFor();
        break;
      case 12:
        for (let j = 0; j < 6; j++)
          await dialog.locator(".playboard button:enabled").first().click();
        await dialog.locator(".win").waitFor();
        break;
      case 13:
        for (let word of ["За зайцем", "Ветер", "Эхо", "247"]) {
          await click(word);
          await click("Дальше");
        }
        await dialog.locator(".win").waitFor();
        break;
    }
    await click("Закончить игру");
    await click("Завершить");
    await dialog.waitFor({ state: "hidden" });
    assert.equal(await button("Сыграть", card(name, ".ticket")).count(), 0);
    console.log(name, "✓");
    await click("Магазин");
  }
  await page.reload();
  await click("Покупки");
  assert.equal(await page.locator(".ticket").count(), 15);
  assert.equal(await button("Сыграть").count(), 0);
  assert.deepEqual(errors, []);
} catch (e) {
  console.error(
    errors,
    await dialog.innerText({ timeout: 500 }).catch(() => ""),
  );
  throw e;
} finally {
  await browser.close();
}

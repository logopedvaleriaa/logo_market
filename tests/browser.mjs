import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
const page = await browser.newPage({ viewport: { width: 1280, height: 890 } });
const errors = [];
page.setDefaultTimeout(6000);
page.on("pageerror", (err) => errors.push(err.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
const btn = (name, root = page) =>
  root.getByRole("button", { name, exact: true }).first();
const click = (name, root) => btn(name, root).click();
const dlg = page.locator("dialog[open]");
const close = () => click("Закрыть", dlg);
const title = (text) =>
  page.getByRole("heading", { name: text }).first().waitFor();
const buy = async (name, price) => {
  await click("Магазин");
  await click(
    "Купить",
    page.locator(".product").filter({ hasText: name }).first(),
  );
  await click("Подтвердить · " + price + " LC", dlg);
  await title("Электронная квитанция");
  await close();
};
try {
  await page.goto(process.env.APP_URL || "http://127.0.0.1:5173/");
  await page.getByText("Попробовать с Мишей").click();
  await title(/Привет/);
  await click("Начислить");
  await click("Наклейки", dlg);
  await click("+3", dlg);
  await click("Сохранить наклейки", dlg);
  await page.getByText("30", { exact: true }).first().waitFor();
  assert.match(await page.locator(".stats").innerText(), /32 LC/);
  await click("Мои наклейки");
  assert.equal(await page.locator(".stickers img").count(), 30);
  await click("Указать общее число");
  await dlg.locator("input").fill("16");
  await click("Сохранить наклейки", dlg);
  await title("16 наклеек");
  await click("Мой мир");
  await click("Начислить");
  await click("+3 LC");
  await click("Начислить", dlg);
  await dlg.waitFor({ state: "hidden" });
  await page.reload();
  await title(/Привет/);
  assert.match(await page.locator(".stats").innerText(), /35 LC/);
  assert.match(await page.locator(".stats").innerText(), /16/);
  await click("Магазин");
  assert.equal(
    await page.locator(".product h3").first().innerText(),
    "Я выбираю",
  );
  await buy("Сегодня я логопед", 20);
  await click("Покупки");
  await click("Активировать");
  await click("Подтвердить");
  await page.getByText("Использован", { exact: true }).waitFor();
  for (let i = 0; i < 2; i++) {
    await click("Мой мир");
    await click("Начислить");
    await click("+10 LC");
    await click("Начислить", dlg);
    await dlg.waitFor({ state: "hidden" });
  }
  await buy("Дракончик", 20);
  await click("Покупки");
  await click(
    "Вернуть",
    page.locator(".panel").filter({ hasText: "Дракончик" }),
  );
  await click("Подтвердить");
  await page.getByText("Отменено", { exact: true }).waitFor();
  console.log("Купон, покупка и возврат прошли");
  await click("Мой мир");
  await click("ЛогоКопилка");
  await click("Пополнить");
  await dlg.locator("input").fill("7");
  await click("Перевести");
  await title("7 LC");
  await click("Мой мир");
  await click("ЛогоДом");
  await click("Дом у моря");
  await page.locator('[name="house_name"]').fill("Домик друзей");
  await page.waitForTimeout(500);
  await page.screenshot({ path: "/private/tmp/lm-plan.png" });
  await click("Создать дом");
  await title("Домик друзей");
  await page.locator(".stock-item").filter({ hasText: "Котёнок" }).click();
  await page.locator('[data-zone="1"]').click({ position: { x: 140, y: 130 } });
  await page.locator(".placed").waitFor();
  await page.locator(".stock-item").filter({ hasText: "Растение" }).click();
  await page.locator('[data-zone="4"]').click({ position: { x: 187, y: 150 } });
  await page.locator('.placed[title="Растение"]').waitFor();
  await page
    .locator('.placed[title="Котёнок"]')
    .dragTo(page.locator('[data-zone="2"]'), {
      targetPosition: { x: 110, y: 131 },
    });
  await btn("Котёнок · Игровая").waitFor();
  await click("Стиль дома");
  await click("Лесное шале");
  await click("Сохранить изменения");
  await btn("Котёнок · Игровая").waitFor();
  await page.reload();
  await btn("Котёнок · Игровая").waitFor();
  assert.equal(await page.locator(".placed").count(), 2);
  assert.match(
    await page.locator(".wallpaper").getAttribute("src"),
    /house2.webp/,
  );
  await page.waitForTimeout(500);
  await page.screenshot({ path: "/private/tmp/lm-doll.png" });
  await click("Мой мир");
  await page.locator(".home-house").waitFor();
  assert.match(await page.locator(".home-house").innerText(), /Котёнок/);
  await page.locator(".home-house").click();
  await click("Игровая");
  assert.equal(await page.locator(".placed").count(), 1);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: "/private/tmp/lm-zoom.png" });
  await click("Весь дом");
  await page.locator('.placed[title="Котёнок"]').click();
  await page.locator('[data-zone="3"]').click();
  await btn("Котёнок · Кухня").waitFor();
  await page.setViewportSize({ width: 1280, height: 890 });
  await click("Моя комната");
  await page.locator(".stock-item").filter({ hasText: "Котёнок" }).click();
  await page.locator('[data-zone="0"]').click();
  await btn("Котёнок · Моя комната").waitFor();
  await click("Котёнок · Моя комната");
  await click("Убрать в инвентарь");
  await page.locator(".placed").waitFor({ state: "detached" });
  console.log(
    "Создание дома, два этажа, перетаскивание, стиль и инвентарь прошли",
  );
  await click("Мой мир");
  await click("ЛогоПитомцы");
  await click("Поиграть");
  for (let i = 0; i < 5; i++) await click("Поймать звёздочку");
  await click("Имя и гардероб");
  await dlg.locator("input").fill("Кекс");
  await click("Сохранить");
  await title("Кекс");
  const [photo] = await Promise.all([
    page.waitForEvent("download"),
    click("Сделать фото"),
  ]);
  assert.equal(await photo.failure(), null);
  await click("ЛогоБанк");
  const [csv] = await Promise.all([
    page.waitForEvent("download"),
    click("CSV"),
  ]);
  assert.equal(await csv.failure(), null);
  console.log("Питомец, фото и CSV прошли");
  await page.locator('[title="Показать ученику"]').click();
  await page.reload();
  await page.locator('[title="Завершить показ"]').waitFor();
  await page.goto(page.url().split("#")[0] + "#unknown");
  await title(/Привет/);
  await page.goto(page.url().split("#")[0] + "#admin");
  await title(/Привет/);
  assert.equal(await page.getByText("Ученики", { exact: true }).count(), 0);
  await page.locator('[title="Завершить показ"]').click();
  await click("Вернуться в режим логопеда");
  await title("Кабинет логопеда");
  await click("Добавить ученика");
  await dlg.locator('[name="name"]').fill("Пример");
  await dlg.locator('[name="age"]').fill("12");
  await click("Сохранить");
  await page.getByText("Пример", { exact: true }).waitFor();
  console.log("Перевод, ЛогоДом, перезагрузка, показ, создание профиля прошли");
  await page.getByText("Пример", { exact: true }).first().click();
  await page.locator(".studio").waitFor();
  await page.waitForTimeout(500);
  await page.screenshot({ path: "/private/tmp/lm-studio.png" });
  await click("Магазин");
  assert.equal(
    await page.locator(".product h3").first().innerText(),
    "Я выбираю",
  );
  assert.equal(await page.locator(".shelfTitle").count(), 4);
  assert.equal(
    await page
      .locator(".product")
      .evaluateAll((rows) => rows[0].offsetTop === rows[3].offsetTop),
    true,
  );
  await page.waitForTimeout(500);
  await page.screenshot({ path: "/private/tmp/lm-choices.png" });
  await click("Ученики");
  await click("Управление магазином");
  await click("Добавить товар");
  await dlg.locator('[name="name"]').fill("Сюрприз");
  await click("Сохранить");
  await page.getByText("Сюрприз", { exact: false }).first().waitFor();
  await click("Кабинет логопеда");
  await page.getByText("Миша", { exact: true }).first().click();
  await click("Магазин");
  for (const name of ["Стол", "Диван"]) {
    await page
      .locator(".product")
      .filter({ has: page.getByRole("heading", { name, exact: true }) })
      .locator('[title="В корзину"]')
      .click();
    await page
      .locator("footer")
      .getByText("Сохранено", { exact: false })
      .first()
      .waitFor();
  }
  await click("Корзина · 2");
  assert.match(await dlg.innerText(), /Итого · 13 LC/);
  assert.match(await dlg.innerText(), /Доступно · 28 LC/);
  await click("Перейти к покупке");
  await click("Подтвердить · 13 LC");
  await title("Электронная квитанция");
  assert.equal(await dlg.locator(".receipt").count(), 2);
  await close();
  await click(
    "Купить",
    page.locator(".product").filter({ hasText: "Секретная коробочка" }),
  );
  await click("Подтвердить · 10 LC");
  await title("Твой подарок");
  await close();
  await click("Мой мир");
  await page.waitForTimeout(700);
  assert.match(await page.locator(".stats").innerText(), /5 LC/);
  console.log("Управление товарами, корзина и коробочка прошли");
  for (const route of [
    "manage",
    "admin",
    "market",
    "save",
    "bank",
    "album",
    "house",
    "pets",
    "awards",
    "orders",
  ]) {
    await page.goto(page.url().split("#")[0] + "#" + route);
    await page.waitForTimeout(370);
    for (const width of [390, 768, 1280]) {
      await page.setViewportSize({ width, height: 890 });
      await page.waitForTimeout(90);
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width,
        route + " — переполнение",
      );
      if (["bank", "market", "admin", "pets"].includes(route) && width === 1280)
        await page.screenshot({ path: "/private/tmp/lm-" + route + ".png" });
    }
  }
  await click("Мой мир");
  await click("Начислить");
  await dlg.locator('input[type="number"]').fill("20");
  await click("Начислить", dlg);
  await dlg.waitFor({ state: "hidden" });
  await buy("Лошадь", 25);
  await click("Мой мир");
  await click("ЛогоПитомцы");
  await click("Лошадь");
  await title("Лошадь");
  await page
    .locator('.scene .friend > img[src$="pets16.webp"]')
    .evaluate((img) => img.decode());
  await click("Имя и гардероб");
  await dlg.locator("input").fill("Искорка");
  await click("Сохранить");
  await title("Искорка");
  await click("В ЛогоДом");
  await click("Игровая");
  await page.locator(".stock-item").filter({ hasText: "Искорка" }).click();
  await page.locator('[data-zone="2"]').click();
  await btn("Искорка · Игровая").waitFor();
  await page.reload();
  await btn("Искорка · Игровая").waitFor();
  await click("Игровая");
  await page
    .locator('.placed img[src$="pets16.webp"]')
    .evaluate((img) => img.decode());
  if (process.env.HORSE_PREVIEW)
    await page.screenshot({
      path: process.env.HORSE_PREVIEW,
      animations: "disabled",
    });
  console.log("Лошадь куплена, переименована и поселена в доме");
  assert.deepEqual(errors, []);
  console.log("Все экраны без переполнения и ошибок консоли");
} catch (err) {
  console.error(
    errors,
    await page
      .locator("body")
      .innerText()
      .then((s) => s.slice(0, 600)),
  );
  throw err;
} finally {
  await browser.close();
}

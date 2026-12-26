import { webkit, chromium } from "playwright";
import assert from "node:assert/strict";
const engine = process.env.WEBKIT ? webkit : chromium;
const browser = await engine.launchPersistentContext("", {
  executablePath:
    engine === webkit ? process.env.WEBKIT_PATH : process.env.CHROMIUM_PATH,
  viewport: { width: 1204, height: 900 },
  deviceScaleFactor: 2,
});
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  const scene = async (name) => {
    const image = page.locator('.wallpaper[src*="/' + name + '.webp"]');
    const dims = await image.evaluate(async (el) => {
      await el.decode();
      return [
        el.naturalWidth,
        el.naturalHeight,
        el.clientWidth,
        el.clientHeight,
      ];
    });
    assert.ok(
      dims[0] >= 1536 && Math.abs(dims[0] / dims[1] - dims[2] / dims[3]) < 0.02,
      name + " " + dims,
    );
  };
  await page.goto(process.env.APP_URL || "http://127.0.0.1:5173/");
  await page.getByText("Попробовать с Мишей").click();
  await click("ЛогоДом");
  await click("Создать дом");
  await click("Моя комната");
  for (const i of [0, 2, 3, 5, 6, 7, 8, 1]) {
    await page.getByLabel("Интерьер").selectOption(String(i));
    await scene("rooms" + i);
  }
  await click("Предметы");
  await page.evaluate(() => document.fonts.ready);
  await page.locator(".toast").waitFor({ state: "hidden" });
  if (process.env.ROOM_PREVIEW)
    await page.screenshot({
      animations: "disabled",
      path: process.env.ROOM_PREVIEW,
      fullPage: true,
    });
  for (const width of [1204, 980, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(
      await page
        .locator(".stock-tabs")
        .evaluate(
          (el) =>
            el.scrollWidth <= el.clientWidth &&
            [...el.children].every(
              (c) => c.scrollWidth <= c.clientWidth && c.clientHeight < 45,
            ),
        ),
      "вкладки " + width,
    );
  }
  await page.setViewportSize({ width: 1204, height: 900 });
  await click("Весь дом");
  for (const [k, theme] of [
    "Солнечный коттедж",
    "Дом у моря",
    "Лесное шале",
  ].entries()) {
    if (k) {
      await click("Стиль дома");
      await click(theme);
      await click("Сохранить изменения");
    }
    await scene("house" + k);
    for (const [j, room] of [
      "Спальня",
      "Игровая",
      "Кухня",
      "Гостиная",
    ].entries()) {
      await click(room);
      await scene("zoom" + k + (j + 1));
    }
    await click("Весь дом");
  }
  await click("Гостиная");
  await page.locator(".stock-item").filter({ hasText: "Растение" }).click();
  const surface = page.locator('[data-zone="4"]');
  const plant = page.locator('.placed[title="Растение"]');
  const slider = page.getByRole("slider", { name: "Размер предмета" });
  const saved = async (n) => {
    await page.waitForFunction((value) => {
      const input = document.querySelector("#item-size");
      return (
        input &&
        input.getAttribute("aria-busy") === "false" &&
        input.valueAsNumber === value
      );
    }, n);
  };
  const inBounds = async () => {
    assert.ok(
      await plant.evaluate((el) => {
        const a = el.getBoundingClientRect(),
          b = el.parentElement.getBoundingClientRect();
        return (
          a.left >= b.left - 1 &&
          a.right <= b.right + 1 &&
          a.top >= b.top - 1 &&
          a.bottom <= b.bottom + 1
        );
      }),
    );
  };
  const rect = await surface.boundingBox();
  await surface.click({ position: { x: 18, y: rect.height - 18 } });
  await plant.click();
  await saved(100);
  const width = (await plant.boundingBox()).width;
  await click("Увеличить");
  await saved(110);
  assert.ok(Math.abs((await plant.boundingBox()).width - width * 1.1) < 1);
  await inBounds();
  await click("Уменьшить");
  await saved(100);
  await slider.press("ArrowRight");
  await saved(105);
  const track = await slider.boundingBox();
  const y = track.y + track.height / 2;
  await page.mouse.move(track.x + track.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(track.x + track.width - 1, y, { steps: 10 });
  assert.ok(Math.abs((await plant.boundingBox()).width - width * 1.6) < 1);
  await page.mouse.up();
  await saved(160);
  await inBounds();
  assert.ok(await page.getByRole("button", { name: "Увеличить" }).isDisabled());
  await click("Стиль дома");
  await click("Дом у моря");
  await click("Сохранить изменения");
  await scene("house1");
  await page.reload();
  await plant.click();
  await saved(160);
  await click("Кухня");
  await page.locator('[data-zone="3"]').click();
  await plant.click();
  await saved(160);
  await click("Убрать в инвентарь");
  await plant.waitFor({ state: "detached" });
  await click("Моя комната");
  await page.locator(".stock-item").filter({ hasText: "Растение" }).click();
  await saved(160);
  await page.locator('[data-zone="0"]').click();
  await plant.click();
  await saved(160);
  await click("Вернуть исходный размер");
  await saved(100);
  await slider.press("Home");
  await saved(50);
  await inBounds();
  await click("Вернуть исходный размер");
  await saved(100);
  await click("Увеличить");
  await saved(110);
  await page.locator(".toast").waitFor({ state: "hidden" });
  if (process.env.SIZE_PREVIEW)
    await page.screenshot({
      path: process.env.SIZE_PREVIEW,
      animations: "disabled",
      fullPage: true,
      scale: "css",
    });
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await inBounds();
    assert.ok(
      await page
        .locator(".picked-item")
        .evaluate(
          (el) =>
            el.clientWidth >= el.scrollWidth &&
            document.documentElement.scrollWidth <= window.innerWidth,
        ),
    );
    assert.ok((await slider.boundingBox()).width > 80);
  }
  await click("Уменьшить");
  await saved(100);
  await click("Готово");
  await slider.waitFor({ state: "hidden" });
  console.log(
    "Проверены размер, границы комнаты, сохранение, перенос, возврат из инвентаря и сброс.",
  );
  assert.deepEqual(errors, []);
  console.log(
    engine.name(),
    "8 интерьеров, 12 крупных планов, 3 вида дома, 5 размеров инвентаря прошли",
  );
} finally {
  await browser.close();
}

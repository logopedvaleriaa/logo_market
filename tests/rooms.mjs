import { webkit, chromium } from "playwright";
import assert from "node:assert/strict";
const engine = process.env.WEBKIT ? webkit : chromium;
const browser = await engine.launch(
  engine === chromium
    ? { executablePath: process.env.CHROMIUM_PATH }
    : { executablePath: process.env.WEBKIT_PATH },
);
try {
  const page = await browser.newPage({
    viewport: { width: 1204, height: 900 },
    deviceScaleFactor: 2,
  });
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
  assert.deepEqual(errors, []);
  console.log(
    engine.name(),
    "8 интерьеров, 12 крупных планов, 3 вида дома, 5 размеров инвентаря прошли",
  );
} finally {
  await browser.close();
}

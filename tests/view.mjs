import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
const page = await browser.newPage();
page.on("pageerror", (err) => console.log(err));
page.on("console", (m) => {
  if (m.type() === "error") console.log(m.text());
});
await page.goto("http://127.0.0.1:5173/");
await page.getByText("Попробовать с Мишей").click();
await page.waitForTimeout(3400);
console.log((await page.locator("body").innerText()).slice(0, 600));
for (const width of [1440, 1024, 390]) {
  await page.setViewportSize({ width, height: width === 390 ? 844 : 980 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: "/private/tmp/lm-" + width + ".png" });
}
await browser.close();

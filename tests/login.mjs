import { chromium } from "playwright";
import assert from "node:assert/strict";
import { build, preview } from "vite";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
const outDir = await mkdtemp(join(tmpdir(), "lm-login-"));
process.env.VITE_SUPABASE_URL = "https://invalid-example.supabase.co";
process.env.VITE_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_sample";
const config = { logLevel: "error", build: { outDir }, base: "/logo_market/" };
await build(config);
const server = await preview({
  ...config,
  preview: { host: "127.0.0.1", port: 4198, strictPort: true },
});
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  const requests = [];
  await page.route("https://invalid-example.supabase.co/**", (route) => {
    requests.push(new URL(route.request().url()).pathname);
    return route.abort();
  });
  await page.goto("http://127.0.0.1:4198/logo_market/#admin");
  await page.getByText("Вход для логопеда").waitFor();
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(tmpdir(), "lm-login.png") });
  assert.equal(await page.getByText("Кабинет логопеда").count(), 0);
  await page.getByText("Забыли пароль?").click();
  await page.getByText("Восстановление пароля").waitFor();
  assert.deepEqual(requests, []);
  console.log("До авторизации при переходе из подпапки нет запросов к базе");
} finally {
  await browser.close();
  await server.close();
}

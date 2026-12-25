import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "VITE_");
  const url = env.VITE_SUPABASE_URL,
    key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (
    (url || key) &&
    (!/^https:\/\/[a-z\d-]+\.supabase\.co\/?$/i.test(url || "") ||
      !key?.startsWith("sb_publishable_"))
  )
    throw Error(
      "Для рабочего сайта задайте URL проекта Supabase и публичный ключ sb_publishable_…",
    );
  return {
    base: "./",
    plugins: [react()],
    optimizeDeps: { exclude: ["@electric-sql/pglite"] },
  };
});

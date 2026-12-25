import { createClient } from "@supabase/supabase-js";
import { seed, type State, type Command } from "./model";
const url = import.meta.env.VITE_SUPABASE_URL;
const token = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const client =
  url && token
    ? createClient(url, token, { auth: { storage: sessionStorage } })
    : null;
export const offline = client
  ? sessionStorage.getItem("tryDemo") === "1"
  : import.meta.env.DEV ||
    ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
export async function call(command: Command = { op: "read" }): Promise<State> {
  if (offline) return (await import("./demo")).demo(command);
  if (!client) throw new Error("Для запуска укажите настройки Supabase");
  const { data, error } = await client.rpc("market", { cmd: command });
  if (error) throw new Error(error.message);
  if (command.op === "read" && data.revision === 0)
    return call({
      op: "seed",
      revision: 0,
      request: crypto.randomUUID(),
      data: seed(),
    });
  return data;
}
export function message(e: unknown) {
  const text = e instanceof Error ? e.message : "";
  return /[а-яё]/i.test(text)
    ? text
    : "Не удалось выполнить действие. Проверьте подключение и введённые данные.";
}

import { type State, type Command } from "./model";
import { commit, example, fresh, type Journal } from "./operations";
import { check, readProgress } from "./check";
import { derive, seal, unseal, type Secret } from "./vault";

export const local = ["localhost", "127.0.0.1", "[::1]"].includes(
  location.hostname,
);
export const offline = local && sessionStorage.getItem("lm-example") === "1";
const name = "logomarket-v1.json";
let secret: Secret | undefined;
const locked = <T>(fn: () => Promise<T>): Promise<T> =>
  navigator.locks.request(name, fn);
async function readFile() {
  const dir = await navigator.storage.getDirectory();
  try {
    const file = await (await dir.getFileHandle(name)).getFile();
    return file.size ? await file.text() : null;
  } catch (e) {
    if (e instanceof DOMException && e.name === "NotFoundError") return null;
    throw e;
  }
}
async function writeFile(data: string) {
  const dir = await navigator.storage.getDirectory();
  const handle = await dir.getFileHandle(name, { create: true });
  const stream = await handle.createWritable();
  try {
    await stream.write(data);
    await stream.close();
  } catch (e) {
    await stream.abort().catch(() => {});
    throw e;
  }
}
export async function inspect() {
  check(
    typeof navigator.storage?.getDirectory === "function" &&
      navigator.locks &&
      crypto.subtle &&
      typeof FileSystemFileHandle !== "undefined" &&
      "createWritable" in FileSystemFileHandle.prototype,
    "Для сохранения нужен современный браузер. Откройте сайт в обычном окне последней версии Safari или Chrome.",
  );
  try {
    if (await locked(readFile)) return { exists: true };
  } catch {
    throw Error(
      "Браузер заблокировал сохранение. Откройте обычное окно Safari или Chrome и разрешите хранение данных сайта.",
    );
  }
  if (!local) return { exists: false };
  // Only the old localhost site ever stored a plain IndexedDB snapshot.
  const old = await (await import("idb-keyval")).get<State>("lm-fiction-v1");
  return { exists: false, old: old ? readProgress(old) : undefined };
}
export function legacyBackup(text: string) {
  const obj = JSON.parse(text);
  check(
    ["demo", "live"].includes(obj.mode),
    "Выберите старую копию ЛогоМаркета",
  );
  return readProgress(obj.data);
}
export function initialize(
  password: string,
  source?: State,
  encrypted?: string,
) {
  return locked(async () => {
    const current = await readFile();
    check(!current, "Кабинет уже создан в другой вкладке. Обновите страницу.");
    let data: string, credentials: Secret;
    if (encrypted) {
      data = encrypted;
      credentials = (await unseal(data, password)).secret;
    } else {
      check(local, "Начните перенос из кабинета на компьютере");
      credentials = await derive(password);
      data = await seal(source ? readProgress(source) : fresh(), credentials);
    }
    await writeFile(data);
    secret = credentials;
    void navigator.storage.persist?.().catch(() => false);
  });
}
export async function unlock(password: string) {
  await locked(async () => {
    const current = await readFile();
    check(current, "Кабинет не найден. Обновите страницу.");
    secret = (await unseal(current, password)).secret;
  });
}
const channel =
  !offline && typeof BroadcastChannel !== "undefined"
    ? new BroadcastChannel("lm-lock-v1")
    : null;
if (channel)
  channel.onmessage = () => {
    if (secret) closeWorkspace();
  };
export function lock() {
  channel?.postMessage("lock");
  closeWorkspace();
}
function closeWorkspace() {
  secret = undefined;
  sessionStorage.removeItem("lm-example");
  sessionStorage.removeItem("lm-preview");
  for (const prefix of ["demo:", "live:"]) {
    sessionStorage.removeItem(prefix + "profile");
    sessionStorage.removeItem(prefix + "present");
  }
  location.replace(location.pathname + location.search + "#admin");
  location.reload();
}
export async function backup() {
  return locked(async () => {
    const current = await readFile();
    check(secret && current, "Войдите в кабинет");
    await unseal(current, secret);
    return current;
  });
}
export async function call(command: Command = { op: "read" }): Promise<State> {
  if (offline) {
    const saved = sessionStorage.getItem("lm-preview");
    const result = commit(saved ? JSON.parse(saved) : example(), command);
    sessionStorage.setItem("lm-preview", JSON.stringify(result));
    return result;
  }
  return locked(async () => {
    const current = await readFile();
    check(secret && current, "Кабинет закрыт. Войдите заново.");
    const { state } = await unseal(current, secret);
    const result = commit(state as Journal, command);
    if (result !== state) await writeFile(await seal(result, secret));
    return result;
  });
}
export function message(e: unknown) {
  const text = e instanceof Error ? e.message : "";
  return /[а-яё]/i.test(text)
    ? text
    : "Проверьте данные и свободное место в браузере. Для работы используйте обычное окно.";
}

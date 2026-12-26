import { check, readProgress } from "./check.ts";
import { type State } from "./model.ts";
export const minPasswordLength = 8;
export type Secret = { salt: Uint8Array<ArrayBuffer>; key: CryptoKey };
const random = (size: number) => crypto.getRandomValues(new Uint8Array(size));
const text = new TextEncoder();
const format = "LogoMarket/1";
function encode(bytes: Uint8Array) {
  let result = "";
  for (let i = 0; i < bytes.length; i += 16384)
    result += String.fromCharCode(...bytes.subarray(i, i + 16384));
  return btoa(result);
}
const decode = (str: string) =>
  Uint8Array.from(atob(str), (ch) => ch.charCodeAt(0));
export async function derive(
  password: string,
  salt = random(16),
): Promise<Secret> {
  check(
    password.length >= minPasswordLength,
    `Используйте не меньше ${minPasswordLength} символов`,
  );
  const raw = await crypto.subtle.importKey(
    "raw",
    text.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", iterations: 600000, salt },
    raw,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
  return { salt, key };
}
export async function seal(db: State, secret: Secret) {
  const iv = random(12);
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: text.encode(format) },
    secret.key,
    text.encode(JSON.stringify(db)),
  );
  return JSON.stringify({
    format,
    salt: encode(secret.salt),
    iv: encode(iv),
    data: encode(new Uint8Array(data)),
  });
}
export async function unseal(file: string, credential: Secret | string) {
  try {
    const obj = JSON.parse(file);
    if (obj.format !== format) throw Error();
    const salt = decode(obj.salt),
      iv = decode(obj.iv);
    if (salt.length !== 16 || iv.length !== 12) throw Error();
    const secret =
      typeof credential === "string"
        ? await derive(credential, salt)
        : credential;
    if (encode(secret.salt) !== obj.salt) throw Error();
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv, additionalData: text.encode(format) },
      secret.key,
      decode(obj.data),
    );
    return {
      secret,
      state: readProgress(JSON.parse(new TextDecoder().decode(plain))),
    };
  } catch {
    throw Error("Проверьте пароль и файл ЛогоМаркета. Данные не изменены.");
  }
}

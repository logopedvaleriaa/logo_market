import { backup, local, offline } from "./connection";

export const site = "https://logopedvaleriaa.github.io/logo_market/";
const destination = new URL(site).origin;
const protocol = "logomarket-move-v1";

// Only the window opened by this click can request the encrypted snapshot.
// No profile data, password or key travels in the URL or through GitHub.
export function openSite(): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!local || offline)
      return reject(Error("Откройте кабинет на компьютере"));
    const token = crypto.randomUUID();
    const hash = new URLSearchParams({ from: location.origin, token });
    const popup = window.open(site + "#move?" + hash, "_blank");
    if (!popup)
      return reject(
        Error(
          "Разрешите открывать вкладки для ЛогоМаркета и повторите перенос.",
        ),
      );
    let port: MessagePort | undefined;
    function finish(info: string, failed = false) {
      window.removeEventListener("message", receive);
      clearInterval(timer);
      clearTimeout(timeout);
      port?.close();
      if (failed) reject(Error(info));
      else resolve(info);
    }
    const timer = setInterval(() => {
      if (popup.closed) finish("Вкладка закрыта. Исходный кабинет сохранён.");
    }, 1000);
    let timeout = setTimeout(() => {
      if (!port)
        finish(
          "Сайт не ответил. Проверьте соединение и повторите перенос.",
          true,
        );
    }, 30000);
    async function receive(event: MessageEvent) {
      if (
        event.origin !== destination ||
        event.source !== popup ||
        event.data?.type !== protocol ||
        event.data?.token !== token ||
        !event.ports[0]
      )
        return;
      window.removeEventListener("message", receive);
      clearTimeout(timeout);
      timeout = setTimeout(
        () => finish("Проверьте вход на сайте. Исходный кабинет сохранён."),
        180000,
      );
      port = event.ports[0];
      port.onmessage = ({ data }) => {
        if (data === "saved")
          finish(
            "Готово! Продолжайте занятия на сайте. Здесь осталась исходная версия.",
          );
        if (data === "exists")
          finish(
            "На сайте уже есть кабинет. Его данные сохранены без изменений.",
          );
      };
      if (event.data.ready !== true) return;
      try {
        const encrypted = await backup();
        port.postMessage(encrypted);
      } catch {
        port.postMessage(null);
        finish("Перенос прервался. Откройте кабинет заново и повторите.", true);
      }
    }
    window.addEventListener("message", receive);
  });
}

// The receiving tab sends a dedicated reply port only to the loopback opener.
// Authentication and a second check for an existing cabinet happen before saving.
export function receiveFromComputer(
  exists: boolean,
  onData: (ciphertext: string, port: MessagePort) => void,
  onError: () => void,
) {
  if (local || !location.hash.startsWith("#move?")) return false;
  const query = new URLSearchParams(location.hash.slice(6));
  const from = query.get("from") || "",
    token = query.get("token");
  history.replaceState(null, "", location.pathname + "#admin");
  if (
    !window.opener ||
    !/^http:\/\/(127\.0\.0\.1|localhost|\[::1\]):\d{1,5}$/.test(from) ||
    !token
  )
    return false;
  const { port1, port2 } = new MessageChannel();
  window.opener.postMessage({ type: protocol, token, ready: !exists }, from, [
    port2,
  ]);
  window.opener = null;
  if (exists) {
    port1.postMessage("exists");
    port1.close();
    return true;
  }
  const timer = setTimeout(() => {
    port1.close();
    onError();
  }, 30000);
  port1.onmessage = ({ data }) => {
    clearTimeout(timer);
    port1.onmessage = null;
    if (typeof data === "string" && data.length) onData(data, port1);
    else {
      port1.close();
      onError();
    }
  };
  return true;
}

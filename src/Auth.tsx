import { useEffect, useState, type ReactNode } from "react";
import {
  initialize,
  inspect,
  local,
  offline,
  unlock,
  message,
} from "./connection";
import { receiveFromComputer } from "./move";
import { minPasswordLength } from "./vault";
import { Art, Brand } from "./common";
import { transferData } from "./transfer";
import { type State } from "./model";
export function Auth({ children }: { children: ReactNode }) {
  const [step, stage] = useState<
    "loading" | "unlock" | "start" | "receiving" | "create" | "ok"
  >(offline ? "ok" : "loading");
  const [error, warn] = useState("");
  const [busy, wait] = useState(false);
  const [incoming, receive] = useState<{ data: string; port: MessagePort }>();
  const [existing, showExisting] = useState(false);
  const [source, show] = useState<State>();
  const [ids, set] = useState(new Set<string>());
  function load(data: State) {
    show(data);
    set(
      new Set(
        data.students
          .filter(
            (s) =>
              s.note !== "Вымышленный профиль для знакомства с ЛогоМаркетом.",
          )
          .map((s) => s.id),
      ),
    );
  }
  useEffect(() => {
    if (offline) return;
    inspect()
      .then(({ exists, old }) => {
        if (old) load(old);
        const moving = receiveFromComputer(
          exists,
          (data, port) => {
            receive({ data, port });
            stage("unlock");
          },
          () => {
            warn(
              "Не удалось связаться с компьютером. Повторите перенос из локального кабинета.",
            );
            stage("start");
          },
        );
        showExisting(moving && exists);
        stage(
          exists ? "unlock" : local ? "create" : moving ? "receiving" : "start",
        );
      })
      .catch((e) => warn(message(e)));
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) location.reload();
    };
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);
  if (step === "ok") return children;
  const create = step === "create";
  return (
    <main className="auth">
      <section className="panel">
        <Brand />
        <h2>
          {
            {
              create: "Защитить кабинет",
              unlock: "Вход для логопеда",
              start: "Первый вход",
              receiving: "Переносим кабинет…",
              loading: error ? "Сохранение недоступно" : "Проверяем хранилище…",
            }[step]
          }
        </h2>
        {step === "start" ? (
          <div className="stack">
            <p>
              Откройте ЛогоМаркет на компьютере, где вы проводили занятия. В
              кабинете логопеда нажмите «Перенести на сайт».
            </p>
            <button
              className="primary"
              onClick={() => location.assign("http://127.0.0.1:5173/#admin")}
            >
              Открыть на компьютере
            </button>
            <small>
              Для первого входа запустите локальную версию в этом браузере. В
              следующий раз понадобится только пароль.
            </small>
            {error && <p role="alert">{error}</p>}
          </div>
        ) : step === "receiving" ? (
          <p>Оставьте обе вкладки открытыми.</p>
        ) : step === "loading" ? (
          error && (
            <>
              <p role="alert">{error}</p>
              <button onClick={() => location.reload()}>Повторить</button>
            </>
          )
        ) : (
          <form
            key={step}
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              const f = new FormData(e.currentTarget),
                password = String(f.get("password"));
              wait(true);
              warn("");
              try {
                if (create) {
                  if (password !== f.get("repeat"))
                    throw Error("Пароли не совпадают");
                  await initialize(
                    password,
                    source ? transferData(source, ids) : undefined,
                  );
                } else if (incoming) {
                  await initialize(password, undefined, incoming.data);
                  incoming.port.postMessage("saved");
                  incoming.port.close();
                  receive(undefined);
                } else await unlock(password);
                show(undefined);
                stage("ok");
              } catch (e) {
                warn(message(e));
              } finally {
                wait(false);
              }
            }}
          >
            {create && (
              <>
                <p>
                  Придумайте пароль для сохранения прогресса. Сохраните его в
                  надёжном месте. Восстановить пароль по почте нельзя.
                </p>
                {source && (
                  <fieldset>
                    <legend>Перенести профили · {ids.size}</legend>
                    {source.students.map((s) => (
                      <label key={s.id} className="row">
                        <input
                          type="checkbox"
                          checked={ids.has(s.id)}
                          onChange={(e) => {
                            const selection = new Set(ids);
                            if (e.target.checked) selection.add(s.id);
                            else selection.delete(s.id);
                            set(selection);
                          }}
                        />
                        {s.name}
                        {s.archived ? " · архив" : ""} ·{" "}
                        {
                          source.wallets.find((w) => w.student === s.id)
                            ?.balance
                        }{" "}
                        LC
                      </label>
                    ))}
                    <small>Исходная копия останется в браузере.</small>
                  </fieldset>
                )}
              </>
            )}
            {incoming && (
              <p>
                Для завершения переноса введите пароль, который вы задали на
                компьютере.
              </p>
            )}
            {existing && (
              <p>
                На сайте уже есть кабинет. Данные не заменены. Введите пароль от
                кабинета на сайте.
              </p>
            )}
            <label>
              {create ? "Придумайте пароль" : "Пароль кабинета"}
              <input
                name="password"
                type="password"
                autoComplete={create ? "new-password" : "current-password"}
                minLength={minPasswordLength}
                required
                placeholder={
                  create ? `Не меньше ${minPasswordLength} символов` : undefined
                }
              />
            </label>
            {create && (
              <label>
                Повторите пароль
                <input
                  name="repeat"
                  type="password"
                  autoComplete="new-password"
                  minLength={minPasswordLength}
                  required
                />
              </label>
            )}
            {error && <p role="alert">{error}</p>}
            <button className="primary" disabled={busy}>
              {busy ? "Открываем…" : create ? "Сохранить кабинет" : "Войти"}
            </button>
            <small>Прогресс сохраняется в этом браузере.</small>
          </form>
        )}
        {local && step !== "loading" && (
          <button
            className="link"
            disabled={busy}
            onClick={() => {
              sessionStorage.setItem("lm-example", "1");
              location.hash = "home";
              location.reload();
            }}
          >
            Попробовать с Мишей
          </button>
        )}
      </section>
      <div>
        <Art id="tiles9" size={65} />
        <h1>
          Собирай наклейки.
          <br />
          Копи логокоины.
          <br />
          Исполняй желания!
        </h1>
      </div>
    </main>
  );
}

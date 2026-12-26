import { useEffect, useState, type ReactNode } from "react";
import { client, offline, message } from "./connection";
import { Art, Brand } from "./common";
const recovery = location.hash.includes("type=recovery");
export function Auth({ children }: { children: ReactNode }) {
  const [step, stage] = useState(
    client ? "loading" : offline ? "ok" : "config",
  );
  const [error, warn] = useState("");
  const [factor, setFactor] = useState("");
  const [qr, setQR] = useState("");
  const [busy, wait] = useState(false);
  const [reset, setReset] = useState(recovery);
  async function check(force = false) {
    if (!client) return;
    const {
      data: { session },
    } = await client.auth.getSession();
    if (!session) {
      stage("login");
      return;
    }
    const { data, error } =
      await client.auth.mfa.getAuthenticatorAssuranceLevel();
    if (error) throw error;
    if (data.currentLevel === "aal2" && data.nextLevel === "aal2") {
      stage(force || reset ? "password" : "ok");
      return;
    }
    const factors = await client.auth.mfa.listFactors();
    if (factors.error) throw factors.error;
    if (factors.data.totp.length) {
      setFactor(factors.data.totp[0].id);
      setQR("");
      stage("code");
    } else stage("setup");
  }
  useEffect(() => {
    if (!client) return;
    const { data } = client.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        sessionStorage.removeItem("live:profile");
        sessionStorage.removeItem("live:present");
        history.replaceState(null, "", location.pathname);
        stage("login");
        setQR("");
        setReset(false);
      }
      if (event === "PASSWORD_RECOVERY") {
        setReset(true);
        setTimeout(() => check(true).catch(() => stage("login")), 0);
      }
    });
    check().catch(() => {
      stage("login");
      warn("Не удалось проверить сессию");
    });
    return () => data.subscription.unsubscribe();
  }, []);
  if (step === "ok") return children;
  const names: Record<string, string> = {
    login: "Вход для логопеда",
    loading: "Проверяем вход…",
    forgot: "Восстановление пароля",
    password: "Новый пароль",
    setup: "Настройка второго фактора",
    code: "Подтверждение входа",
    config: "Готовим кабинет к открытию",
    sent: "Проверьте почту",
  };
  return (
    <main className="auth">
      <section className="panel">
        <Brand />
        <h2>{names[step]}</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!client || busy) return;
            const form = new FormData(e.currentTarget),
              email = String(form.get("email")).trim(),
              password = String(form.get("password"));
            warn("");
            wait(true);
            try {
              if (step === "login") {
                const { error } = await client.auth.signInWithPassword({
                  email,
                  password,
                });
                if (error) throw Error("Проверьте почту и пароль");
                history.replaceState(null, "", location.pathname);
                await check();
              } else if (step === "setup") {
                const { data, error } = await client.auth.mfa.enroll({
                  factorType: "totp",
                  friendlyName: "ЛогоМаркет " + Date.now(),
                  issuer: "ЛогоМаркет",
                });
                if (error) throw error;
                setFactor(data.id);
                setQR(data.totp.qr_code);
                stage("code");
              } else if (step === "code") {
                const { error } = await client.auth.mfa.challengeAndVerify({
                  factorId: factor,
                  code: String(form.get("code")),
                });
                if (error) throw Error("Проверьте код из приложения");
                await check();
              } else if (step === "forgot") {
                const { error } = await client.auth.resetPasswordForEmail(
                  email,
                  { redirectTo: location.origin + location.pathname },
                );
                if (error) throw error;
                stage("sent");
              } else if (step === "password") {
                const { error } = await client.auth.updateUser({ password });
                if (error) throw error;
                setReset(false);
                stage("ok");
              }
            } catch (err) {
              warn(message(err));
            } finally {
              wait(false);
            }
          }}
        >
          {step === "config" && (
            <p>
              Вход откроется после подключения базы данных. Пока продолжайте
              занятия в локальной версии ЛогоМаркета.
            </p>
          )}
          {step === "sent" && (
            <p>Откройте ссылку из письма для смены пароля.</p>
          )}
          {["login", "forgot"].includes(step) && (
            <label>
              Электронная почта
              <input type="email" name="email" required autoComplete="email" />
            </label>
          )}
          {["login", "password"].includes(step) && (
            <label>
              Пароль
              <input
                type="password"
                name="password"
                required
                minLength={step === "login" ? 1 : 10}
                autoComplete={
                  step === "login" ? "current-password" : "new-password"
                }
              />
            </label>
          )}
          {step === "setup" && (
            <p>
              Подключите приложение-аутентификатор. Для каждого входа
              понадобится код из него.
            </p>
          )}
          {step === "code" && (
            <>
              {qr && (
                <>
                  <p>Отсканируйте QR-код в приложении-аутентификаторе</p>
                  <img width={210} src={qr} alt="QR-код" />
                </>
              )}
              <label>
                Код из 6 цифр
                <input
                  name="code"
                  required
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  autoComplete="one-time-code"
                />
              </label>
            </>
          )}
          {error && <p role="alert">{error}</p>}
          {!["loading", "sent", "config"].includes(step) && (
            <button className="primary" disabled={busy}>
              {step === "login"
                ? "Войти"
                : step === "setup"
                  ? "Получить QR-код"
                  : "Продолжить"}
            </button>
          )}
        </form>
        {step === "login" && (
          <button
            onClick={() => {
              warn("");
              stage("forgot");
            }}
          >
            Забыли пароль?
          </button>
        )}
        {["sent", "forgot", "code", "setup", "password"].includes(step) && (
          <button
            onClick={() => {
              void client?.auth.signOut({ scope: "local" });
              warn("");
              stage("login");
            }}
          >
            Назад ко входу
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

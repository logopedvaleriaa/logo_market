import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { motion, MotionConfig } from "framer-motion";
import {
  Settings2,
  Volume2,
  VolumeX,
  MonitorPlay,
  MonitorOff,
  Users,
  ChevronDown,
  House,
  Store,
  Wallet,
  ShoppingBag,
  HardDrive,
  LoaderCircle,
  ChevronLeft,
  Settings,
} from "lucide-react";
import "@fontsource-variable/unbounded/index.css";
import "@fontsource-variable/montserrat/index.css";
import "./style.css";
import { Auth } from "./Auth";
import {
  AppContext,
  Art,
  Avatar,
  Brand,
  Money,
  Modal,
  selectData,
  uid,
  type Popup,
  type Context,
} from "./common";
import { lock as closeCabinet, call, message, offline } from "./connection";
import type { State, Command } from "./model";
import { Home, Album, Pets, Awards, WorldDialog } from "./World";
import { House as Room } from "./House";
import { Admin, Manage, AdminDialog, Settings as Preferences } from "./Admin";
import { Bank, BankDialog } from "./Bank";
import { Shop, ShopDialog, Savings, Orders } from "./Shop";
import { Play } from "./Games";
const screens: Record<string, () => React.JSX.Element> = {
  home: Home,
  market: Shop,
  bank: Bank,
  save: Savings,
  album: Album,
  orders: Orders,
  awards: Awards,
  pets: Pets,
  house: Room,
  admin: Admin,
  manage: Manage,
};
const key = offline ? "demo:" : "live:";
let ctx: AudioContext | undefined;
function effects(t: string) {
  try {
    ctx ??= new AudioContext();
    const ac = ctx;
    const sounds: Record<string, number[]> = {
      pet: [540, 850],
      buy: [620, 910, 1150],
      gift: [450, 650, 930, 1200],
      award: [560, 810, 1080, 1450],
    };
    (sounds[t] || [1100, 1620]).forEach((hz, i) => {
      const osc = ac.createOscillator(),
        gain = ac.createGain(),
        start = ac.currentTime + i * 0.088;
      osc.type = "sine";
      osc.frequency.value = hz;
      if (t === "pet")
        osc.frequency.exponentialRampToValueAtTime(hz * 1.35, start + 0.12);
      gain.gain.setValueAtTime(0.055, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.31);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(start);
      osc.stop(start + 0.32);
    });
  } catch {
    /* Звук может быть недоступен на устройстве */
  }
}
function App() {
  const [db, update] = useState<State>(),
    [error, fail] = useState("");
  useEffect(() => {
    call()
      .then(update)
      .catch((e) => fail(message(e)));
  }, []);
  if (!db)
    return (
      <main className="loading">
        <Art id="tiles0" size={98} />
        <h2>{error || "Открываем ЛогоМаркет…"}</h2>
        {error && (
          <>
            <button onClick={() => location.reload()}>Повторить</button>
            <button onClick={closeCabinet}>Закрыть кабинет</button>
          </>
        )}
      </main>
    );
  return <Workspace db={db} update={update} />;
}
function Workspace({ db, update }: { db: State; update: (s: State) => void }) {
  const [id, select] = useState(
    sessionStorage.getItem(key + "profile") ||
      (offline ? db.students[0]?.id : ""),
  );
  const [present, demo] = useState(!!sessionStorage.getItem(key + "present"));
  const [route, nav] = useState(
    location.hash.slice(1) || (offline ? "home" : "admin"),
  );
  const [pop, modal] = useState<Popup>({ name: "" }),
    [notice, notify] = useState(""),
    [error, fail] = useState("");
  const [busy, wait] = useState(false),
    [effect, play] = useState("");
  const [muted, mute] = useState(sessionStorage.getItem("muted") === "1"),
    [reduced, reduce] = useState(
      sessionStorage.getItem("reduce") === "1" ||
        matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  const lock = useRef(false),
    timer = useRef(0);
  const s = db.students.find((p) => p.id === id)!;
  const page =
    present &&
    (!Object.hasOwn(screens, route) || ["admin", "manage"].includes(route))
      ? "home"
      : Object.hasOwn(screens, route) &&
          (s || ["admin", "manage"].includes(route))
        ? route
        : "admin";
  const admin = page === "admin" || page === "manage";
  const data = selectData(db, s);
  const hide = () => {
    modal({ name: "" });
    fail("");
  };
  const show: Context["show"] = (name, opts) => {
    fail("");
    modal({ name, ...opts });
  };
  const go = (dest: string, student?: string) => {
    hide();
    if (student) {
      select(student);
      sessionStorage.setItem(key + "profile", student);
    }
    location.hash = dest;
    nav(dest);
    window.scrollTo(0, 0);
  };
  const toast = (text: string) => {
    notify(text);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => notify(""), 3400);
  };
  const sound = (type: string) => {
    if (!muted) effects(type);
  };
  function audio() {
    sessionStorage.setItem("muted", !muted ? "1" : "0");
    mute(!muted);
    if (muted) effects("coin");
  }
  function motionMode() {
    sessionStorage.setItem("reduce", !reduced ? "1" : "0");
    reduce(!reduced);
  }
  function toggle() {
    if (!present) {
      notify("");
      sessionStorage.setItem(key + "present", "1");
      sessionStorage.setItem(key + "profile", s.id);
    } else sessionStorage.removeItem(key + "present");
    demo(!present);
    hide();
  }
  useEffect(() => {
    document.body.dataset.reduced = String(reduced);
  }, [reduced]);
  useEffect(() => {
    const change = () => {
      nav(location.hash.slice(1) || "home");
      window.scrollTo(0, 0);
    };
    const refresh = async () => {
      if (lock.current || document.hidden || pop.name) return;
      try {
        const result = await call();
        if (
          !lock.current &&
          result.revision > db.revision &&
          !document.querySelector("dialog[open]")
        )
          update(result);
      } catch (e) {
        fail(message(e));
      }
    };
    window.addEventListener("hashchange", change);
    window.addEventListener("focus", refresh);
    const interval = setInterval(refresh, 45000);
    return () => {
      window.removeEventListener("hashchange", change);
      window.removeEventListener("focus", refresh);
      clearInterval(interval);
    };
  }, [db, pop]);
  async function send(command: Command, text = "Сохранено") {
    if (lock.current) return;
    lock.current = true;
    wait(true);
    fail("");
    const op = command.op;
    try {
      const result = await call({
        student: admin ? undefined : s.id,
        ...command,
        request: uid(),
        revision: db.revision,
      });
      update(result);
      if (!["wish", "cart"].includes(op)) hide();
      const goal =
        !data.wallet?.reached &&
        result.wallets.find((w) => w.student === s?.id)?.reached;
      const newAward = result.awards.find(
        (a) =>
          a.student === s?.id &&
          !data.awards.some((old) => old.medal === a.medal),
      );
      const award =
        newAward && result.medals.find((m) => m.id === newAward.medal);
      if (
        goal ||
        award ||
        [
          "buy",
          "credit",
          "bonus",
          "sticker",
          "gift",
          "wheel",
          "refund",
        ].includes(op)
      ) {
        sound(goal || award ? "award" : op);
        play(goal ? "dream" : award ? "award" : op);
        setTimeout(() => play(""), 1650);
      }
      toast(
        goal
          ? "Ты накопил на свою мечту!"
          : award
            ? "Новая медаль · " + award.name
            : text,
      );
      if (["restore", "migrate", "delete"].includes(op)) go("admin");
      return result;
    } catch (e) {
      fail(message(e));
    } finally {
      lock.current = false;
      wait(false);
    }
  }
  const Current = screens[page] || Admin;
  const navs = [
    ["home", "Мой мир", House],
    ["market", "Магазин", Store],
    ["bank", "ЛогоБанк", Wallet],
    ["orders", "Покупки", ShoppingBag],
  ] as const;
  const action = pop.name;
  const point = document
    .querySelector("[data-wallet]")
    ?.getBoundingClientRect();
  const flying = ["credit", "bonus", "refund"].includes(effect) && point;
  if (!s && present)
    return (
      <main className="loading">
        <button
          onClick={() => {
            sessionStorage.removeItem(key + "present");
            demo(false);
            go("admin");
          }}
        >
          Завершить показ
        </button>
      </main>
    );
  const feedback = (
    <>
      {(error || notice) && (
        <div
          className={"toast " + (error ? "error" : "")}
          role="status"
          onClick={() => {
            fail("");
            notify("");
          }}
        >
          {error || notice}
          {error && <button onClick={() => location.reload()}>Обновить</button>}
        </div>
      )}
    </>
  );
  return (
    <MotionConfig reducedMotion={reduced ? "always" : "never"}>
      <AppContext.Provider
        value={{
          ...data,
          db,
          s,
          go,
          show,
          hide,
          pop,
          send,
          page,
          present,
          busy,
          toast,
          sound,
          reduced,
        }}
      >
        <header>
          <div className="wrap head">
            <button
              className="link"
              onClick={() => go(admin ? "admin" : "home")}
            >
              <Brand />
            </button>
            {!admin && (
              <nav>
                {navs.map(([dest, text, Icon]) => (
                  <button
                    key={dest}
                    className={page === dest ? "selected" : ""}
                    onClick={() => go(dest)}
                  >
                    <Icon size={19} />
                    {text}
                  </button>
                ))}
              </nav>
            )}
            <div className="controls">
              <button
                aria-label={muted ? "Включить звук" : "Выключить звук"}
                className="round"
                onClick={audio}
              >
                {muted ? <VolumeX /> : <Volume2 />}
              </button>
              {!admin && (
                <button
                  className="round"
                  title={present ? "Завершить показ" : "Показать ученику"}
                  onClick={() => (present ? show("exit") : toggle())}
                >
                  {present ? <MonitorOff /> : <MonitorPlay />}
                </button>
              )}
              {admin ? (
                <button
                  className="round"
                  title="Настройки"
                  onClick={() => show("settings")}
                >
                  <Settings />
                </button>
              ) : (
                <button
                  className="link profile"
                  onClick={() => show("profile")}
                >
                  <Avatar s={s} size={43} />
                  <b>{s.name}</b>
                  <ChevronDown size={16} />
                </button>
              )}
            </div>
          </div>
        </header>
        <main className="wrap">
          {page !== "home" && page !== "admin" && (
            <div className="line back">
              <button
                className="link"
                onClick={() => go(admin ? "admin" : "home")}
              >
                <ChevronLeft size={18} />
                {admin ? "Кабинет логопеда" : "Мой мир"}
              </button>
              {!admin && <Money n={data.wallet.balance} />}
            </div>
          )}
          <motion.div
            key={page + id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            <Current />
          </motion.div>
        </main>
        <footer className="wrap line">
          <span>ЛогоМаркет &nbsp;·&nbsp; Логопед Валерия Выстороп</span>
          {!present && (
            <div className="row">
              {offline && <span>Демо</span>}
              {busy ? <LoaderCircle /> : <HardDrive size={18} />}
              {busy
                ? "Сохраняем…"
                : error
                  ? "Ошибка"
                  : offline
                    ? "Сохранено"
                    : "Сохранено в браузере"}
              {!admin && (
                <button className="link" onClick={() => go("admin")}>
                  <Users size={17} /> Ученики
                </button>
              )}
              <button
                className="link"
                title="Настройки"
                onClick={() => show("settings")}
              >
                <Settings2 size={19} />
              </button>
            </div>
          )}
        </footer>
        {action && (
          <div key={action + pop.id}>
            {action === "profile" ? (
              <Modal title={s.name}>
                <div className="stack">
                  <button onClick={() => show("avatar")}>Мой персонаж</button>
                  {!present && (
                    <>
                      <button onClick={() => go("admin")}>
                        <Users /> Кабинет логопеда
                      </button>
                      <button onClick={() => show("student", { id: s.id })}>
                        Изменить профиль
                      </button>
                      <button onClick={toggle}>Показать ученику</button>
                      <button onClick={() => show("settings")}>
                        Настройки
                      </button>
                    </>
                  )}
                </div>
              </Modal>
            ) : action === "exit" ? (
              <Modal title="Завершить показ?">
                <button onClick={toggle}>Вернуться в режим логопеда</button>
              </Modal>
            ) : action === "launch" || action === "play" ? (
              <Play />
            ) : action === "settings" ? (
              <Preferences sound={audio} muted={muted} reduce={motionMode} />
            ) : ["goal", "save", "take", "cart", "buy", "prize"].includes(
                action,
              ) ? (
              <ShopDialog />
            ) : [
                "credit",
                "sticker",
                "adjust",
                "setStickers",
                "receipt",
                "refund",
                "use",
              ].includes(action) ? (
              <BankDialog />
            ) : ["student", "product", "event", "recipient", "delete"].includes(
                action,
              ) ? (
              <AdminDialog />
            ) : (
              <WorldDialog />
            )}
          </div>
        )}
        {!action && feedback}
        {action && error && <ErrorBox text={error} clear={() => fail("")} />}
        {effect && !reduced && (
          <div className={"celebrate " + effect}>
            {Array.from({ length: 18 }, (_, i) => (
              <motion.div
                key={i}
                style={{
                  position: "absolute",
                  left: 5 + i * 5 + "%",
                  top: "45%",
                }}
                initial={{ scale: 0 }}
                animate={{
                  scale: [0, 1.3, 1, 0.4],
                  rotate: i * 47,
                  x: flying
                    ? [0, 0, flying.x + 40 - innerWidth * (0.05 + i * 0.05)]
                    : 0,
                  y: [
                    0,
                    -150 - (i % 5) * 35,
                    flying ? flying.y + 24 - innerHeight * 0.45 : 180,
                  ],
                  opacity: [0, 1, 1, 0],
                }}
                transition={{ duration: 1.35, delay: i * 0.013 }}
              >
                <Art
                  size={i % 3 ? 28 : 40}
                  id={
                    effect === "sticker"
                      ? "tiles9"
                      : effect === "award"
                        ? "tiles15"
                        : i % 2
                          ? "tiles8"
                          : "tiles9"
                  }
                />
              </motion.div>
            ))}
          </div>
        )}
      </AppContext.Provider>
    </MotionConfig>
  );
}
function ErrorBox({ text, clear }: { text: string; clear: () => void }) {
  return (
    <Modal title="Не удалось сохранить" close={clear}>
      <p role="alert">{text}</p>
      <div className="row">
        <button onClick={clear}>Назад</button>
        <button onClick={() => location.reload()}>Обновить</button>
      </div>
    </Modal>
  );
}
createRoot(document.getElementById("root")!).render(
  <Auth>
    <App />
  </Auth>,
);

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { X, Check, Star } from "lucide-react";
import { motion, animate } from "framer-motion";
import type { State, Command, Product, Student, Wallet } from "./model";
import { colors, thresholds, catalogOrder, studio } from "./model";
export const pages = [
  "ЛогоМаркет",
  "ЛогоБанк",
  "ЛогоКопилка",
  "Мои наклейки",
  "ЛогоДом",
  "ЛогоПитомцы",
  "Мои покупки",
  "Достижения",
];
export const routes = [
  "market",
  "bank",
  "save",
  "album",
  "house",
  "pets",
  "orders",
  "awards",
];
export const date = (time: string) =>
  new Date(time).toLocaleString("ru-RU", {
    dateStyle: "short",
    timeStyle: "short",
  });
export const shortDate = (time: string) =>
  new Date(time).toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
export const today = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
export const uid = () => crypto.randomUUID();
export function path(id: string) {
  return /^data:image\/(png|webp|jpeg);base64,/.test(id)
    ? id
    : /^(tiles|pets|stuff|extra|hero|rooms|house|zoom)\d+$/.test(id)
      ? "./art/" + id + ".webp" + (id.startsWith("rooms") ? "?v=2" : "")
      : "./art/tiles12.webp";
}
export function Art({
  id,
  size = 48,
  alt = "",
  cls = "",
}: {
  id: string;
  size?: number | string;
  alt?: string;
  cls?: string;
}) {
  return (
    <img
      draggable={false}
      src={path(id)}
      className={"art " + cls}
      width={size}
      height={size}
      alt={alt}
    />
  );
}
export function Brand() {
  return (
    <span className="brand">
      <Art id="tiles0" size={49} />
      <span>
        Лого<span>Маркет</span>
      </span>
    </span>
  );
}
export function Money({ n }: { n: number }) {
  return (
    <span className="money">
      <Art id="tiles8" size={23} />
      {n} LC
    </span>
  );
}
export function Count({ n }: { n: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (document.body.dataset.reduced === "true") {
      el.textContent = String(n);
      return;
    }
    const a = animate(Number(el.textContent), n, {
      duration: 0.55,
      onUpdate: (v) => {
        el.textContent = String(Math.round(v));
      },
    });
    return () => a.stop();
  }, [n]);
  return <span ref={ref}>{useRef(n).current}</span>;
}
export function Modal({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close?: () => void;
}) {
  const { hide } = useApp();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        (close || hide)();
      }}
      onClick={(e) => {
        if (e.target === ref.current) (close || hide)();
      }}
    >
      <div className="inside">
        <div className="line">
          <h2>{title}</h2>
          <button
            className="round"
            aria-label="Закрыть"
            onClick={close || hide}
          >
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Bar({ n, max }: { n: number; max: number }) {
  const pct = Math.min(100, (n * 100) / max);
  return (
    <div
      className={"bar " + (pct >= 100 ? "full" : "")}
      role="progressbar"
      aria-valuenow={Math.floor(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <motion.i
        initial={{ width: 0 }}
        animate={{ width: pct + "%" }}
        transition={{ duration: 0.6 }}
      />
    </div>
  );
}
export function Progress({ n, max }: { n: number; max: number }) {
  return (
    <div className="progress">
      <div className="line">
        <small>Баланс {n} LC</small>
        <b>{Math.min(100, Math.floor((n * 100) / max))}%</b>
      </div>
      <Bar n={n} max={max} />
      <small>
        {n >= max ? (
          <>
            <Check size={16} /> Хватает логокоинов!
          </>
        ) : (
          "Осталось накопить " + (max - n) + " LC"
        )}
      </small>
    </div>
  );
}
export function download(
  name: string,
  data: string,
  type = "application/json",
) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export function Picture({
  value,
  change,
}: {
  value: string;
  change: (v: string) => void;
}) {
  const [error, setError] = useState("");
  return (
    <div className="row">
      <Art id={value} size={65} />
      <label className="grow">
        Иллюстрация · до 2 МБ
        <input
          type="file"
          accept="image/webp,image/png,image/jpeg"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            try {
              if (
                file.size > 2097152 ||
                !["image/png", "image/jpeg", "image/webp"].includes(file.type)
              )
                throw Error();
              const img = await createImageBitmap(file);
              const canvas = document.createElement("canvas"),
                s = Math.min(1, 512 / Math.max(img.height, img.width));
              canvas.width = img.width * s;
              canvas.height = img.height * s;
              canvas
                .getContext("2d")!
                .drawImage(img, 0, 0, canvas.width, canvas.height);
              img.close();
              change(canvas.toDataURL("image/webp", 0.86));
              setError("");
            } catch {
              setError("Выберите PNG, JPEG или WebP до 2 МБ");
            }
          }}
        />
      </label>
      {error && <small role="alert">{error}</small>}
    </div>
  );
}
export const level = (count: number) =>
  thresholds.findLastIndex((n) => n <= count);
export function Avatar({ s, size = 52 }: { s: Student; size?: number }) {
  return (
    <span
      className="avatar"
      style={{
        width: size,
        height: size,
        background: colors.includes(s.color) ? s.color : colors[0],
      }}
    >
      <Art id={s.avatar} size="100%" cls={"hair" + (s.style.hair || 0)} />
      {s.style.coat && <i style={{ background: s.style.coat }} />}
      {s.style.hat && <Art cls="hat" id={s.style.hat} />}
    </span>
  );
}
export function Empty({
  children,
  art = "tiles12",
}: {
  children: ReactNode;
  art?: string;
}) {
  return (
    <div className="empty">
      <Art id={art} size={82} />
      <p>{children}</p>
    </div>
  );
}
export function Heading({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="line heading">
      <h2>{children}</h2>
      {action}
    </div>
  );
}
export function StarTitle({ children }: { children: ReactNode }) {
  return (
    <h3>
      <Star fill="#f3bd46" color="#eaae35" size={22} />
      {children}
    </h3>
  );
}
export function selectData(db: State, s: Student) {
  const mine = <T extends { student: string }>(rows: T[]) =>
    rows.filter((r) => r.student === s?.id);
  const wallet = mine(db.wallets)[0] as Wallet;
  const available = db.products
    .filter(
      (p) =>
        p.availability === "active" &&
        (!p.season || db.events.some((e) => e.id === p.season && e.active)),
    )
    .sort(catalogOrder(studio(s)));
  const product = (id: string) => db.products.find((p) => p.id === id)!;
  const inv = mine(db.inventory).map((i) => ({
    ...i,
    goods: product(i.product),
  }));
  const stickers = mine(db.stickers);
  const count = stickers.reduce((sum, r) => sum + r.amount, 0);
  const orders = mine(db.purchases).sort((a, b) =>
    b.created.localeCompare(a.created),
  );
  const ops = mine(db.operations).sort((a, b) => b.seq - a.seq);
  const listed = (p: Product, list = "wish") =>
    mine(db.wishes).some((w) => w.product === p.id && w.list === list);
  const awards = mine(db.awards).sort((a, b) =>
    b.created.localeCompare(a.created),
  );
  return {
    wallet,
    available,
    product,
    inv,
    stickers,
    count,
    orders,
    ops,
    listed,
    awards,
    mine,
  };
}
export type Popup = {
  name: string;
  id?: string;
  ids?: string[];
  free?: boolean;
  student?: string;
};
export type Context = ReturnType<typeof selectData> & {
  db: State;
  s: Student;
  show: (name: string, opts?: Omit<Popup, "name">) => void;
  hide: () => void;
  pop: Popup;
  go: (page: string, id?: string) => void;
  page: string;
  send: (c: Command, notice?: string) => Promise<State | undefined>;
  busy: boolean;
  present: boolean;
  toast: (text: string) => void;
  sound: (t: string) => void;
  reduced: boolean;
};
export const AppContext = createContext<Context>(null!);
export const useApp = () => useContext(AppContext);

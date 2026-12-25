import { useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  Plus,
  Wifi,
  CreditCard,
  ChevronRight,
} from "lucide-react";
import {
  useApp,
  Art,
  Count,
  Money,
  Heading,
  Empty,
  Modal,
  download,
  date,
  today,
} from "./common";
import { cards, types, type Operation, stickerLabel } from "./model";
export function Lines({
  rows,
  admin = false,
}: {
  rows: Operation[];
  admin?: boolean;
}) {
  const { show, db } = useApp();
  return (
    <div>
      {rows.map((o) => (
        <button
          className="operation"
          key={o.id}
          onClick={() => show("receipt", { id: o.id })}
        >
          <span className={"round " + (o.delta >= 0 ? "tone4" : "tone0")}>
            {o.delta >= 0 ? <ArrowDownLeft /> : <ArrowUpRight />}
          </span>
          <span className="grow">
            {o.title}
            <small>
              {admin &&
                db.students.find((s) => s.id === o.student)?.name + " · "}
              {date(o.created)}
            </small>
          </span>
          <b className={o.delta > 0 ? "positive" : ""}>
            {o.delta > 0 ? "+" : ""}
            {o.delta} LC
          </b>
          <ChevronRight size={17} />
        </button>
      ))}
      {!rows.length && <p>Операций пока нет</p>}
    </div>
  );
}
function csv(rows: Operation[]) {
  const cell = (x: string | number) => {
    let v = String(x ?? "");
    if (typeof x === "string" && /^\s*[=+@-]/.test(v)) v = "'" + v;
    return '"' + v.replaceAll('"', '""') + '"';
  };
  download(
    "ЛогоБанк-" + today() + ".csv",
    "\uFEFF" +
      [
        [
          "Номер",
          "Дата",
          "Тип",
          "Операция",
          "Сумма",
          "До",
          "После",
          "Комментарий",
        ],
        ...rows.map((o) => [
          o.id,
          date(o.created),
          types[o.kind],
          o.title,
          o.delta,
          o.prior,
          o.balance,
          o.comment,
        ]),
      ]
        .map((r) => r.map(cell).join(";"))
        .join("\r\n"),
    "text/csv;charset=utf-8",
  );
}
export function Bank() {
  const {
    wallet: w,
    ops,
    s,
    go,
    show,
    inv,
    product,
    available,
    present,
    send,
  } = useApp();
  const [q, setQ] = useState(""),
    [from, start] = useState(""),
    [to, end] = useState(""),
    [kind, filter] = useState("");
  const stats = ops.filter(
    (o) =>
      (!from || new Date(o.created) >= new Date(from + "T00:00:00")) &&
      (!to || new Date(o.created) <= new Date(to + "T23:59:59.999")),
  );
  const history = stats.filter(
    (o) =>
      (!kind || (kind === "negative" ? o.delta < 0 : o.kind === kind)) &&
      [o.id, o.title, present ? "" : o.comment]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  const can = available.filter((p) => p.price <= w.balance);
  const design = product(s.card);
  const allCards = inv.filter((i) => i.goods.kind === "card");
  const favorite = inv.find((i) => i.id === s.favorite);
  const earned = (rows: Operation[]) =>
    rows.reduce(
      (n, r) => n + (["credit", "bonus"].includes(r.kind) ? r.delta : 0),
      0,
    );
  const spent = (rows: Operation[]) =>
    rows.reduce((n, r) => n - (r.kind === "buy" ? r.delta : 0), 0);
  return (
    <>
      <Heading
        action={
          !present && (
            <button className="primary" onClick={() => show("credit")}>
              <Plus /> Начислить
            </button>
          )
        }
      >
        ЛогоБанк
      </Heading>
      <div className="split">
        <div className="stack">
          <div data-wallet className={"card " + (s.card || "card0")}>
            <div className="line">
              <h3>
                <CreditCard /> ЛогоБанк
              </h3>
              <Wifi />
            </div>
            <h1>
              <Count n={w.balance} /> LC
            </h1>
            <b>LC · 0000 · {s.id.slice(-4).toUpperCase()}</b>
            <h3>{s.name}</h3>
            <Art
              id={
                s.card === "card9" && favorite
                  ? favorite.goods.image
                  : design?.image || "tiles8"
              }
              size={118}
            />
          </div>
          <select
            aria-label="Дизайн карты"
            value={s.card || ""}
            onChange={(e) => send({ op: "card", id: e.target.value || null })}
          >
            <option value="">{cards[0]}</option>
            {allCards.map((i) => (
              <option key={i.id} value={i.product}>
                {i.goods.name}
              </option>
            ))}
          </select>
        </div>
        <section className="panel stack">
          <h3>За всё время</h3>
          <div className="line">
            Заработано <Money n={earned(ops)} />
          </div>
          <div className="line">
            Потрачено на покупки <Money n={spent(ops)} />
          </div>
          <div className="line">
            В копилке <Money n={w.savings} />
          </div>
          <button onClick={() => go("save")}>
            ЛогоКопилка <ChevronRight />
          </button>
          {!present && (
            <button onClick={() => show("adjust")}>Установить баланс</button>
          )}
        </section>
      </div>
      <Heading
        action={
          <button onClick={() => go("market")}>Все · {can.length}</button>
        }
      >
        Что я могу купить?
      </Heading>
      <div className="scroll">
        {can.slice(0, 5).map((p) => (
          <button
            key={p.id}
            className="panel mini"
            onClick={() => show("buy", { ids: [p.id] })}
          >
            <Art id={p.image} size={62} />
            <span>
              {p.name}
              <Money n={p.price} />
            </span>
          </button>
        ))}
      </div>
      {!can.length && <Empty>Выбери мечту в ЛогоМаркете</Empty>}
      <Heading
        action={
          !present && (
            <button onClick={() => csv(history)}>
              <Download size={18} /> CSV
            </button>
          )
        }
      >
        История операций
      </Heading>
      <div className="panel stack">
        <div className="toolbar">
          <input
            placeholder="Поиск операций"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <select
            aria-label="Тип операции"
            onChange={(e) => filter(e.target.value)}
          >
            <option value="">Все операции</option>
            <option value="negative">Списания</option>
            {Object.entries(types).map(([v, name]) => (
              <option value={v} key={v}>
                {name}
              </option>
            ))}
          </select>
          <label>
            С
            <input
              type="date"
              value={from}
              onChange={(e) => start(e.target.value)}
            />
          </label>
          <label>
            По
            <input
              type="date"
              value={to}
              onChange={(e) => end(e.target.value)}
            />
          </label>
        </div>
        <b>
          За период · заработано {earned(stats)} LC · покупки {spent(stats)} LC
        </b>
        <Lines rows={history} />
      </div>
    </>
  );
}
export function BankDialog() {
  const { db, s, count, wallet: w, pop, send, present, busy } = useApp();
  const reasons = db.settings.find((t) => t.id === "rules")!.data;
  const [amount, change] = useState(
    pop.name === "adjust"
      ? String(w?.balance)
      : pop.name === "setStickers"
        ? String(count)
        : "1",
  );
  const [mode, choose] = useState(pop.name),
    [reason, select] = useState(reasons.reasons[0]);
  const sticker = mode === "sticker" || mode === "setStickers";
  const totalMode = mode === "setStickers";
  if (mode === "receipt")
    return (
      <Modal title="Электронная квитанция">
        {(pop.ids || [pop.id]).map((id) => {
          const o = db.operations.find((o) => o.id === id)!;
          return (
            <div key={id} className="receipt stack">
              <Art id="tiles8" size={68} />
              <h3>{o.title}</h3>
              <h2>
                {o.delta > 0 ? "+" : ""}
                {o.delta} LC
              </h2>
              <p>
                {types[o.kind]} · {date(o.created)}
              </p>
              <div className="line">
                Баланс до<b>{o.prior} LC</b>
              </div>
              <div className="line">
                Баланс после<b>{o.balance} LC</b>
              </div>
              {o.comment && !present && <p>{o.comment}</p>}
              <small>№ {o.id}</small>
            </div>
          );
        })}
      </Modal>
    );
  if (mode === "use" || mode === "refund") {
    const p = db.purchases.find((r) => r.id === pop.id)!;
    return (
      <Modal
        title={mode === "use" ? "Активировать купон?" : "Вернуть покупку?"}
      >
        <div className="stack">
          <h3>{p.name}</h3>
          <p>
            {mode === "use"
              ? "Билет сохранится в истории как использованный."
              : "На карту вернётся " +
                p.price +
                " LC. Награда станет недоступна."}
          </p>
          <button
            className="primary"
            disabled={busy}
            onClick={() =>
              send(
                { op: mode, id: p.id },
                mode === "use" ? "Купон использован" : "Возврат выполнен",
              )
            }
          >
            Подтвердить
          </button>
        </div>
      </Modal>
    );
  }
  return (
    <Modal
      title={mode === "adjust" ? "Установить баланс" : "Начислить · " + s.name}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          send(
            {
              op: mode,
              amount: Number(amount),
              title: sticker ? undefined : String(f.get("other") || reason),
              comment: f.get("comment"),
            },
            mode === "adjust"
              ? "Баланс обновлён"
              : sticker
                ? "Наклейки обновлены"
                : "Логокоины начислены!",
          );
        }}
      >
        {mode !== "adjust" && (
          <div className="chips rewardModes">
            {["credit", "bonus", "sticker"].map((m, i) => (
              <button
                type="button"
                className={
                  m === mode || (m === "sticker" && sticker) ? "active" : ""
                }
                key={m}
                onClick={() => {
                  choose(m);
                  change("1");
                }}
              >
                {["Логокоины", "Бонус", "Наклейки"][i]}
              </button>
            ))}
          </div>
        )}
        {sticker && (
          <>
            <div className="row">
              <Art id="tiles9" />
              <b>Сейчас · {stickerLabel(count)}</b>
            </div>
            <div className="row">
              {["sticker", "setStickers"].map((m, i) => (
                <button
                  type="button"
                  key={m}
                  className={mode === m ? "active" : ""}
                  onClick={() => {
                    choose(m);
                    change(i ? String(count) : "1");
                  }}
                >
                  {i ? "Указать итог" : "Добавить"}
                </button>
              ))}
            </div>
          </>
        )}
        <label>
          {sticker
            ? totalMode
              ? "Всего наклеек"
              : "Новых наклеек"
            : mode === "adjust"
              ? "Новый баланс, LC"
              : "Сумма, LC"}
          <input
            type="number"
            min={mode === "adjust" || totalMode ? 0 : 1}
            max={1000000}
            required
            value={amount}
            onChange={(e) => change(e.target.value)}
          />
        </label>
        {mode !== "adjust" && !totalMode && (
          <div className="row">
            {(sticker ? [1, 3, 5, 10] : reasons.quick).map((n) => (
              <button type="button" key={n} onClick={() => change(String(n))}>
                +{n}
                {sticker ? "" : " LC"}
              </button>
            ))}
          </div>
        )}
        {sticker ? (
          <p>
            После сохранения ·{" "}
            {stickerLabel((totalMode ? 0 : count) + Number(amount))}. Баланс
            останется {w.balance} LC.
          </p>
        ) : (
          <>
            {mode !== "adjust" && (
              <>
                <label>
                  Причина
                  <select
                    value={reason}
                    onChange={(e) => select(e.target.value)}
                  >
                    {reasons.reasons.map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </label>
                {reason === "Другая причина" && (
                  <input name="other" placeholder="Укажите причину" required />
                )}
              </>
            )}
            <label>
              Комментарий
              <input name="comment" maxLength={240} />
            </label>
          </>
        )}
        <button className="primary" disabled={busy}>
          {mode === "adjust"
            ? "Установить"
            : sticker
              ? "Сохранить наклейки"
              : "Начислить"}
        </button>
      </form>
    </Modal>
  );
}

import { catalogOrder } from "./model";
import { useState } from "react";
import {
  Archive,
  Plus,
  Star,
  PenLine,
  Trash2,
  Store,
  Search,
  Gift,
  ChevronRight,
  RotateCcw,
} from "lucide-react";
import {
  useApp,
  Heading,
  Empty,
  Avatar,
  Art,
  Money,
  Modal,
  today,
  uid,
  Picture,
  download,
} from "./common";
import { colors, kinds, type Student, type State } from "./model";
import {
  offline,
  local,
  backup,
  lock,
  message,
  legacyBackup,
} from "./connection";
import { openSite } from "./move";
import { unseal } from "./vault";
import { Lines } from "./Bank";
export function Admin() {
  const { db, show, go, send } = useApp();
  const [q, setQ] = useState(""),
    [arch, toggle] = useState(false),
    [sort, order] = useState("name");
  const pending = db.purchases.filter((o) => o.status === "pending");
  const totals = [
    db.students.filter((s) => !s.archived).length,
    db.operations.reduce(
      (n, o) => n + (["credit", "bonus"].includes(o.kind) ? o.delta : 0),
      0,
    ),
    db.purchases.filter((o) => o.price && o.status !== "cancelled").length,
    pending.length,
  ];
  const getBalance = (s: Student) =>
    db.wallets.find((w) => w.student === s.id)!.balance;
  const rows = db.students
    .filter(
      (s) =>
        s.archived === arch && s.name.toLowerCase().includes(q.toLowerCase()),
    )
    .sort(
      (a, b) =>
        Number(b.pinned) - Number(a.pinned) ||
        (sort === "name"
          ? a.name.localeCompare(b.name, "ru")
          : sort === "balance"
            ? getBalance(b) - getBalance(a)
            : (b.started || "").localeCompare(a.started || "")),
    );
  return (
    <>
      <Heading
        action={
          <div className="row">
            <button onClick={() => go("manage")}>
              <Store /> Управление магазином
            </button>
            <button className="primary" onClick={() => show("student")}>
              <Plus /> Добавить ученика
            </button>
          </div>
        }
      >
        Кабинет логопеда
      </Heading>
      {offline ? (
        <p className="notice">
          Демонстрация с вымышленным профилем. Данные хранятся до выхода из
          примера.
        </p>
      ) : local ? (
        <MoveToSite />
      ) : null}
      <div className="products">
        {["Активные ученики", "Начислено LC", "Покупки", "К выдаче"].map(
          (t, i) => (
            <div className={"panel row tone" + i} key={t}>
              <Art
                id={["tiles10", "tiles8", "tiles6", "tiles12"][i]}
                size={55}
              />
              <span>
                <h2>{totals[i]}</h2>
                <small>{t}</small>
              </span>
            </div>
          ),
        )}
      </div>
      <div className="toolbar">
        <div className="search">
          <Search />
          <input
            placeholder="Найти ученика"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <select value={sort} onChange={(e) => order(e.target.value)}>
          <option value="name">По имени</option>
          <option value="started">По дате начала</option>
          <option value="balance">По балансу</option>
        </select>
        <button className={arch ? "active" : ""} onClick={() => toggle(!arch)}>
          <Archive /> {arch ? "К активным" : "Архив"}
        </button>
      </div>
      {rows.map((t) => (
        <article key={t.id} className="panel row">
          <button
            className="link"
            aria-label="Закрепить"
            onClick={() => send({ op: "pin", student: t.id })}
          >
            <Star fill={t.pinned ? "#ffc355" : "none"} />
          </button>
          <button className="grow link" onClick={() => go("home", t.id)}>
            <Avatar s={t} />
            <b>{t.name}</b>
            <ChevronRight size={17} />
          </button>
          <Money n={getBalance(t)} />
          {!arch && (
            <>
              <button onClick={() => go("bank", t.id)}>Банк</button>
              <button
                className="primary"
                onClick={() => {
                  go("home", t.id);
                  show("credit");
                }}
              >
                <Plus /> Начислить
              </button>
            </>
          )}
          <button
            title="Редактировать"
            onClick={() => show("student", { id: t.id })}
          >
            <PenLine />
          </button>
          <button
            title={arch ? "Восстановить" : "В архив"}
            onClick={() => send({ op: "archive", student: t.id })}
          >
            {arch ? <RotateCcw /> : <Archive />}
          </button>
          <button title="Удалить" onClick={() => show("delete", { id: t.id })}>
            <Trash2 />
          </button>
        </article>
      ))}
      {!rows.length && <Empty art="tiles10">Здесь пока нет учеников</Empty>}
      <Heading>Подарки к выдаче</Heading>
      {pending.length ? (
        pending.map((o) => (
          <div key={o.id} className="panel row">
            <Art id={o.image} />
            <b className="grow">
              {o.name} · {db.students.find((a) => a.id === o.student)?.name}
            </b>
            <button
              onClick={() =>
                send({ op: "deliver", id: o.id, student: o.student })
              }
            >
              Отметить выданным
            </button>
          </div>
        ))
      ) : (
        <p>Нет ожидающих подарков</p>
      )}
      <div className="split below">
        <section className="panel">
          <h3>Последние операции</h3>
          <Lines
            admin
            rows={[...db.operations]
              .sort((a, b) => b.created.localeCompare(a.created))
              .slice(0, 6)}
          />
        </section>
        <section className="panel stack">
          <h3>Ближайшие события</h3>
          {db.events
            .filter((e) => e.active || (e.starts && e.starts >= today()))
            .sort((a, b) => (a.starts || "").localeCompare(b.starts || ""))
            .map((e) => (
              <div key={e.id}>
                {e.name} · {e.active ? "Включено" : e.starts}
              </div>
            ))}
          <button onClick={() => go("manage")}>Управлять событиями</button>
        </section>
      </div>
    </>
  );
}
export function Manage() {
  const { db, show, send } = useApp();
  const [q, query] = useState(""),
    [tab, pick] = useState(0);
  const r = db.settings.find((t) => t.id === "rules")!.data;
  return (
    <>
      <Heading>Управление магазином</Heading>
      <div className="chips">
        {["Товары", "События", "Достижения", "Начисления"].map((t, i) => (
          <button
            key={i}
            className={tab === i ? "active" : ""}
            onClick={() => pick(i)}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === 0 && (
        <>
          <div className="toolbar">
            <input
              placeholder="Поиск товаров"
              value={q}
              onChange={(e) => query(e.target.value)}
            />
            <button onClick={() => show("category")}>Создать категорию</button>
            <button className="primary" onClick={() => show("product")}>
              <Plus /> Добавить товар
            </button>
          </div>
          {db.products
            .toSorted(catalogOrder())
            .filter((p) => p.name.toLowerCase().includes(q.toLowerCase()))
            .map((p) => (
              <article className="panel row" key={p.id}>
                <Art id={p.image} />
                <b className="grow">
                  {p.name}
                  <small>
                    {kinds[p.kind]} ·{" "}
                    {p.availability === "hidden"
                      ? "Скрыт"
                      : p.availability === "archived"
                        ? "В архиве"
                        : p.season
                          ? db.events.find((e) => e.id === p.season)?.name
                          : "В продаже"}
                  </small>
                </b>
                <Money n={p.price} />
                <button
                  title="Редактировать"
                  onClick={() => show("product", { id: p.id })}
                >
                  <PenLine />
                </button>
                {p.availability === "active" &&
                  (!p.season ||
                    db.events.some((e) => e.id === p.season && e.active)) && (
                    <button
                      title="Подарить"
                      onClick={() => show("recipient", { id: p.id })}
                    >
                      <Gift />
                    </button>
                  )}
              </article>
            ))}
        </>
      )}
      {tab === 1 && (
        <>
          <button className="primary" onClick={() => show("event")}>
            Новое событие
          </button>
          <p>Дата служит напоминанием. Включайте коллекции вручную.</p>
          {db.events.map((e) => (
            <div className="panel row" key={e.id}>
              <b className="grow">{e.name}</b>
              <button onClick={() => show("event", { id: e.id })}>
                {e.starts || "Указать дату"}
              </button>
              <button
                className={e.active ? "primary" : ""}
                onClick={() =>
                  send({ op: "event", data: { ...e, active: !e.active } })
                }
              >
                {e.active ? "Выключить" : "Включить"}
              </button>
            </div>
          ))}
        </>
      )}
      {tab === 2 && (
        <>
          <div className="row">
            <button onClick={() => show("medal")}>Добавить достижение</button>
          </div>
          <div className="grid">
            {db.medals.map((a) => (
              <div className="panel row" key={a.id}>
                <Art id={a.image} />
                {a.name}
              </div>
            ))}
          </div>
        </>
      )}
      {tab === 3 && (
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            send({
              op: "rules",
              data: {
                reasons: [
                  ...new Set([
                    ...String(f.get("reasons"))
                      .split("\n")
                      .map((t) => t.trim())
                      .filter(Boolean),
                    "Другая причина",
                  ]),
                ],
                quick: [...new Set(f.getAll("quick").map(Number))],
              },
            });
          }}
        >
          <label>
            Причины начислений · по одной на строку
            <textarea
              name="reasons"
              rows={10}
              defaultValue={r.reasons.join("\n")}
            />
          </label>
          <b>Суммы быстрых начислений</b>
          <div className="toolbar">
            {[1, 3, 5, 10].map((n, i) => (
              <input
                type="number"
                key={i}
                required
                name="quick"
                max={10000}
                min={1}
                defaultValue={r.quick[i] || n}
              />
            ))}
          </div>
          <small>Количество наклеек и баланс LC меняются отдельно.</small>
          <button className="primary">Сохранить</button>
        </form>
      )}
    </>
  );
}
export function AdminDialog() {
  const { pop, db, show, send, busy, product, hide, toast } = useApp();
  const student = db.students.find((t) => t.id === pop.id),
    p = product(pop.id!),
    event = db.events.find((e) => e.id === pop.id);
  const [avatar, select] = useState(student?.avatar || "tiles10"),
    [color, tint] = useState(student?.color || colors[0]);
  const [image, change] = useState(p?.image || "tiles12"),
    [kind, choose] = useState(p?.kind || "gift");
  if (pop.name === "delete")
    return (
      <Modal title={"Удалить профиль «" + student?.name + "»?"}>
        <p>
          Вся история, покупки и накопления исчезнут без возможности отмены.
        </p>
        <button
          className="danger"
          onClick={() => send({ op: "delete", student: student!.id })}
        >
          Удалить навсегда
        </button>
      </Modal>
    );
  if (pop.name === "student")
    return (
      <Modal title={student ? "Изменить профиль" : "Добавить ученика"}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const f = Object.fromEntries(new FormData(e.currentTarget));
            await send({
              op: "student",
              student: student?.id,
              amount: Number(f.amount || 0),
              data: { ...f, avatar, color },
            });
          }}
        >
          <label>
            Имя или псевдоним
            <input
              name="name"
              required
              maxLength={40}
              defaultValue={student?.name}
            />
          </label>
          <div className="toolbar">
            <label>
              Возраст
              <input
                type="number"
                min={1}
                max={99}
                name="age"
                defaultValue={student?.age || ""}
              />
            </label>
            <label>
              Начало занятий
              <input
                name="started"
                type="date"
                defaultValue={student?.started || today()}
              />
            </label>
          </div>
          <label>
            Оформление кабинета
            <select name="theme" defaultValue={student?.style.theme || "auto"}>
              <option value="auto">По возрасту · с 9 лет студия</option>
              <option value="meadow">Солнечный луг</option>
              <option value="studio">Творческая студия</option>
            </select>
          </label>
          <b>Аватар</b>
          <div className="row">
            {[
              "tiles10",
              "tiles11",
              "pets0",
              "pets1",
              "pets5",
              "pets16",
              "pets8",
              "stuff13",
              "extra11",
            ].map((a) => (
              <button
                type="button"
                className={a === avatar ? "active" : ""}
                onClick={() => select(a)}
                key={a}
              >
                <Art size={34} id={a} />
              </button>
            ))}
          </div>
          <b>Цвет кабинета</b>
          <div className="row">
            {colors.map((c) => (
              <button
                aria-label="Цвет"
                type="button"
                key={c}
                className="round"
                style={{
                  background: c,
                  outline: c === color ? "2px solid #827053" : "",
                }}
                onClick={() => tint(c)}
              />
            ))}
          </div>
          {!student && (
            <>
              <div className="toolbar">
                <label>
                  Всего наклеек
                  <input
                    name="stickers"
                    type="number"
                    min={0}
                    defaultValue={0}
                  />
                </label>
                <label>
                  Баланс в LC
                  <input name="amount" type="number" min={0} defaultValue={0} />
                </label>
              </div>
              <small>Логокоины и наклейки учитываются отдельно</small>
            </>
          )}
          <label>
            Личная заметка
            <textarea
              name="note"
              maxLength={1000}
              defaultValue={student?.note || ""}
            />
          </label>
          <button className="primary" disabled={busy}>
            Сохранить
          </button>
        </form>
      </Modal>
    );
  if (pop.name === "recipient")
    return (
      <Modal title="Кому подарить?">
        {db.students
          .filter((t) => !t.archived)
          .map((t) => (
            <button
              key={t.id}
              className="row"
              onClick={() =>
                show("buy", { free: true, student: t.id, ids: [p.id] })
              }
            >
              <Avatar s={t} />
              {t.name}
            </button>
          ))}
        {!db.students.some((t) => !t.archived) && (
          <p>Сначала добавьте ученика</p>
        )}
      </Modal>
    );
  if (pop.name === "event")
    return (
      <Modal title="Событие">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            send({
              op: "event",
              data: {
                id: event?.id || uid(),
                name: f.get("name"),
                starts: f.get("starts") || null,
                active: event?.active || false,
              },
            });
          }}
        >
          <input
            name="name"
            placeholder="Название"
            readOnly={!!event}
            defaultValue={event?.name}
            required
          />
          <label>
            Дата
            <input
              type="date"
              name="starts"
              defaultValue={event?.starts || ""}
            />
          </label>
          <button className="primary">Сохранить</button>
        </form>
      </Modal>
    );
  return (
    <Modal title={p ? "Изменить товар" : "Новый товар"}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          send({
            op: "product",
            data: {
              id: p?.id || uid(),
              kind,
              image,
              name: f.get("name"),
              category: f.get("category"),
              price: Number(f.get("price")),
              description: f.get("description"),
              prize: f.get("prize") || null,
              availability: f.get("availability"),
              season: f.get("season") || null,
              featured: f.has("featured"),
            },
          });
        }}
      >
        <label>
          Название
          <input name="name" required defaultValue={p?.name} />
        </label>
        <div className="toolbar">
          <label>
            Тип
            <select
              value={kind}
              disabled={!!p}
              onChange={(e) => choose(e.target.value)}
            >
              {Object.entries(kinds).map(([v, n]) => (
                <option key={v} value={v}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label>
            Цена, LC
            <input
              type="number"
              name="price"
              required
              min={1}
              defaultValue={p?.price || 5}
            />
          </label>
        </div>
        <label>
          Категория
          <select name="category" defaultValue={p?.category}>
            {db.categories.map((c) => (
              <option value={c.id} key={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Описание
          <textarea name="description" defaultValue={p?.description} />
        </label>
        <Picture value={image} change={change} />
        {kind === "box" && (
          <label>
            Гарантированный подарок
            <select required name="prize" defaultValue={p?.prize || ""}>
              <option value="">Выберите товар</option>
              {db.products
                .filter((i) => i.kind !== "box")
                .map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name}
                  </option>
                ))}
            </select>
          </label>
        )}
        <label>
          Событие
          <select name="season" defaultValue={p?.season || ""}>
            <option value="">Весь год</option>
            {db.events.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Доступность
          <select name="availability" defaultValue={p?.availability}>
            <option value="active">В продаже</option>
            <option value="hidden">Скрыт</option>
            <option value="archived">В архиве</option>
          </select>
        </label>
        <label className="row">
          <input type="checkbox" name="featured" defaultChecked={p?.featured} />{" "}
          Витрина месяца
        </label>
        <button className="primary" disabled={busy}>
          Сохранить
        </button>
      </form>
    </Modal>
  );
}
function MoveToSite() {
  const { busy } = useApp();
  const [waiting, wait] = useState(false);
  const [info, notify] = useState("");
  return (
    <div className="panel stack">
      <b>Кабинет на компьютере</b>
      <span role="status">
        {info ||
          "Перенесите учеников и их прогресс на сайт в этом браузере. Исходные данные останутся здесь."}
      </span>
      <div className="row">
        <button
          className="primary"
          disabled={busy || waiting}
          onClick={async () => {
            wait(true);
            notify(
              "Введите пароль в новой вкладке. Эту вкладку пока оставьте открытой.",
            );
            try {
              notify(await openSite());
            } catch (e) {
              notify(message(e));
            } finally {
              wait(false);
            }
          }}
        >
          {waiting ? "Ждём подтверждения…" : "Перенести на сайт"}
        </button>
      </div>
    </div>
  );
}
async function saveCopy() {
  download("ЛогоМаркет-" + today() + ".backup.json", await backup());
}
function SaveCopy() {
  const [error, warn] = useState("");
  const [saving, wait] = useState(false);
  const { busy } = useApp();
  return (
    <>
      <button
        disabled={busy || saving}
        onClick={async () => {
          wait(true);
          warn("");
          try {
            await saveCopy();
          } catch (e) {
            warn(message(e));
          } finally {
            wait(false);
          }
        }}
      >
        Скачать защищённую копию
      </button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
export function Settings({
  sound,
  muted,
  reduce,
}: {
  sound: () => void;
  muted: boolean;
  reduce: () => void;
}) {
  const { db, send, reduced, busy } = useApp();
  const [error, warn] = useState("");
  const [loading, wait] = useState(false);
  const [copy, select] = useState<State>();
  return (
    <Modal title="Настройки">
      <div className="stack">
        <button onClick={sound}>Звуки · {muted ? "выкл." : "вкл."}</button>
        <button onClick={reduce}>
          Меньше анимаций · {reduced ? "да" : "нет"}
        </button>
        {!offline && (
          <>
            <details>
              <summary>Резервная копия и восстановление</summary>
              <div className="stack">
                <small>
                  Данные хранятся только в этом браузере. Для открытия копии
                  потребуется пароль, действовавший при её создании.
                </small>
                <SaveCopy />
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    wait(true);
                    warn("");
                    select(undefined);
                    try {
                      const text = await (f.get("file") as File).text();
                      const data =
                        local && f.has("old")
                          ? legacyBackup(text)
                          : (await unseal(text, String(f.get("password"))))
                              .state;
                      select(data);
                    } catch (e) {
                      warn(message(e));
                    } finally {
                      wait(false);
                    }
                  }}
                  onChange={() => {
                    select(undefined);
                    warn("");
                  }}
                >
                  <label>
                    Восстановить из файла
                    <input type="file" name="file" accept=".json" required />
                  </label>
                  {local && (
                    <label className="row">
                      <input type="checkbox" name="old" />
                      Старая копия без пароля
                    </label>
                  )}
                  <label>
                    Пароль копии
                    <input name="password" type="password" autoComplete="off" />
                  </label>
                  <button disabled={busy || loading}>Проверить копию</button>
                </form>
                {error && <p role="alert">{error}</p>}
                {copy && (
                  <>
                    <p>
                      Профилей сейчас · {db.students.length}. В файле ·{" "}
                      {copy.students.length}. Все данные в этом браузере будут
                      заменены. Сначала сохранится копия. Пароль кабинета
                      останется прежним.
                    </p>
                    <button
                      className="danger"
                      disabled={busy || loading}
                      onClick={async () => {
                        wait(true);
                        warn("");
                        try {
                          await saveCopy();
                          await send(
                            { op: "restore", student: undefined, data: copy },
                            "Копия восстановлена",
                          );
                        } catch (e) {
                          warn(message(e));
                        } finally {
                          wait(false);
                        }
                      }}
                    >
                      Подтвердить замену
                    </button>
                  </>
                )}
              </div>
            </details>
          </>
        )}
        <button disabled={busy || loading} onClick={lock}>
          {offline ? "Выйти из примера" : "Закрыть кабинет"}
        </button>
      </div>
    </Modal>
  );
}

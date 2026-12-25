import { gameTicket } from "./Games";
import { Fragment, useState } from "react";
import {
  Heart,
  ShoppingCart,
  Star,
  Gift,
  Check,
  ChevronRight,
  Search,
  Plus,
  Trash2,
  ArrowRight,
  ArrowDownLeft,
  ArrowUpRight,
} from "lucide-react";
import {
  useApp,
  Bar,
  Money,
  Art,
  Progress,
  Modal,
  Heading,
  Empty,
  shortDate,
  StarTitle,
} from "./common";
import { type Product, status, shelf, shelfTitles } from "./model";
import { motion } from "framer-motion";
const categoryOrder = (id: string) => {
  const index = ["cat0", "cat10", "cat5", "cat6", "cat7"].indexOf(id);
  return index < 0 ? 5 : index;
};
const filters = [
  "Все товары",
  "Могу купить сейчас",
  "Почти накопил",
  "Коплю на мечту",
  "Избранное",
  "Уже куплено",
  "Витрина месяца",
];
export function Shop() {
  const {
    db,
    s,
    wallet: w,
    orders,
    available,
    listed,
    show,
    send,
    product,
    present,
  } = useApp();
  const [q, query] = useState(""),
    [cat, category] = useState(""),
    [filter, choose] = useState(0),
    [sort, order] = useState("default");
  const owns = (p: Product) =>
    orders.some((o) => o.product === p.id && o.status !== "cancelled");
  const goods = available.filter(
    (p) =>
      (!cat || p.category === cat) &&
      p.name.toLowerCase().includes(q.trim().toLowerCase()) &&
      [
        true,
        p.price <= w.balance,
        p.price > w.balance && w.balance >= p.price * 0.7,
        p.id === w.goal,
        listed(p),
        owns(p),
        p.featured || p.season,
      ][filter],
  );
  if (sort !== "default")
    goods.sort((a, b) =>
      sort === "asc"
        ? a.price - b.price
        : sort === "desc"
          ? b.price - a.price
          : sort === "near"
            ? Math.max(0, a.price - w.balance) -
              Math.max(0, b.price - w.balance)
            : Number(b.featured) - Number(a.featured),
    );
  return (
    <>
      <Heading
        action={
          <button className="primary" onClick={() => show("cart")}>
            <ShoppingCart size={19} /> Корзина ·{" "}
            {available.filter((p) => listed(p, "cart")).length}
          </button>
        }
      >
        ЛогоМаркет
      </Heading>
      <div className="toolbar">
        <div className="search">
          <Search size={19} />
          <input
            placeholder="Найти награду"
            value={q}
            onChange={(e) => query(e.target.value)}
          />
        </div>
        <select
          aria-label="Категория"
          value={cat}
          onChange={(e) => category(e.target.value)}
        >
          <option value="">Все категории</option>
          {db.categories
            .toSorted((a, b) => categoryOrder(a.id) - categoryOrder(b.id))
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
        </select>
        <select
          aria-label="Сортировка"
          value={sort}
          onChange={(e) => order(e.target.value)}
        >
          <option value="default">Сначала выбор на занятии</option>
          <option value="asc">Сначала дешевле</option>
          <option value="desc">Сначала дороже</option>
          <option value="near">Ближе к цели</option>
        </select>
      </div>
      <div className="chips">
        {filters.map((f, i) => (
          <button
            key={i}
            className={filter === i ? "active" : ""}
            onClick={() => choose(i)}
          >
            {f}
          </button>
        ))}
      </div>
      <div className="products">
        {goods.map((p, index) => (
          <Fragment key={p.id}>
            {sort === "default" &&
              !cat &&
              (!index || shelf(goods[index - 1]) !== shelf(p)) && (
                <h3 className="shelfTitle">{shelfTitles[shelf(p)]}</h3>
              )}
            <article key={p.id} className="panel product">
              <div className={"productImage tone" + (index % 8)}>
                <Art id={p.image} size={135} />
                <button
                  className="round"
                  aria-label="Избранное"
                  onClick={() =>
                    send(
                      { op: "wish", id: p.id },
                      listed(p)
                        ? "Убрано из избранного"
                        : "Добавлено в избранное",
                    )
                  }
                >
                  <Heart
                    fill={listed(p) ? "#eb8678" : "none"}
                    color="#d76c60"
                  />
                </button>
                <button
                  className="round"
                  aria-label="Моя мечта"
                  onClick={() => show("goal", { id: p.id })}
                >
                  <Star fill={w.goal === p.id ? "#efbd4a" : "none"} />
                </button>
              </div>
              <h3>{p.name}</h3>
              <p>
                {p.description}
                {p.prize && " · Внутри — " + product(p.prize).name}
              </p>
              <div className="line">
                <Money n={p.price} />
                {owns(p) && (
                  <small>
                    <Check size={14} /> Куплено
                  </small>
                )}
              </div>
              <Progress n={w.balance} max={p.price} />
              <div className="row">
                <button
                  className="primary grow"
                  onClick={() =>
                    w.balance >= p.price
                      ? show("buy", { ids: [p.id] })
                      : show("goal", { id: p.id })
                  }
                >
                  {w.balance >= p.price ? "Купить" : "Копить"}
                </button>
                <button
                  className={listed(p, "cart") ? "active" : ""}
                  title="В корзину"
                  onClick={() =>
                    send(
                      { op: "cart", id: p.id },
                      listed(p, "cart")
                        ? "Убрано из корзины"
                        : "Добавлено в корзину",
                    )
                  }
                >
                  <ShoppingCart size={18} />
                </button>
                {!present && (
                  <button
                    title={"Подарить · " + s.name}
                    onClick={() => show("buy", { ids: [p.id], free: true })}
                  >
                    <Gift size={18} />
                  </button>
                )}
              </div>
            </article>
          </Fragment>
        ))}
      </div>
      {!goods.length && <Empty>По этим условиям наград пока нет</Empty>}
      <p>
        Привилегии сохраняют речевые цели занятия. Настоящие подарки выдаются по
        договорённости с родителями. Логокоины нельзя купить или обменять на
        деньги.
      </p>
    </>
  );
}
export function Dream({ home = false }: { home?: boolean }) {
  const { wallet: w, product, show, go, available } = useApp();
  const p = product(w.goal),
    n = w.separate ? w.savings : w.balance;
  return (
    <section className="panel dream">
      <div className="line">
        <StarTitle>Моя главная мечта</StarTitle>
        <button
          className="link"
          aria-label="Изменить мечту"
          onClick={() => go(home ? "save" : "market")}
        >
          <ChevronRight size={21} />
        </button>
      </div>
      {p ? (
        <>
          <button
            className="dreamArt"
            onClick={() => show("goal", { id: p.id })}
          >
            <Art id={p.image} size={145} />
            <i>✦</i>
            <i>✧</i>
            <i>✦</i>
          </button>
          <h3>{p.name}</h3>
          <div className="line">
            <Money n={n} />
            <span>из {p.price} LC</span>
          </div>
          <Bar n={n} max={p.price} />
          <small>
            {w.separate ? "В копилке · Баланс " + w.balance + " LC · " : ""}
            {n >= p.price
              ? "Ты накопил на свою мечту!"
              : "Осталось накопить " + (p.price - n) + " LC"}
          </small>
          {!home && (
            <div className="row">
              <button onClick={() => show("goal", { id: p.id })}>
                Настроить
              </button>
              {w.balance >= p.price && available.includes(p) && (
                <button
                  className="primary"
                  onClick={() => show("buy", { ids: [p.id] })}
                >
                  Купить
                </button>
              )}
            </div>
          )}
        </>
      ) : (
        <>
          <Empty art="stuff14">Выбери желанную награду в магазине</Empty>
          <button className="primary" onClick={() => go("market")}>
            Выбрать мечту <ArrowRight />
          </button>
        </>
      )}
    </section>
  );
}
export function Savings() {
  const { wallet: w, available, listed, show, go, send } = useApp();
  return (
    <>
      <Heading
        action={
          <button onClick={() => show("cart")}>
            <ShoppingCart /> Корзина
          </button>
        }
      >
        ЛогоКопилка
      </Heading>
      <div className="split">
        <Dream />
        <section className="panel stack">
          <Art id="tiles2" size={105} />
          <h3>Отдельная копилка</h3>
          <h1>{w.savings} LC</h1>
          <p>Доступно для покупок · {w.balance} LC</p>
          <div className="row">
            <button className="primary" onClick={() => show("save")}>
              <ArrowDownLeft /> Пополнить
            </button>
            <button onClick={() => show("take")}>
              <ArrowUpRight /> Вернуть на карту
            </button>
          </div>
        </section>
      </div>
      <Heading
        action={
          <button onClick={() => go("market")}>
            <Plus /> Добавить
          </button>
        }
      >
        Список желаний
      </Heading>
      {available
        .filter((p) => listed(p))
        .map((p) => (
          <div key={p.id} className="panel row">
            <Art id={p.image} size={66} />
            <b className="grow">{p.name}</b>
            <Money n={p.price} />
            <button onClick={() => show("goal", { id: p.id })}>
              <Star size={16} /> Мечта
            </button>
            <button
              aria-label="Убрать"
              onClick={() => send({ op: "wish", id: p.id })}
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
    </>
  );
}
export function ShopDialog() {
  const {
    wallet: w,
    pop,
    s,
    product,
    db,
    available,
    send,
    listed,
    show,
    hide,
    busy,
    orders,
    ops,
  } = useApp();
  const [separate, set] = useState(w?.separate || false);
  const target = db.students.find((t) => t.id === pop.student) || s;
  const p = product(pop.id!);
  const cart = pop.name === "cart",
    free = pop.free;
  const items = cart
    ? available.filter((i) => listed(i, "cart"))
    : (pop.ids || []).map(product);
  const total = free ? 0 : items.reduce((sum, i) => sum + i.price, 0);
  const box = items.find((i) => i.kind === "box");
  const [opening, open] = useState(false);
  if (pop.name === "prize") {
    const purchase = orders.find((o) => o.id === pop.id)!;
    return (
      <Modal title="Твой подарок">
        <div className="center stack">
          <div className="unbox">
            <Art id="stuff15" cls="base" size={165} />
            <Art id="stuff15" size={165} cls="lid" />
            <Art id={purchase.image} size={150} />
            {[1, 2, 3, 4, 5].map((i) => (
              <i
                key={i}
                className="spark"
                style={{
                  left: i * 25 - 30 + "%",
                  top: (i % 2) * 37 + 12 + "%",
                }}
              >
                ✦
              </i>
            ))}
          </div>
          <h2>{purchase.name}</h2>
          <button
            onClick={() =>
              show("receipt", {
                id: ops.find((o) => o.purchase === pop.id)?.id,
              })
            }
          >
            Квитанция
          </button>
        </div>
      </Modal>
    );
  }
  if (pop.name === "goal")
    return (
      <Modal title="Моя главная мечта">
        <div className="center stack">
          <Art id={p.image} size={110} />
          <h3>{p.name}</h3>
          <Money n={p.price} />
          <select
            value={String(separate)}
            onChange={(e) => set(e.target.value === "true")}
          >
            <option value="false">
              По доступному балансу · {w.balance} LC
            </option>
            <option value="true">Отдельная копилка · {w.savings} LC</option>
          </select>
          <button
            className="primary"
            onClick={() => send({ op: "goal", id: p.id, separate })}
          >
            Закрепить мечту
          </button>
          {w.goal === p.id && (
            <button onClick={() => send({ op: "goal" })}>Открепить</button>
          )}
        </div>
      </Modal>
    );
  if (["save", "take"].includes(pop.name)) {
    const max = pop.name === "save" ? w.balance : w.savings;
    return (
      <Modal
        title={pop.name === "save" ? "Перевод в копилку" : "Перевод на карту"}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send({
              op: pop.name,
              amount: Number(new FormData(e.currentTarget).get("sum")),
            });
          }}
        >
          <label>
            Сумма · доступно {max} LC
            <input type="number" min={1} max={max} name="sum" required />
          </label>
          <button className="primary" disabled={!max}>
            Перевести
          </button>
        </form>
      </Modal>
    );
  }
  return (
    <Modal
      title={
        cart
          ? "Планируемые покупки"
          : free
            ? "Подарить · " + target.name
            : "Подтверждение покупки"
      }
    >
      {!items.length ? (
        <Empty art="tiles6">Корзина пока пуста</Empty>
      ) : (
        <div className="stack">
          {items.map((i) => (
            <div key={i.id} className="row">
              <Art id={i.image} size={56} />
              <b className="grow">
                {i.name}
                {i.prize && <small>Внутри · {product(i.prize).name}</small>}
              </b>
              <Money n={free ? 0 : i.price} />
              {cart && (
                <button
                  aria-label="Убрать"
                  onClick={() => send({ op: "cart", id: i.id })}
                >
                  <Trash2 size={18} />
                </button>
              )}
            </div>
          ))}
          {items.some((i) => i.category === "cat7") && (
            <p>Только по договорённости с родителями</p>
          )}
          {free ? (
            <p>Логокоины не спишутся</p>
          ) : (
            <>
              <hr />
              <b>Итого · {total} LC</b>
              <div>Доступно · {w.balance} LC</div>
              <div>После покупки · {Math.max(0, w.balance - total)} LC</div>
              <div>Осталось накопить · {Math.max(0, total - w.balance)} LC</div>
            </>
          )}
          <motion.button
            className="primary"
            animate={opening ? { scale: [1, 0.92, 1] } : {}}
            disabled={busy || opening || (!free && total > w.balance)}
            onClick={async () => {
              const ids = items.map((i) => i.id);
              if (cart) {
                show("buy", { ids });
                return;
              }
              open(true);
              const result = await send(
                { op: free ? "gift" : "buy", data: ids, student: target.id },
                free ? "Подарок отправлен" : "Покупка совершена!",
              );
              open(false);
              if (result && target.id === s?.id) {
                const latest = result.operations
                  .filter((o) => o.student === s.id)
                  .sort((a, b) => b.seq - a.seq)[0];
                if (box)
                  show("prize", {
                    id: result.purchases.find(
                      (o) =>
                        o.product === box.id &&
                        !orders.some((r) => r.id === o.id),
                    )!.id,
                  });
                else
                  show("receipt", {
                    id: latest.id,
                    ids: result.operations
                      .filter(
                        (o) =>
                          o.student === s.id && o.seq > latest.seq - ids.length,
                      )
                      .map((o) => o.id),
                  });
              } else if (result) hide();
            }}
          >
            {cart
              ? "Перейти к покупке"
              : free
                ? "Подарить бесплатно"
                : "Подтвердить · " + total + " LC"}
          </motion.button>
        </div>
      )}
    </Modal>
  );
}
export function Orders() {
  const { orders, show, ops, present, send, s } = useApp();
  return (
    <>
      <Heading>Мои покупки</Heading>
      <div className="grid">
        {orders.map((o) => (
          <div
            key={o.id}
            className={"panel stack " + (o.kind === "coupon" ? "ticket" : "")}
          >
            <div className="line">
              <Art id={o.image} size={70} />
              <span className="tag">{status[o.status]}</span>
            </div>
            <h3>{o.name}</h3>
            <b>
              {s.name} · {shortDate(o.created)} · {o.price} LC
            </b>
            <small>№ {o.id}</small>
            <div className="row">
              <button
                onClick={() =>
                  show("receipt", {
                    id: ops.find(
                      (r) => r.purchase === o.id && r.kind !== "refund",
                    )?.id,
                  })
                }
              >
                Квитанция
              </button>
              {o.status === "ready" && gameTicket(o) && (
                <button
                  className="primary"
                  onClick={() => show("launch", { id: o.id })}
                >
                  Сыграть
                </button>
              )}
              {!present && (
                <>
                  {o.status === "ready" && !gameTicket(o) && (
                    <button
                      className="primary"
                      onClick={() => show("use", { id: o.id })}
                    >
                      Активировать
                    </button>
                  )}
                  {o.status === "pending" && (
                    <button onClick={() => send({ op: "deliver", id: o.id })}>
                      Выдать
                    </button>
                  )}
                  {["ready", "pending", "bought"].includes(o.status) && (
                    <button onClick={() => show("refund", { id: o.id })}>
                      Вернуть
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        ))}
      </div>
      {!orders.length && (
        <Empty art="tiles6">Здесь появятся твои покупки и купоны</Empty>
      )}
    </>
  );
}

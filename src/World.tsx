import { useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Camera,
  Heart,
  Star,
  Plus,
  ChevronRight,
  House as HouseIcon,
  Gamepad2,
} from "lucide-react";
import {
  Art,
  Avatar,
  Empty,
  useApp,
  Heading,
  Modal,
  Bar,
  shortDate,
  path,
  level,
  Picture,
  uid,
} from "./common";
import {
  colors,
  interiors,
  levels,
  thresholds,
  studio,
  stickerLabel,
} from "./model";
import { Dream } from "./Shop";
import { Count, pages, routes } from "./common";
export function Home() {
  const { s, wallet, count, go, show, present, db, inv, awards } = useApp();
  const older = studio(s);
  const l = level(count),
    pet = db.pets.find((p) => p.id === s.favorite);
  const bg =
    s.style.background === "studio"
      ? "hero1"
      : s.style.background === "meadow"
        ? "hero0"
        : inv.find((i) => i.product === s.style.background)?.goods.image;
  return (
    <>
      <section
        className={older ? "hero studio" : "hero"}
        style={{ backgroundColor: s.color }}
      >
        <div
          className="landscape"
          style={{
            backgroundImage:
              'url("' + path(bg || (older ? "hero1" : "hero0")) + '")',
          }}
        />
        <div className="heroData">
          <button className="level" onClick={() => go("awards")}>
            <Star fill="#ffca55" color="#e49a24" size={17} /> Уровень {l + 1} ·{" "}
            {levels[l]}
          </button>
          <h1 className={s.name.length > 11 ? "longName" : ""}>
            Привет, {s.name}!{" "}
            <span>
              ✦<i>✦</i>
            </span>
          </h1>
          <div className="stats" data-wallet>
            {["Логокоины", "Наклейки"].map((t, i) => (
              <button key={i} onClick={() => go(i ? "album" : "bank")}>
                <Art id={i ? "tiles9" : "tiles8"} size={49} />
                <span>
                  <b>
                    <Count n={i ? count : wallet.balance} />
                    {!i && " LC"}
                  </b>
                  <small>{t}</small>
                </span>
              </button>
            ))}
          </div>
          {!present ? (
            <button className="primary earn" onClick={() => show("credit")}>
              <Plus size={21} /> Начислить
            </button>
          ) : (
            <button className="primary earn" onClick={() => go("market")}>
              В магазин <ChevronRight />
            </button>
          )}
        </div>
      </section>
      <div className="world">
        <div>
          <Heading>Мой мир</Heading>
          <div className="apps">
            {pages.map((t, i) => (
              <motion.button
                aria-label={t}
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.97 }}
                className={"tile tone" + i}
                key={t}
                onClick={() => go(routes[i])}
              >
                <Art id={i === 3 ? "tiles9" : "tiles" + i} size={105} />
                <strong>{t}</strong>
              </motion.button>
            ))}
          </div>
        </div>
        <Dream home />
      </div>
      <div className="split below">
        <button className="panel line" onClick={() => go("pets")}>
          <Art
            id={inv.find((i) => i.id === pet?.id)?.goods.image || "pets1"}
            size={83}
          />
          <span className="grow">
            <small>Любимый питомец</small>
            <h3>{pet?.nickname || "Выбрать друга"}</h3>
          </span>
          <ChevronRight />
        </button>
        <button className="panel line" onClick={() => go("awards")}>
          <span>Последние достижения</span>
          <span className="row">
            {awards.slice(0, 3).map((a) => (
              <Art
                key={a.medal}
                id={db.medals.find((m) => m.id === a.medal)!.image}
              />
            ))}
          </span>
          <ChevronRight />
        </button>
      </div>
      {db.events.some((e) => e.id === "wheel" && e.active) && (
        <button className="panel row" onClick={() => show("wheel")}>
          <Art id="tiles12" />
          Колесо подарков · Бесплатно
        </button>
      )}
    </>
  );
}
export function Album() {
  const { count, show, present, stickers } = useApp();
  const l = level(count);
  const [selected, select] = useState<number>();
  const last = Math.max(0, Math.ceil(count / 30) - 1);
  const page = Math.min(last, selected ?? last);
  const first = page * 30;
  return (
    <>
      <Heading
        action={
          !present && (
            <div className="row">
              <button onClick={() => show("setStickers")}>
                Указать общее число
              </button>
              <button className="primary" onClick={() => show("sticker")}>
                <Plus /> Добавить наклейки
              </button>
            </div>
          )
        }
      >
        Мои наклейки
      </Heading>
      <section className="panel paper stack">
        <div className="line">
          <h2>{stickerLabel(count)}</h2>
          <b>
            Уровень {l + 1} · {levels[l]}
          </b>
        </div>
        <div
          className="stickers"
          aria-label="Одна звёздочка за каждую наклейку"
        >
          {Array.from({ length: 30 }, (_, i) =>
            first + i < count ? (
              <motion.div
                key={first + i}
                initial={{ opacity: 0, scale: 1.35, rotate: 12 }}
                animate={{ opacity: 1, scale: 1, rotate: ((i % 3) - 1) * 6 }}
              >
                <Art id="tiles9" size="100%" />
              </motion.div>
            ) : (
              <Star key={"empty" + i} strokeWidth={1.2} aria-hidden />
            ),
          )}
        </div>
        {last > 0 && (
          <div className="line">
            <button disabled={page === 0} onClick={() => select(page - 1)}>
              Назад
            </button>
            <b>
              {first + 1}–{Math.min(count, first + 30)} из {count}
            </b>
            <button disabled={page === last} onClick={() => select(page + 1)}>
              Дальше
            </button>
          </div>
        )}
        {l < 5 && (
          <div>
            <Bar n={count} max={thresholds[l + 1]} />
            <small>
              До следующего уровня · {stickerLabel(thresholds[l + 1] - count)}
            </small>
          </div>
        )}
      </section>
      {!present && (
        <>
          <Heading>Последние изменения</Heading>
          {[...stickers]
            .sort((a, b) => b.created.localeCompare(a.created))
            .slice(0, 10)
            .map((row) => (
              <div key={row.id} className="panel line">
                <span>{shortDate(row.created)}</span>
                <b>
                  {row.amount > 0 ? "+" : ""}
                  {row.amount}
                </b>
              </div>
            ))}
        </>
      )}
    </>
  );
}
export function Awards() {
  const { db, count, awards, mine, present, show } = useApp();
  const l = level(count);
  const log = [
    ...mine(db.diary),
    ...awards.map((a) => ({
      created: a.created,
      body: "Медаль «" + db.medals.find((m) => m.id === a.medal)?.name + "»",
    })),
    ...mine(db.purchases)
      .filter((p) => p.kind === "pet")
      .map((p) => ({ created: p.created, body: "Новый друг · " + p.name })),
  ];
  return (
    <>
      <Heading>Достижения</Heading>
      <div className="panel">
        <h3>
          Уровень {l + 1} · {levels[l]}
        </h3>
        <Bar n={count} max={thresholds[l + 1] || 100} />
        <small>
          {stickerLabel(count)}{" "}
          {l < 5 ? "· следующий уровень от " + thresholds[l + 1] : ""}
        </small>
      </div>
      <div className="products">
        {db.medals.map((m, i) => {
          const won = awards.find((a) => a.medal === m.id);
          return (
            <div key={m.id} className="panel stack center">
              <Art cls={won ? "" : "locked"} id={m.image} size={94} />
              <b>{m.name}</b>
              <small>
                {won
                  ? shortDate(won.created)
                  : [
                      "Первая наклейка",
                      "10 наклеек",
                      "30 наклеек",
                      "Купи награду",
                      "Заведи друга",
                      "Укрась комнату",
                      "Накопи на мечту",
                      "От логопеда",
                      "От логопеда",
                      "100 наклеек",
                    ][i] || "От логопеда"}
              </small>
              {!won && !present && (
                <button onClick={() => show("award", { id: m.id })}>
                  Наградить
                </button>
              )}
            </div>
          );
        })}
      </div>
      <Heading
        action={
          !present && (
            <button onClick={() => show("diary")}>
              <Plus /> Запись
            </button>
          )
        }
      >
        Дневник маленьких побед
      </Heading>
      {log
        .sort((a, b) => b.created.localeCompare(a.created))
        .map((r, i) => (
          <div key={i} className="panel row">
            <Art id="tiles15" size={34} />
            <b className="grow">{r.body}</b>
            <small>{shortDate(r.created)}</small>
          </div>
        ))}
    </>
  );
}
function NoItems({ text }: { text: string }) {
  const { go } = useApp();
  return (
    <Empty>
      {text}
      <br />
      <button className="primary" onClick={() => go("market")}>
        В магазин
      </button>
    </Empty>
  );
}
function Friend({ id }: { id: string }) {
  const { db, inv } = useApp();
  const pet = db.pets.find((p) => p.id === id)!;
  return (
    <div className="friend">
      <Art id={inv.find((i) => i.id === id)!.goods.image} size="100%" />
      <span className={"eyes " + inv.find((a) => a.id === id)!.product}>
        <i />
        <i />
      </span>
      {pet.accessories.map((key) => {
        const i = inv.find((a) => a.product === key);
        return i && <Art key={key} id={i.goods.image} cls={"costume " + key} />;
      })}
    </div>
  );
}
export function Pets() {
  const [game, play] = useState(-1);
  const spots = [
    [14, 13],
    [71, 57],
    [68, 14],
    [9, 60],
    [42, 8],
  ];
  const { s, db, inv, show, go, send, sound, toast } = useApp();
  const [chosen, pick] = useState(s.favorite),
    [jump, react] = useState(0);
  const scene = useRef<HTMLDivElement>(null);
  const pets = inv.filter((i) => i.goods.kind === "pet"),
    id = pets.find((i) => i.id === chosen)?.id || pets[0]?.id;
  const pet = db.pets.find((p) => p.id === id);
  if (!pet)
    return (
      <>
        <Heading>ЛогоПитомцы</Heading>
        <NoItems text="Выбери первого друга" />
      </>
    );
  async function photo() {
    const root = scene.current!,
      box = root.getBoundingClientRect();
    const canvas = document.createElement("canvas"),
      ctx = canvas.getContext("2d")!;
    canvas.width = 1000;
    canvas.height = (1000 * box.height) / box.width;
    const ratio = 1000 / box.width;
    for (const img of root.querySelectorAll("img")) {
      await img.decode();
      const rect = img.getBoundingClientRect();
      ctx.drawImage(
        img,
        (rect.x - box.x) * ratio,
        (rect.y - box.y) * ratio,
        rect.width * ratio,
        rect.height * ratio,
      );
    }
    const a = document.createElement("a");
    a.href = canvas.toDataURL();
    a.download = "Мой друг.png";
    a.click();
  }
  return (
    <>
      <Heading
        action={
          <button onClick={() => go("house")}>
            <HouseIcon /> В комнату
          </button>
        }
      >
        ЛогоПитомцы
      </Heading>
      <div className="scroll">
        {pets.map((i) => (
          <button
            key={i.id}
            className={i.id === id ? "active" : ""}
            onClick={() => pick(i.id)}
          >
            <Art id={i.goods.image} />
            {db.pets.find((p) => p.id === i.id)?.nickname}
          </button>
        ))}
      </div>
      <div className="split">
        <div className="scene" ref={scene}>
          <img
            src={path("rooms" + (s.interior === 4 ? 5 : s.interior))}
            alt="Домик"
          />
          <motion.button
            key={jump}
            className="pet"
            aria-label="Погладить"
            animate={{ y: jump ? [0, -42, 0, -12, 0] : 0 }}
            onClick={() => {
              sound("pet");
              react(jump + 1);
            }}
          >
            <Friend id={id} />
            {!!jump && (
              <motion.span
                animate={{ y: -55, opacity: 0 }}
                transition={{ duration: 1.1 }}
              >
                <Heart fill="#ee8883" />
              </motion.span>
            )}
          </motion.button>
          {game >= 0 && (
            <motion.button
              key={"catch" + game}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              aria-label="Поймать звёздочку"
              style={{
                left: spots[game][0] + "%",
                top: spots[game][1] + "%",
                width: "14%",
              }}
              onClick={() => {
                react(jump + 1);
                sound("pet");
                if (game === 4) {
                  play(-1);
                  toast("Все пять звёздочек собраны!");
                } else play(game + 1);
              }}
            >
              <Art id="tiles9" size="100%" />
            </motion.button>
          )}
        </div>
        <div className="panel stack">
          <h2>{pet.nickname}</h2>
          {game >= 0 && <p>Поймай звёздочки вместе с питомцем · {game} из 5</p>}
          <div className="row">
            <button
              onClick={() => {
                react(jump + 1);
                sound("pet");
              }}
            >
              <Heart /> Погладить
            </button>
            <button
              onClick={() => {
                play(game < 0 ? 0 : -1);
              }}
            >
              <Gamepad2 /> {game < 0 ? "Поиграть" : "Закончить игру"}
            </button>
          </div>
          <button onClick={() => show("pet", { id })}>Имя и гардероб</button>
          <button
            onClick={() => send({ op: "favorite", id })}
            disabled={id === s.favorite}
          >
            <Star />
            {id === s.favorite ? "Любимый питомец" : "Сделать любимым"}
          </button>
          <button
            onClick={() =>
              photo().catch(() => toast("Не удалось сделать фото"))
            }
          >
            <Camera /> Сделать фото
          </button>
        </div>
      </div>
    </>
  );
}
export function House() {
  const { s, db, inv, send } = useApp();
  const [id, pick] = useState("");
  const choices = inv.filter((i) =>
    ["pet", "toy", "furniture"].includes(i.goods.kind),
  );
  const here = choices.filter((i) => db.room.some((r) => r.id === i.id));
  return (
    <>
      <Heading
        action={
          <select
            value={s.interior === 4 ? 5 : s.interior}
            onChange={(e) =>
              send({ op: "interior", amount: Number(e.target.value) })
            }
          >
            {interiors.map(
              (name, i) =>
                i !== 4 && (
                  <option value={i} key={i}>
                    {name}
                  </option>
                ),
            )}
          </select>
        }
      >
        ЛогоДом
      </Heading>
      <div className="house">
        <div
          className="scene"
          onClick={(e) => {
            if (!id) return;
            const b = e.currentTarget.getBoundingClientRect();
            send({
              op: "place",
              id,
              data: {
                x: Math.min(
                  90,
                  Math.max(10, (100 * (e.clientX - b.x)) / b.width),
                ),
                y: Math.min(
                  85,
                  Math.max(15, (100 * (e.clientY - b.y)) / b.height),
                ),
              },
            });
            pick("");
          }}
        >
          <img
            src={path("rooms" + (s.interior === 4 ? 5 : s.interior))}
            alt={interiors[s.interior]}
          />
          {here
            .sort(
              (a, b) =>
                db.room.find((r) => r.id === a.id)!.y -
                db.room.find((r) => r.id === b.id)!.y,
            )
            .map((i) => {
              const pos = db.room.find((r) => r.id === i.id)!;
              return (
                <button
                  className={"placed " + (id === i.id ? "picked" : "")}
                  style={{ left: pos.x + "%", top: pos.y + "%" }}
                  key={i.id}
                  onClick={(e) => {
                    if (!id) {
                      e.stopPropagation();
                      pick(i.id);
                    }
                  }}
                >
                  {i.goods.kind === "pet" ? (
                    <Friend id={i.id} />
                  ) : (
                    <Art size="100%" id={i.goods.image} />
                  )}
                </button>
              );
            })}
        </div>
        <section className="panel">
          <h3>Инвентарь</h3>
          <p>
            {id
              ? "Нажми на место в комнате"
              : "Выбери предмет или питомца, а затем место в комнате"}
          </p>
          <div className="row">
            {choices.map((i) => (
              <button
                title={i.goods.name}
                className={id === i.id ? "active" : ""}
                onClick={() => pick(id === i.id ? "" : i.id)}
                key={i.id}
              >
                <Art id={i.goods.image} />
              </button>
            ))}
          </div>
          {here.some((i) => i.id === id) && (
            <button
              onClick={() => {
                send({ op: "remove", id });
                pick("");
              }}
            >
              Убрать в инвентарь
            </button>
          )}
          {!choices.length && <NoItems text="Здесь будет мебель и питомцы" />}
        </section>
      </div>
    </>
  );
}
export function WorldDialog() {
  const { show, hide, pop, s, db, inv, send, busy } = useApp();
  const pet = db.pets.find((p) => p.id === pop.id);
  const [wear, dress] = useState(pet?.accessories || []);
  const [avatar, select] = useState(s?.avatar),
    [color, tint] = useState(s?.color),
    [style, custom] = useState(s?.style || {});
  const [image, change] = useState("tiles15");
  const [angle, spin] = useState(0);
  if (pop.name === "wheel")
    return (
      <Modal title="Колесо подарков">
        <div className="stack center">
          <div className="pointer">▼</div>
          <motion.div
            animate={{ rotate: angle }}
            transition={{ duration: 2 }}
            className="wheel"
          >
            {[1, 2, 3, 4, 5].map((n, i) => (
              <b
                key={i}
                style={{
                  transform: "rotate(" + i * 72 + "deg) translateY(-78px)",
                }}
              >
                {n} LC
              </b>
            ))}
          </motion.div>
          <p>Бесплатный подарок от логопеда</p>
          <button
            disabled={!!angle}
            className="primary"
            onClick={() => {
              const i = Math.floor(Math.random() * 5);
              spin(1440 - i * 72);
              setTimeout(
                () =>
                  send(
                    { op: "wheel", amount: i + 1 },
                    "Подарок · " + (i + 1) + " LC",
                  ),
                2100,
              );
            }}
          >
            Крутить
          </button>
        </div>
      </Modal>
    );
  if (pet && pop.name === "pet")
    return (
      <Modal title="Имя и гардероб">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send({
              op: "pet",
              id: pet.id,
              title: new FormData(e.currentTarget).get("name"),
              data: wear,
            });
          }}
        >
          <input
            name="name"
            required
            maxLength={24}
            defaultValue={pet.nickname}
          />
          <div className="row">
            {inv
              .filter((i) => ["wear", "toy"].includes(i.goods.kind))
              .map((i) => (
                <button
                  key={i.id}
                  type="button"
                  className={wear.includes(i.product) ? "active" : ""}
                  onClick={() =>
                    dress(
                      wear.includes(i.product)
                        ? wear.filter((w) => w !== i.product)
                        : [...wear, i.product],
                    )
                  }
                >
                  <Art id={i.goods.image} />
                </button>
              ))}
          </div>
          <p>Новые аксессуары и игрушки есть в магазине</p>
          <button className="primary">Сохранить</button>
        </form>
      </Modal>
    );
  if (pop.name === "avatar")
    return (
      <Modal title="Мой персонаж">
        <div className="stack">
          <Avatar s={{ ...s, style, avatar, color }} size={122} />
          <div className="row">
            {[
              "tiles10",
              "tiles11",
              "pets0",
              "pets1",
              "pets5",
              ...inv
                .filter((i) => i.goods.kind === "avatar")
                .map((i) => i.goods.image),
            ].map((im, i) => (
              <button key={i} onClick={() => select(im)}>
                <Art id={im} />
              </button>
            ))}
          </div>
          <div className="row">
            {colors.map((c) => (
              <button
                key={c}
                className="round"
                aria-label="Цвет"
                style={{ background: c }}
                onClick={() => tint(c)}
              />
            ))}
          </div>
          {Object.entries({
            hair: ["Причёска", "Обычная", "Боковой пробор", "Светлые волосы"],
            coat: [
              "Одежда",
              "Как на аватаре",
              "Синий свитер",
              "Красный свитер",
            ],
            hat: ["Аксессуар", "Без аксессуара", "Бантик", "Шляпка"],
            background: [
              "Фон кабинета",
              "По настройкам профиля",
              "Солнечный луг",
              "Творческая студия",
              ...inv
                .filter((i) => i.goods.kind === "background")
                .map((i) => i.goods.name),
            ],
          }).map(([key, [name, ...list]]) => {
            const values: Record<string, string[]> = {
              hair: ["", "1", "2"],
              coat: ["", "#6997c8", "#cf6558"],
              hat: ["", "extra0", "extra2"],
              background: [
                "",
                "meadow",
                "studio",
                ...inv
                  .filter((i) => i.goods.kind === "background")
                  .map((i) => i.product),
              ],
            };
            return (
              <label key={key}>
                {name}
                <select
                  value={style[key] || ""}
                  onChange={(e) => custom({ ...style, [key]: e.target.value })}
                >
                  {list.map((v, i) => (
                    <option key={i} value={values[key][i]}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
            );
          })}
          <button
            className="primary"
            onClick={() =>
              send({ op: "avatar", image: avatar, color, data: style })
            }
          >
            Сохранить
          </button>
        </div>
      </Modal>
    );
  const titles: Record<string, string> = {
    medal: "Новое достижение",
    diary: "Запись о победе",
    category: "Новая категория",
    award: "Выдать медаль?",
  };
  return (
    <Modal title={titles[pop.name]}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          send({
            op: pop.name,
            id: pop.id || uid(),
            amount: Number(f.get("amount")),
            title: f.get("title"),
            image,
          });
        }}
      >
        {pop.name === "award" ? (
          <h3>{db.medals.find((m) => m.id === pop.id)?.name}</h3>
        ) : (
          <input
            required
            name="title"
            placeholder={
              pop.name === "diary" ? "Сегодня получилось…" : "Название"
            }
            maxLength={200}
          />
        )}
        {pop.name === "medal" && <Picture value={image} change={change} />}
        <button className="primary" disabled={busy}>
          {pop.name === "award" ? "Наградить" : "Сохранить"}
        </button>
      </form>
    </Modal>
  );
}

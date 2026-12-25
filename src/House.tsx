import { useRef, useState, type PointerEvent } from "react";
import {
  Armchair,
  ArrowLeft,
  BedDouble,
  Check,
  ChefHat,
  House as HouseIcon,
  Minus,
  Paintbrush,
  PawPrint,
  Plus,
  RotateCcw,
  Store,
  ToyBrick,
  X,
} from "lucide-react";
import { Art, Heading, path, useApp, type Context } from "./common";
import { interiors } from "./model";
import { Friend } from "./World";
import "./house.css";

const themes = ["Солнечный коттедж", "Дом у моря", "Лесное шале"];
// Coordinates refer to the open areas in the three 1536 × 1024 cutaways.
const rooms = [
  { id: 1, title: "Спальня", icon: BedDouble, x: 116, y: 205, w: 628, h: 328 },
  { id: 2, title: "Игровая", icon: ToyBrick, x: 776, y: 205, w: 629, h: 328 },
  { id: 3, title: "Кухня", icon: ChefHat, x: 116, y: 562, w: 628, h: 384 },
  { id: 4, title: "Гостиная", icon: Armchair, x: 776, y: 562, w: 629, h: 384 },
];
const single = {
  id: 0,
  title: "Моя комната",
  icon: HouseIcon,
  x: 0,
  y: 0,
  w: 1536,
  h: 1024,
};
const locations = [single, ...rooms];
type Item = Context["inv"][number];
type Spot = typeof single;
const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const baseWidth = (i: Item, zone: number) =>
  zone === 0
    ? 20
    : i.goods.kind === "pet"
      ? 23
      : i.goods.kind === "toy"
        ? 14
        : ["decor0", "decor1", "decor4"].includes(i.product)
          ? 31
          : 22;
const minScale = 50;
const maxScale = 160;
// x and y describe the original-size centre. Resize from the floor up,
// keeping the anchor intact when a wall temporarily limits the position.
function geometry(item: Item, room: Spot, scale: number) {
  const width = baseWidth(item, room.id);
  const baseHalfHeight = (width * room.w) / (2 * room.h);
  const dx = (width * scale) / 200;
  const dy = (baseHalfHeight * scale) / 100;
  return { dx, dy, rise: dy - baseHalfHeight };
}
const roomBounds = (room: Spot) => ({
  left: (room.x / 1536) * 100 + "%",
  top: (room.y / 1024) * 100 + "%",
  width: (room.w / 1536) * 100 + "%",
  height: (room.h / 1024) * 100 + "%",
});

function Design({
  close,
  original,
}: {
  close: () => void;
  original: () => void;
}) {
  const { s, send, busy } = useApp();
  const [style, pick] = useState(s.house_style ?? 0);
  const [title, name] = useState(s.house_name || "Мой дом");
  const edit = s.house_style != null;
  return (
    <>
      <Heading
        action={
          edit ? (
            <button onClick={close}>
              <ArrowLeft /> Вернуться в дом
            </button>
          ) : (
            <button onClick={original}>
              <Armchair /> Моя комната
            </button>
          )
        }
      >
        {edit ? "Настроить дом" : "ЛогоДом"}
      </Heading>
      <div className="house layoutHouse">
        <div className="blueprint">
          <img
            src={path("house" + style)}
            alt={themes[style] + " · два этажа и четыре комнаты"}
          />
        </div>
        <form
          className="panel house-form"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!title.trim()) return;
            if (
              await send(
                { op: "house", amount: style, title: title.trim() },
                edit ? "Дом обновлён" : "С новосельем!",
              )
            )
              close();
          }}
        >
          <h3>{edit ? "Стиль дома" : "Создай свой дом"}</h3>
          {!edit && (
            <p>
              Выбери стиль и придумай название. В четырёх комнатах можно
              поселить друзей и расставить мебель.
            </p>
          )}
          <div className="swatches">
            {themes.map((label, i) => (
              <button
                type="button"
                aria-pressed={i === style}
                key={i}
                onClick={() => pick(i)}
              >
                <img src={path("house" + i)} alt="" />
                <span>{label}</span>
                {style === i && <Check size={18} />}
              </button>
            ))}
          </div>
          <label>
            Название дома
            <input
              name="house_name"
              value={title}
              onChange={(e) => name(e.target.value)}
              placeholder="Например, Солнечная дача"
              required
              maxLength={32}
            />
          </label>
          <button className="primary" disabled={busy || !title.trim()}>
            <HouseIcon />
            {edit ? "Сохранить изменения" : "Создать дом"}
          </button>
          <small>
            {edit
              ? "Все жители и мебель останутся на своих местах."
              : "Бесплатно · Стиль можно поменять в любой момент"}
          </small>
        </form>
      </div>
    </>
  );
}

function Piece({ item }: { item: Item }) {
  return item.goods.kind === "pet" ? (
    <Friend id={item.id} />
  ) : (
    <Art size="100%" id={item.goods.image} />
  );
}

export function House() {
  const { s, db, inv, send, busy, go } = useApp();
  const exists = s.house_style != null;
  // null is the full house, 0 the original standalone scene.
  const [zone, zoom] = useState<number | null>(null);
  const [editing, edit] = useState(false);
  const [selection, pick] = useState("");
  const [draft, setDraft] = useState<{ id: string; scale: number } | null>(
    null,
  );
  const [filter, tab] = useState("all");
  const drag = useRef<{
    id: string;
    x: number;
    y: number;
    moved: boolean;
  } | null>(null);
  const board = useRef<HTMLDivElement>(null);
  const [ghost, preview] = useState<{
    item: Item;
    left: number;
    top: number;
    width: number;
  } | null>(null);
  const old = zone === 0;
  const zoomed = zone != null;
  const interior = s.interior === 4 ? 5 : s.interior;
  const choices = inv.filter((i) =>
    ["pet", "toy", "furniture"].includes(i.goods.kind),
  );
  const spots = new Map(db.room.map((r) => [r.id, r]));
  const pets = new Map(db.pets.map((p) => [p.id, p.nickname]));
  const label = (i: Item) => pets.get(i.id) || i.goods.name;
  const selected = choices.find((i) => i.id === selection);
  const scaleOf = (item: Item) =>
    draft?.id === item.id ? draft.scale : (item.scale_pct ?? 100);
  const scale = selected ? scaleOf(selected) : 100;
  async function resize(value: number) {
    if (!selected || busy) return;
    const id = selected.id;
    const next = clamp(value, minScale, maxScale);
    if (next !== selected.scale_pct) {
      setDraft({ id, scale: next });
      await send({ op: "resize", id, amount: next }, "");
    }
    setDraft(null);
  }
  const inHouse = choices.filter(
    (i) => i.goods.kind === "pet" && !!spots.get(i.id)?.zone,
  );
  const visible = zoomed ? [locations[zone]] : rooms;
  const filtered = choices.filter(
    (i) =>
      filter === "all" ||
      (filter === "pet" ? i.goods.kind === "pet" : i.goods.kind !== "pet"),
  );
  const design = editing || (!exists && !old);
  function overview() {
    edit(false);
    zoom(null);
  }
  function resetPick() {
    pick("");
    setDraft(null);
    preview(null);
    drag.current = null;
  }
  if (design) return <Design close={overview} original={() => zoom(0)} />;
  const crop = zoomed ? locations[zone] : single;
  const background = path(
    old
      ? "rooms" + interior
      : zoomed
        ? "zoom" + s.house_style + zone
        : "house" + s.house_style,
  );
  async function put(
    item: Item,
    room: Spot,
    node: HTMLElement,
    clientX: number,
    clientY: number,
  ) {
    const rect = node.getBoundingClientRect();
    const { dx, dy, rise } = geometry(item, room, scaleOf(item));
    const x = clamp((100 * (clientX - rect.x)) / rect.width, dx, 100 - dx);
    const y = clamp(
      clamp((100 * (clientY - rect.y)) / rect.height, dy, 100 - dy) + rise,
      0,
      100,
    );
    const ok = await send(
      { op: "place", id: item.id, data: { x, y, zone: room.id } },
      label(item) + " · " + room.title,
    );
    if (ok) resetPick();
  }
  function start(e: PointerEvent<HTMLButtonElement>, i: Item) {
    if (busy || !e.isPrimary || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: i.id, x: e.clientX, y: e.clientY, moved: false };
  }
  function move(e: PointerEvent<HTMLButtonElement>, i: Item) {
    const d = drag.current;
    if (
      !d ||
      d.id !== i.id ||
      (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6)
    )
      return;
    d.moved = true;
    preview({
      item: i,
      left: e.clientX,
      top: e.clientY,
      width: e.currentTarget.clientWidth,
    });
  }
  function end(e: PointerEvent<HTMLButtonElement>, i: Item) {
    const d = drag.current;
    if (!d || d.id !== i.id) return;
    preview(null);
    if (d.moved) {
      const hit = Array.from(
        board.current!.querySelectorAll<HTMLButtonElement>("[data-zone]"),
      ).find((el) => {
        const b = el.getBoundingClientRect();
        return (
          e.clientX >= b.x &&
          e.clientX <= b.right &&
          e.clientY >= b.y &&
          e.clientY <= b.bottom
        );
      });
      if (hit)
        void put(
          i,
          locations[Number(hit.dataset.zone)],
          hit,
          e.clientX,
          e.clientY,
        );
    }
  }
  return (
    <>
      <Heading
        action={
          <div className="row">
            {old ? (
              <button onClick={overview}>
                <HouseIcon />
                {exists ? "Весь дом" : "Создать дом"}
              </button>
            ) : (
              <>
                <button onClick={() => zoom(0)}>
                  <Armchair /> Моя комната
                </button>
                <button
                  onClick={() => {
                    resetPick();
                    edit(true);
                  }}
                >
                  <Paintbrush /> Стиль дома
                </button>
              </>
            )}
          </div>
        }
      >
        {old ? "Моя комната" : s.house_name}
      </Heading>
      {old ? (
        <div className="toolbar">
          <select
            value={interior}
            aria-label="Интерьер"
            onChange={(e) =>
              send({ op: "interior", amount: Number(e.target.value) })
            }
          >
            {interiors.map(
              (name, i) =>
                i !== 4 && (
                  <option key={i} value={i}>
                    {name}
                  </option>
                ),
            )}
          </select>
        </div>
      ) : (
        <div className="rooms-nav">
          <button className={!zoomed ? "active" : ""} onClick={overview}>
            <HouseIcon /> Весь дом
          </button>
          {rooms.map((r) => (
            <button
              key={r.id}
              className={zone === r.id ? "active" : ""}
              onClick={() => zoom(r.id)}
            >
              <r.icon /> {r.title}
            </button>
          ))}
        </div>
      )}
      <div className="house layoutHouse">
        <div className="scene-wrap">
          <div
            ref={board}
            className={"houseboard " + (selected ? "placing" : "")}
            style={{ aspectRatio: crop.w + "/" + crop.h }}
          >
            <img
              className="wallpaper"
              draggable={false}
              src={background}
              alt={
                old
                  ? interiors[interior]
                  : zoomed
                    ? crop.title + " · " + themes[s.house_style!]
                    : themes[s.house_style!]
              }
            />
            {visible.map((r) => (
              <div
                key={r.id}
                className="house-zone"
                style={zoomed ? { inset: 0 } : roomBounds(r)}
              >
                <button
                  type="button"
                  className="room-surface"
                  data-zone={r.id}
                  aria-label={
                    (selected ? "Разместить · " : "Открыть · ") + r.title
                  }
                  onClick={(e) => {
                    if (selected) {
                      const b = e.currentTarget.getBoundingClientRect();
                      void put(
                        selected,
                        r,
                        e.currentTarget,
                        e.detail ? e.clientX : b.x + b.width * 0.5,
                        e.detail ? e.clientY : b.y + b.height * 0.84,
                      );
                    } else if (!old) zoom(zoomed ? null : r.id);
                  }}
                />
                {choices
                  .filter((i) => spots.get(i.id)?.zone === r.id)
                  .sort((a, b) => spots.get(a.id)!.y - spots.get(b.id)!.y)
                  .map((i) => {
                    const pos = spots.get(i.id)!;
                    const { dx, dy, rise } = geometry(i, r, scaleOf(i));
                    return (
                      <button
                        key={i.id}
                        type="button"
                        title={label(i)}
                        aria-label={label(i) + " · " + r.title}
                        className={
                          "placed " + (selection === i.id ? "picked" : "")
                        }
                        style={{
                          left: clamp(pos.x, dx, 100 - dx) + "%",
                          top: clamp(pos.y - rise, dy, 100 - dy) + "%",
                          width: 2 * dx + "%",
                          opacity: ghost?.item.id === i.id ? 0.25 : 1,
                        }}
                        onPointerDown={(e) => start(e, i)}
                        onPointerMove={(e) => move(e, i)}
                        onPointerUp={(e) => end(e, i)}
                        onPointerCancel={() => {
                          preview(null);
                          drag.current = null;
                        }}
                        onClick={(e) => {
                          if (!e.detail || !drag.current?.moved)
                            pick(selection === i.id ? "" : i.id);
                          drag.current = null;
                        }}
                      >
                        <Piece item={i} />
                      </button>
                    );
                  })}
              </div>
            ))}
          </div>
          {selected ? (
            <section className="picked-item" aria-label="Настройка размера">
              <div className="size-heading">
                <b>{label(selected)}</b>
                <button
                  aria-label="Отменить выбор"
                  className="round"
                  onClick={resetPick}
                >
                  <X />
                </button>
              </div>
              <div className="size-controls">
                <label htmlFor="item-size">
                  Размер <b>{scale}%</b>
                </label>
                <button
                  className="round"
                  aria-label="Уменьшить"
                  disabled={busy || scale <= minScale}
                  onClick={() => resize(scale - 10)}
                >
                  <Minus />
                </button>
                <input
                  type="range"
                  id="item-size"
                  aria-label="Размер предмета"
                  aria-valuetext={scale + "%"}
                  min={minScale}
                  max={maxScale}
                  step={5}
                  value={scale}
                  aria-busy={busy}
                  style={{
                    backgroundImage: `linear-gradient(to right, var(--olive) ${((scale - minScale) * 100) / (maxScale - minScale)}%, #eee7d8 0)`,
                  }}
                  onPointerCancel={() => setDraft(null)}
                  onChange={(e) => {
                    if (busy) return;
                    const value = e.currentTarget.valueAsNumber;
                    setDraft(
                      value === selected.scale_pct
                        ? null
                        : { id: selected.id, scale: value },
                    );
                  }}
                  ref={(node) => {
                    if (!node) return;
                    // React reports each input as onChange. The native change
                    // event commits once, including keyboard and touch edits.
                    const commit = () => void resize(node.valueAsNumber);
                    node.addEventListener("change", commit);
                    return () => node.removeEventListener("change", commit);
                  }}
                />
                <button
                  className="round"
                  aria-label="Увеличить"
                  disabled={busy || scale >= maxScale}
                  onClick={() => resize(scale + 10)}
                >
                  <Plus />
                </button>
                <button
                  className="restore-size"
                  aria-label="Вернуть исходный размер"
                  title="Вернуть исходный размер"
                  disabled={busy || scale === 100}
                  onClick={() => resize(100)}
                >
                  <RotateCcw /> 100%
                </button>
              </div>
              <div className="size-actions">
                {spots.has(selected.id) ? (
                  <button
                    disabled={busy}
                    onClick={async () => {
                      if (await send({ op: "remove", id: selected.id }))
                        resetPick();
                    }}
                  >
                    Убрать в инвентарь
                  </button>
                ) : (
                  <small>Теперь выбери место в комнате</small>
                )}
                <button className="primary" disabled={busy} onClick={resetPick}>
                  <Check />
                  Готово
                </button>
              </div>
            </section>
          ) : (
            <div className="room-guide">
              {!old && (
                <b>
                  <PawPrint size={17} /> В доме · {inHouse.length}
                </b>
              )}
              <span>
                {old
                  ? "Выбери предмет в инвентаре"
                  : zoomed
                    ? "Перетащи предмет или нажми на фон, чтобы увидеть весь дом"
                    : "Нажми на комнату, чтобы рассмотреть её поближе"}
              </span>
            </div>
          )}
        </div>
        <section className="panel stack stock">
          <div className="line">
            <h3>Инвентарь</h3>
            <span className="tag">{choices.length}</span>
          </div>
          {choices.length > 0 ? (
            <>
              <div className="stock-tabs">
                {[
                  ["all", "Всё"],
                  ["pet", "Жители"],
                  ["things", "Предметы"],
                ].map(([value, name]) => (
                  <button
                    className={filter === value ? "active" : ""}
                    key={value}
                    onClick={() => {
                      tab(value);
                      resetPick();
                    }}
                  >
                    {name}
                  </button>
                ))}
              </div>
              <div className="stock-list">
                {filtered.map((i) => {
                  const pos = spots.get(i.id);
                  return (
                    <button
                      className="stock-item"
                      aria-pressed={i.id === selection}
                      key={i.id}
                      title={label(i)}
                      onClick={() => pick(i.id === selection ? "" : i.id)}
                    >
                      <Art id={i.goods.image} size={48} />
                      <span>
                        {label(i)}
                        <small>
                          {pos ? locations[pos.zone].title : "В инвентаре"}
                        </small>
                      </span>
                      {i.id === selection && <Check size={17} />}
                    </button>
                  );
                })}
              </div>
              {!filtered.length && (
                <p>
                  {filter === "pet"
                    ? "Здесь появятся твои питомцы."
                    : "Здесь появятся мебель и игрушки."}
                </p>
              )}
              <p>
                {selected
                  ? "Нажми на место в комнате, чтобы разместить выбранный предмет."
                  : "Выбери жителя или предмет, чтобы изменить размер или место в комнате."}
              </p>
            </>
          ) : (
            <>
              <Art id="tiles5" size={88} />
              <p>
                Дом готов к новоселью! В магазине можно выбрать первого жителя
                или мебель.
              </p>
            </>
          )}
          <button className="primary" onClick={() => go("market")}>
            <Store /> В магазин
          </button>
          {choices.some((i) => i.goods.kind === "pet") && (
            <button onClick={() => go("pets")}>
              <PawPrint /> Мои питомцы
            </button>
          )}
        </section>
      </div>
      {ghost && (
        <div
          className="item-ghost"
          style={{ left: ghost.left, top: ghost.top, width: ghost.width }}
        >
          <Piece item={ghost.item} />
        </div>
      )}
    </>
  );
}

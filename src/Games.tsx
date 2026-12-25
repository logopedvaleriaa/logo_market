import { useState, useRef, type PointerEvent } from "react";
import {
  Check,
  X,
  Circle,
  Waves,
  Ship,
  HelpCircle,
  Flag,
  ArrowUp,
  ArrowLeft,
  ArrowRight,
  ArrowDown,
  Trophy,
  Pencil,
} from "lucide-react";
import { Art, Modal, useApp, path } from "./common";
import {
  lessonGames,
  shortGames,
  ticketGame,
  type GameId,
  type Purchase,
} from "./model";
import "./games.css";

function shuffle<T>(list: T[]) {
  const result = list.slice();
  for (let n = list.length - 1; n > 0; n--) {
    const j = Math.floor(Math.random() * (n + 1));
    [result[j], result[n]] = [result[n], result[j]];
  }
  return result;
}
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const creatures = [
  "Котёнок",
  "Щенок",
  "Аксолотль",
  "Дракончик",
  "Единорог",
  "Лисёнок",
  "Панда",
  "Капибара",
  "Кролик",
  "Совёнок",
  "Динозаврик",
  "Робот",
];
const pickFriends = () => shuffle(range(creatures.length));
const games: Record<GameId, () => React.JSX.Element> = {
  cross: Cross,
  memory: Memory,
  who: Who,
  missing: Missing,
  ships: Ships,
  detail: Detail,
  facts: Facts,
  draw: Draw,
  room: Room,
  wheel: Wheel,
  quiz: Quiz,
  maze: Maze,
  duel: Duel,
  quest: Quest,
};
export function gameTicket(o: Purchase) {
  return (
    o.kind === "coupon" &&
    ((o.reward === "coupon1" && o.name !== "Сам себе режиссёр") ||
      !!ticketGame(o.reward))
  );
}
export function Play() {
  const { pop, orders, send, show, hide, busy } = useApp();
  const order = orders.find((o) => o.id === pop.id)!;
  const [ending, end] = useState(false);
  const [choice, choose] = useState<GameId | undefined>(
    ticketGame(order.reward),
  );
  const answer =
    order.reward === "coupon1"
      ? shortGames.find((k) => k === pop.ids?.[0])
      : ticketGame(order.reward);
  if (pop.name === "launch" && order.status === "ready")
    return (
      <Modal title={order.name}>
        <div className="stack">
          {order.reward === "coupon1" && (
            <>
              <p>Какую игру выбираешь?</p>
              {shortGames.map((key) => {
                const i = lessonGames.findIndex(([k]) => k === key);
                return (
                  <button
                    key={key}
                    aria-pressed={choice === key}
                    className={choice === key ? "active" : ""}
                    onClick={() => choose(key)}
                  >
                    <Art id={"reward" + i} />
                    {lessonGames[i][1]}
                  </button>
                );
              })}
            </>
          )}
          <p>
            Один билет на одну игру. После подтверждения билет станет
            использованным. Во время игры оставьте вкладку открытой.
          </p>
          <button
            className="primary"
            disabled={!choice || busy}
            onClick={async () => {
              if (
                choice &&
                (await send({ op: "use", id: order.id }, "Билет использован"))
              )
                show("play", { id: order.id, ids: [choice] });
            }}
          >
            Начать игру
          </button>
        </div>
      </Modal>
    );
  if (!answer || order.status !== "used")
    return (
      <Modal title="Билет">
        <p>Билет уже закрыт.</p>
      </Modal>
    );
  const Game = games[answer];
  return (
    <Modal
      title={lessonGames.find(([k]) => k === answer)![1]}
      close={() => end(!ending)}
    >
      <div className="play stack">
        <div className="stack" hidden={ending}>
          <Game />
          <button className="link" onClick={() => end(true)}>
            Закончить игру
          </button>
        </div>
        {ending && (
          <>
            <h3>Завершить игру?</h3>
            <p>После выхода сыграть по этому билету ещё раз нельзя.</p>
            <div className="row">
              <button onClick={() => end(false)}>Продолжить</button>
              <button className="primary" onClick={hide}>
                Завершить
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
function Done({ text }: { text: string }) {
  return (
    <div role="status" className="win">
      <Trophy />
      {text}
    </div>
  );
}
function Cross() {
  const { s } = useApp();
  const [moves, move] = useState<number[]>([]);
  const at = (i: number) => (moves.includes(i) ? moves.indexOf(i) % 2 : -1);
  const win = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ].find(([a, b, c]) => at(a) >= 0 && at(a) === at(b) && at(a) === at(c));
  const names = [s.name, "Логопед"];
  return (
    <>
      {win ? (
        <Done text={"Победа · " + names[at(win[0])]} />
      ) : moves.length === 9 ? (
        <Done text="Ничья!" />
      ) : (
        <h3>
          Ходит {names[moves.length % 2]} · {moves.length % 2 ? "О" : "Х"}
        </h3>
      )}
      <div className="playboard three">
        {range(9).map((i) => (
          <button
            key={i}
            aria-label={"Клетка " + (i + 1)}
            className={win?.includes(i) ? "matched" : ""}
            disabled={!!win || moves.includes(i)}
            onClick={() => move([...moves, i])}
          >
            {at(i) === 0 ? (
              <X color="#b35540" />
            ) : at(i) === 1 ? (
              <Circle color="#36788c" />
            ) : (
              i + 1
            )}
          </button>
        ))}
      </div>
    </>
  );
}
function Memory() {
  const [deck] = useState(() => {
    const a = pickFriends().slice(0, 6);
    return shuffle([...a, ...a]);
  });
  const [pair, pick] = useState<number[]>([]);
  const [found, keep] = useState<number[]>([]);
  return (
    <>
      {found.length === 6 ? (
        <Done text="Все шесть пар нашлись!" />
      ) : (
        <h3>Найди пары · {found.length} из 6</h3>
      )}
      <div className="playboard">
        {deck.map((id, i) => {
          const visible = pair.includes(i) || found.includes(id);
          return (
            <button
              key={i}
              aria-label={visible ? creatures[id] : "Карточка " + (i + 1)}
              className={found.includes(id) ? "matched" : ""}
              disabled={visible}
              onClick={() => {
                if (pair.length !== 1) pick([i]);
                else if (deck[pair[0]] === id) {
                  keep([...found, id]);
                  pick([]);
                } else pick([...pair, i]);
              }}
            >
              {visible ? <Art id={"pets" + id} size="85%" /> : i + 1}
            </button>
          );
        })}
      </div>
      <small>
        Называй номера карточек. Следующий ход закроет непохожую пару.
      </small>
    </>
  );
}
function Who() {
  const [friends] = useState(() => pickFriends().slice(0, 8));
  const [out, cross] = useState<number[]>([]);
  const left = friends.filter((i) => !out.includes(i));
  return (
    <>
      <p>
        Логопед мысленно выбирает героя. Задавай вопросы, на которые можно
        ответить «да» или «нет». Нажимай на тех, кто не подходит.
      </p>
      <div className="playboard">
        {friends.map((id) => (
          <button
            key={id}
            aria-label={creatures[id]}
            aria-pressed={out.includes(id)}
            className={out.includes(id) ? "discard" : ""}
            disabled={left.length === 1 && left[0] === id}
            onClick={() =>
              cross(
                out.includes(id) ? out.filter((v) => v !== id) : [...out, id],
              )
            }
          >
            <Art id={"pets" + id} size="90%" />
          </button>
        ))}
      </div>
      {left.length === 1 && <h3>Это {creatures[left[0]].toLowerCase()}?</h3>}
      <button onClick={() => cross([])}>Вернуть всех</button>
    </>
  );
}
function Missing() {
  const [list] = useState(() => pickFriends().slice(0, 6));
  const [gone, remove] = useState(-1);
  const [won, win] = useState(false);
  const [hint, say] = useState("");
  return (
    <>
      <h3>
        {gone < 0
          ? "Запомни всех шестерых"
          : won
            ? "Все снова вместе!"
            : "Кто спрятался?"}
      </h3>
      <div className="playboard three">
        {list.map((id) => (
          <div key={id}>
            {gone === id && !won ? (
              <HelpCircle />
            ) : (
              <Art id={"pets" + id} size="82%" />
            )}
          </div>
        ))}
      </div>
      {gone < 0 ? (
        <button className="primary" onClick={() => remove(shuffle(list)[0])}>
          Я запомнил
        </button>
      ) : won ? (
        <Done text={creatures[gone] + " нашёлся!"} />
      ) : (
        <>
          <div className="row">
            {list.map((id) => (
              <button
                key={id}
                onClick={() =>
                  id === gone
                    ? win(true)
                    : say(creatures[id] + " на месте. Посмотри ещё раз.")
                }
              >
                {creatures[id]}
              </button>
            ))}
          </div>
          {hint}
        </>
      )}
    </>
  );
}
function Ships() {
  const { s } = useApp();
  const [fleets] = useState(() =>
    [0, 1].map(() => shuffle(range(25)).slice(0, 3)),
  );
  const [moves, fire] = useState<number[]>([]);
  const turn = moves.length % 2;
  const players = [s.name, "Логопед"];
  const hits = fleets.map(
    (f, n) =>
      f.filter((i) => moves.some((cell, j) => cell === i && j % 2 === n))
        .length,
  );
  const over = hits.indexOf(3);
  return (
    <>
      <p>
        По три однопалубных корабля на каждом поле. Называйте координаты по
        очереди.
      </p>
      {over < 0 ? (
        <h3>
          Ходит {players[turn]} · {hits.join(" : ")}
        </h3>
      ) : (
        <Done text={"Победа · " + players[over]} />
      )}
      <div className="fleets">
        {players.map((name, n) => (
          <div key={n}>
            <b>Цели · {name}</b>
            <div className="playboard five">
              {range(25).map((i) => {
                const used = moves.some((v, j) => v === i && j % 2 === n);
                const label = "АБВГД"[i % 5] + (1 + Math.floor(i / 5));
                return (
                  <button
                    key={i}
                    disabled={used || turn !== n || over >= 0}
                    aria-label={name + " " + label}
                    className={used && fleets[n].includes(i) ? "matched" : ""}
                    onClick={() => fire([...moves, i])}
                  >
                    {used ? (
                      fleets[n].includes(i) ? (
                        <Ship />
                      ) : (
                        <Waves />
                      )
                    ) : (
                      label
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
function Detail() {
  const [list] = useState(() => pickFriends().slice(0, 5));
  const [index, next] = useState(0);
  const [revealed, reveal] = useState(false);
  if (index === list.length) return <Done text="Все пять героев раскрыты!" />;
  return (
    <>
      <h3>Кто на картинке? · {index + 1} из 5</h3>
      <div className="peek">
        <img
          style={{
            width: revealed ? "90%" : "260%",
            transform: revealed ? "none" : "translate(11%, 18%)",
          }}
          src={path("pets" + list[index])}
          alt="Фрагмент"
        />
      </div>
      {revealed && <h3>{creatures[list[index]]}</h3>}
      <button
        className="primary"
        onClick={() => {
          if (revealed) next(index + 1);
          reveal(!revealed);
        }}
      >
        {revealed ? "Дальше" : "Показать целиком"}
      </button>
    </>
  );
}
type Question = [string, string[], number, string];
function Questions({ list, finish }: { list: Question[]; finish: string }) {
  const [step, next] = useState(0);
  const [wrong, retry] = useState<number[]>([]);
  const [correct, answer] = useState(false);
  if (step >= list.length) return <Done text={finish} />;
  const [prompt, options, key, note] = list[step];
  return (
    <>
      <small>
        Шаг {step + 1} из {list.length}
      </small>
      <h3>{prompt}</h3>
      {options.map((v, i) => (
        <button
          key={i}
          disabled={wrong.includes(i) || correct}
          className={correct && i === key ? "matched" : ""}
          onClick={() => (i === key ? answer(true) : retry([...wrong, i]))}
        >
          {v}
          {correct && i === key && <Check />}
        </button>
      ))}
      {correct ? (
        <>
          <p>{note}</p>
          <button
            className="primary"
            onClick={() => {
              retry([]);
              answer(false);
              next(step + 1);
            }}
          >
            Дальше
          </button>
        </>
      ) : (
        wrong.length > 0 && <p>Попробуй ещё раз.</p>
      )}
    </>
  );
}
function Facts() {
  const both = ["Правда", "Ложь"];
  return (
    <Questions
      finish="Все тайны раскрыты!"
      list={[
        [
          "У осьминога три сердца.",
          both,
          0,
          "Два помогают перекачивать кровь через жабры, третье — по телу.",
        ],
        [
          "Все птицы умеют летать.",
          both,
          1,
          "Пингвины не летают, зато отлично плавают.",
        ],
        [
          "У бабочки шесть ног.",
          both,
          0,
          "Бабочки — насекомые. У них три пары ног.",
        ],
        [
          "Улитки меняют раковины, как раки-отшельники.",
          both,
          1,
          "Раковина растёт вместе с улиткой.",
        ],
        [
          "Синий кит крупнее слона.",
          both,
          0,
          "Синий кит — самое большое животное на Земле.",
        ],
      ]}
    />
  );
}
const topics: Record<string, Question[]> = {
  Животные: [
    [
      "Кто из них зверь?",
      ["Кит", "Акула", "Щука"],
      0,
      "Кит кормит детёныша молоком.",
    ],
    [
      "Кто строит плотины?",
      ["Барсук", "Бобр", "Лось"],
      1,
      "Бобры используют ветки и брёвна.",
    ],
    [
      "Кто превращается в бабочку?",
      ["Стрекоза", "Лягушка", "Гусеница"],
      2,
      "Сначала гусеница становится куколкой.",
    ],
  ],
  Спорт: [
    [
      "Где играют шайбой?",
      ["Футбол", "Хоккей", "Теннис"],
      1,
      "Шайбу по льду ведут клюшкой.",
    ],
    [
      "Что бросают в корзину в баскетболе?",
      ["Мяч", "Диск", "Волан"],
      0,
      "За попадание начисляют очки.",
    ],
    [
      "В каком виде спорта есть стили брасс и кроль?",
      ["Лыжи", "Бокс", "Плавание"],
      2,
      "Это способы плавания.",
    ],
  ],
  Динозавры: [
    [
      "У кого на голове три рога?",
      ["Стегозавр", "Трицератопс", "Диплодок"],
      1,
      "У трицератопса два рога над глазами и один над носом.",
    ],
    [
      "Кто ходил на двух ногах и был хищником?",
      ["Тираннозавр", "Брахиозавр", "Анкилозавр"],
      0,
      "Тираннозавр опирался на мощные задние ноги.",
    ],
    [
      "Кто изучает ископаемых животных?",
      ["Астроном", "Музыкант", "Палеонтолог"],
      2,
      "Окаменелости помогают узнавать о жизни в прошлом.",
    ],
  ],
  Видеоигры: [
    [
      "Что помогает управлять героем?",
      ["Геймпад", "Колонки", "Принтер"],
      0,
      "Движения задают кнопки и стики.",
    ],
    [
      "Как называют изображение игрока в профиле?",
      ["Курсор", "Аватар", "Пиксель"],
      1,
      "Можно даже придумать свой аватар.",
    ],
    [
      "Что пригодится для перехода через пропасть?",
      ["Сундук", "Фонарь", "Мост"],
      2,
      "Мост соединяет два берега.",
    ],
  ],
};
function Quiz() {
  const [theme, set] = useState("");
  return !theme ? (
    <>
      <h3>О чём сыграем?</h3>
      {Object.keys(topics).map((t) => (
        <button key={t} onClick={() => set(t)}>
          {t}
        </button>
      ))}
    </>
  ) : (
    <Questions list={topics[theme]} finish="Викторина пройдена!" />
  );
}
function Quest() {
  return (
    <>
      <Art id="reward13" size={100} />
      <Questions
        finish="Ключ подходит! В сундуке карта новых приключений."
        list={[
          [
            "Лисёнок нашёл карту. До пристани ведут следы зверя с длинными ушами. За кем идём?",
            ["За ежом", "За зайцем", "За котом"],
            1,
            "Заяц отдаёт вам весло и шепчет первую цифру кода — 2.",
          ],
          [
            "На берегу ждёт лодка. Что заставит её плыть без вёсел, если поднять парус?",
            ["Ветер", "Дождь", "Туман"],
            0,
            "Ветер несёт вас на остров. На парусе появилась цифра 4.",
          ],
          [
            "В пещере кто-то повторяет за тобой каждое слово. Кто это?",
            ["Сова", "Тень", "Эхо"],
            2,
            "Эхо трижды повторяет «Семь!». Последняя цифра кода — 7.",
          ],
          [
            "Перед вами сундук. Назовите цифры в порядке встречи.",
            ["742", "247", "427"],
            1,
            "Внутри лежит золотой ключ. Лисёнок открывает им потайное отделение.",
          ],
        ]}
      />
    </>
  );
}
function Draw() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [color, set] = useState("#54372c");
  const [turn, change] = useState(0);
  const { s } = useApp();
  function stroke(e: PointerEvent<HTMLCanvasElement>) {
    const c = e.currentTarget,
      rect = c.getBoundingClientRect(),
      ctx = c.getContext("2d")!;
    if (!e.isPrimary) return;
    const x = ((e.clientX - rect.x) * c.width) / rect.width,
      y = ((e.clientY - rect.y) * c.height) / rect.height;
    if (e.type === "pointerdown") {
      c.setPointerCapture(e.pointerId);
      ctx.beginPath();
      ctx.moveTo(x, y);
    }
    if (!c.hasPointerCapture(e.pointerId)) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineTo(x, y);
    ctx.stroke();
  }
  function clear() {
    canvas.current!.getContext("2d")!.clearRect(0, 0, 960, 560);
  }
  return (
    <>
      <h3>Рисует {turn % 2 ? s.name : "логопед"}</h3>
      <p>
        Загадай слово и нарисуй его. Если рисует ученик, он может подсказывать,
        куда вести карандаш.
      </p>
      <canvas
        aria-label="Лист для рисования"
        ref={canvas}
        width="960"
        height="560"
        onPointerDown={stroke}
        onPointerMove={stroke}
      />
      <div className="row">
        {["#54372c", "#c7483e", "#467da5", "#5f843f", "#d89314", "#994e92"].map(
          (c, i) => (
            <button
              key={c}
              aria-label={
                [
                  "Коричневый",
                  "Красный",
                  "Синий",
                  "Зелёный",
                  "Жёлтый",
                  "Фиолетовый",
                ][i]
              }
              aria-pressed={c === color}
              className="round"
              style={{ background: c, color: "white" }}
              onClick={() => set(c)}
            >
              {c === color && <Pencil />}
            </button>
          ),
        )}
      </div>
      <div className="row">
        <button onClick={clear}>Очистить</button>
        <button
          className="primary"
          onClick={() => {
            change(turn + 1);
            clear();
          }}
        >
          Сменить роли
        </button>
      </div>
    </>
  );
}
const hiddenItems: [string, string, number, number][] = [
  ["stuff13", "Чем управляют героями игры?", 61, 72],
  ["stuff5", "Что растёт в горшке?", 18, 78],
  ["tiles7", "Что вручают победителю?", 33, 38],
  ["extra1", "Что надевают, чтобы лучше видеть?", 82, 58],
  ["stuff9", "Какой мягкий зверь любит мёд?", 42, 85],
  ["tiles8", "Что можно потратить в ЛогоМаркете?", 88, 25],
];
function Room() {
  const [step, next] = useState(0);
  const [tip, hint] = useState(false);
  return (
    <>
      {step === hiddenItems.length ? (
        <Done text="Комната раскрыла все тайны!" />
      ) : (
        <h3>{hiddenItems[step][1]}</h3>
      )}
      <div
        className="riddle"
        style={{ backgroundImage: "url(" + path("rooms7") + ")" }}
      >
        {hiddenItems.map(
          ([image, , x, y], i) =>
            i >= step && (
              <button
                key={image}
                aria-label={"Предмет " + (i + 1)}
                style={{ left: x + "%", top: y + "%" }}
                onClick={() => {
                  if (i === step) next(step + 1);
                  hint(i !== step);
                }}
              >
                <Art id={image} size="100%" />
              </button>
            ),
        )}
      </div>
      <small>
        {tip ? "Поищи другой предмет. " : ""}Найдено {step} из{" "}
        {hiddenItems.length}
      </small>
    </>
  );
}
const tasks = [
  "Покажи без слов, как крадётся кот.",
  "Придумай имя и суперсилу для своего питомца.",
  "За один ход назови три круглых предмета.",
  "Поздоровайся голосом робота.",
  "Покажи, как двигается пингвин.",
  "Придумай смешную концовку фразы «Я открыл холодильник, а там…».",
];
function Wheel() {
  const { reduced } = useApp();
  const [order] = useState(() => shuffle(range(tasks.length)));
  const [count, spin] = useState(0);
  const [moving, wait] = useState(false);
  const index = order[count - 1];
  return (
    <>
      <div className="taskwheel">
        <div
          style={{
            transform:
              "rotate(" + (count ? count * 1080 - 30 - index * 60 : 0) + "deg)",
          }}
        >
          {tasks.map((_, i) => (
            <b
              key={i}
              style={{
                transform: "rotate(" + (i * 60 + 30) + "deg) translateY(-76px)",
              }}
            >
              {i + 1}
            </b>
          ))}
        </div>
      </div>
      <h3 aria-live="polite">
        {moving
          ? "Колесо крутится…"
          : count
            ? tasks[index]
            : "Каждый сектор — новое задание"}
      </h3>
      {count < order.length ? (
        <button
          className="primary"
          disabled={moving}
          onClick={() => {
            spin(count + 1);
            if (!reduced) {
              wait(true);
              setTimeout(() => wait(false), 1450);
            }
          }}
        >
          Крутить колесо
        </button>
      ) : (
        !moving && <Done text="Все шесть испытаний открыты!" />
      )}
    </>
  );
}
const maze = [
  "...#.....",
  "##.#.###.",
  "...#...#.",
  ".#####.#.",
  ".....#.#.",
  "####.#.##",
  "...#.#...",
  ".#...###.",
  ".#.......",
];
function Maze() {
  const [trail, walk] = useState([0]);
  const at = trail[trail.length - 1];
  const open = (i: number) => maze[Math.floor(i / 9)]?.[i % 9] === ".";
  const can = (i: number) =>
    at !== 80 &&
    open(i) &&
    Math.abs((i % 9) - (at % 9)) +
      Math.abs(Math.floor(i / 9) - Math.floor(at / 9)) ===
      1;
  const step = (i: number) => {
    if (can(i))
      walk(
        trail.includes(i)
          ? trail.slice(0, trail.indexOf(i) + 1)
          : [...trail, i],
      );
  };
  return (
    <>
      {at === 80 ? (
        <Done text="Лисёнок добрался до флажка!" />
      ) : (
        <p>Доведи лисёнка до флажка. Нажимай стрелки или соседние клетки.</p>
      )}
      <div className="labyrinth">
        {range(81).map((i) => (
          <button
            key={i}
            aria-label={"Поле " + (i + 1)}
            disabled={!can(i)}
            className={!open(i) ? "hedge" : trail.includes(i) ? "trail" : ""}
            onClick={() => step(i)}
          >
            {i === at ? (
              <Art id="pets5" size="100%" />
            ) : i === 80 ? (
              <Flag />
            ) : null}
          </button>
        ))}
      </div>
      {at !== 80 && (
        <div className="row">
          {[ArrowLeft, ArrowUp, ArrowDown, ArrowRight].map((Icon, j) => {
            const i = at + [-1, -9, 9, 1][j];
            return (
              <button
                key={j}
                aria-label={["Влево", "Вверх", "Вниз", "Вправо"][j]}
                disabled={!can(i)}
                onClick={() => step(i)}
              >
                <Icon />
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}
function Duel() {
  const { s } = useApp();
  const [rounds] = useState(() =>
    range(6).map(() => ({
      i: Math.floor(Math.random() * 9),
      pets: pickFriends(),
    })),
  );
  const [points, score] = useState<number[]>([]);
  const players = [s.name, "Логопед"];
  const a = points.filter((p, i) => !(i % 2) && p).length,
    b = points.filter((p, i) => i % 2 && p).length;
  const n = points.length,
    r = rounds[n];
  return (
    <>
      <h3>
        {s.name} {a} · {b} Логопед
      </h3>
      {!r ? (
        <Done
          text={a === b ? "Ничья!" : "Победа · " + players[Number(b > a)]}
        />
      ) : (
        <>
          <p>
            Ходит {players[n % 2]}. Найди за одну попытку, какой герой
            отличается на правой картинке.
          </p>
          <div className="fleets">
            {[0, 1].map((side) => (
              <div key={side} className="playboard three">
                {range(9).map((i) => (
                  <button
                    key={i}
                    aria-label={"Герой " + (i + 1)}
                    disabled={!side}
                    onClick={() => score([...points, Number(i === r.i)])}
                  >
                    <Art
                      id={"pets" + r.pets[side && i === r.i ? 9 : i]}
                      size="96%"
                    />
                  </button>
                ))}
              </div>
            ))}
          </div>
          <small>Ход {n + 1} из 6</small>
        </>
      )}
    </>
  );
}

import { PGlite } from "@electric-sql/pglite";
import { get, set } from "idb-keyval";
import schema from "../supabase/schema.sql?raw";
import mock from "./mock.sql?raw";
import { seed, type Command, type State } from "./model";
const db = new PGlite();
const key = "lm-fiction-v1";
let revision = -1;
async function run(command: Command) {
  const { rows } = await db.query<{ doc: State }>(
    "select public.market($1::jsonb) as doc",
    [JSON.stringify({ revision, request: crypto.randomUUID(), ...command })],
  );
  revision = rows[0].doc.revision;
  return rows[0].doc;
}
export async function demo(command: Command) {
  return navigator.locks.request(key, async () => {
    if (revision === -1) {
      await db.exec(
        mock + schema + "\nupdate lm.control set admin=auth.uid();",
      );
      revision = 0;
    }
    const cached = await get<State>(key);
    if (!cached) {
      await run({ op: "seed", data: seed() });
      const obj = await run({
        op: "student",
        amount: 47,
        data: {
          name: "Миша",
          age: 7,
          avatar: "tiles10",
          color: "#efe8ca",
          note: "Вымышленный профиль для знакомства с ЛогоМаркетом.",
          stickers: 24,
        },
      });
      const student = obj.students[0].id;
      await run({ op: "buy", student, data: ["pet0", "decor5"] });
      await run({
        op: "sticker",
        student,
        amount: 3,
        id: "album1",
        image: "pets0",
      });
      await run({ op: "goal", student, id: "pet4" });
    } else if (cached.revision !== revision) {
      await run({ op: "restore", data: cached });
      await db.query("update lm.control set revision=$1", [cached.revision]);
      revision = cached.revision;
    }
    const result = await run(command);
    if (!cached || command.op !== "read")
      try {
        await set(key, result);
      } catch (err) {
        revision = Number.MAX_SAFE_INTEGER;
        throw err;
      }
    return result;
  });
}

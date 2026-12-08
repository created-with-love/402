// Перевірка авто гравців:
//   pnpm people           черга
//   pnpm people ok 3 5    показати на сайті
//   pnpm people del 4     видалити
import postgres from "postgres";

const url = process.env.PEOPLE_DATABASE_URL;
if (!url) throw new Error("Немає PEOPLE_DATABASE_URL (apps/web/.env.local)");
const sql = postgres(url, { prepare: false });
const [action, ...rest] = process.argv.slice(2);
const ids = rest.map(Number).filter(Number.isInteger);
if (action && (!["ok", "del"].includes(action) || !ids.length)) console.log("Команди: ok <id…>, del <id…>");
else if (action === "ok") console.log("Показано:", (await sql`update "PlayerCar" set approved = true where id in ${sql(ids)}`).count);
else if (action === "del") console.log("Видалено:", (await sql`delete from "PlayerCar" where id in ${sql(ids)}`).count);
else console.table((await sql`select id, code, story, owner from "PlayerCar" where not approved order by id`).map(({ code, ...r }) => ({ ...r, name: Buffer.from(code.split("~")[4] ?? "", "base64url").toString(), code })));
await sql.end();

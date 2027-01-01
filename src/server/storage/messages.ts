import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { messageText, RequestError } from "../security/validation.js";
export interface Message { id: number; text: string }
export const defaultDatabase = new URL("../../../data/lab.sqlite", import.meta.url);
export function openMessages(filename: string | URL = defaultDatabase) {
  const path = filename instanceof URL ? filename : filename;
  if (path instanceof URL) mkdirSync(dirname(fileURLToPath(path)), {recursive:true});
  const db = new DatabaseSync(path);
  db.exec("CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY, text TEXT NOT NULL)");
  function list(): Message[] {
    return db.prepare("SELECT id, text FROM messages ORDER BY id").all().map(r => {
      if (typeof r.id !== "number" || !Number.isSafeInteger(r.id) || r.id <= 0 || typeof r.text !== "string") throw new Error("Invalid record");
      return {id:r.id,text:messageText({text:r.text})};
    });
  }
  function add(input: unknown): Message {
    const text = messageText(input);
    db.exec("BEGIN IMMEDIATE");
    try {
      const count = db.prepare("SELECT COUNT(*) AS total FROM messages").get()?.total;
      if (typeof count !== "number" || count >= 100) throw new RequestError(409);
      const row = db.prepare("INSERT INTO messages(text) VALUES (?) RETURNING id").get(text);
      const id = row?.id;
      if (typeof id !== "number" || !Number.isSafeInteger(id) || id < 1) throw new Error("Invalid id");
      db.exec("COMMIT");
      return {id,text};
    } catch (e) { db.exec("ROLLBACK"); throw e; }
  }
  return {list, add, clear:()=> db.exec("DELETE FROM messages"), close:()=>db.close()};
}
export type MessageStore = ReturnType<typeof openMessages>;

/**
 * Cache fichier minimal (clé → JSON), pour éviter de re-générer (et re-payer)
 * le même dossier plusieurs fois dans la fenêtre TTL.
 * En production, remplacez par Redis ou PostgreSQL.
 */
import { promises as fs } from "fs";
import path from "path";

const DIR = path.join(process.cwd(), ".cache");

function file(key) {
  const safe = key.replace(/[^a-z0-9:_-]/gi, "_");
  return path.join(DIR, `${safe}.json`);
}

export async function cacheGet(key, ttlHours = 24) {
  try {
    const raw = await fs.readFile(file(key), "utf8");
    const { ts, data } = JSON.parse(raw);
    if (Date.now() - ts > ttlHours * 3600_000) return null;
    return data;
  } catch {
    return null;
  }
}

export async function cacheSet(key, data) {
  try {
    await fs.mkdir(DIR, { recursive: true });
    await fs.writeFile(file(key), JSON.stringify({ ts: Date.now(), data }), "utf8");
  } catch (e) {
    console.error("cache set:", e.message);
  }
}

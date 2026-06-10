/**
 * MusicIntel — Backend (exemple)
 * --------------------------------
 * Rôle : exposer une API qui génère les sections de dossier via l'API Anthropic
 * (recherche web incluse). La CLÉ API vit ICI, côté serveur — jamais dans le frontend.
 *
 * Le futur utilisateur n'a qu'à : cp .env.example .env → coller sa clé → npm install → npm start
 */

import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import pLimit from "p-limit";
import { buildPrompt, SECTIONS } from "./prompts.js";
import { cacheGet, cacheSet } from "./cache.js";

dotenv.config();

const {
  ANTHROPIC_API_KEY,
  PORT = 8787,
  MODEL = "claude-sonnet-4-20250514",
  MAX_TOKENS = 6000,
  API_AUTH_TOKEN, // optionnel : protège votre backend
  ALLOWED_ORIGIN = "*",
  CACHE_TTL_HOURS = 24,
} = process.env;

if (!ANTHROPIC_API_KEY) {
  console.error("\n❌ ANTHROPIC_API_KEY manquante. Copiez .env.example vers .env et ajoutez votre clé.\n");
  process.exit(1);
}

const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(cors({ origin: ALLOWED_ORIGIN }));

/* ---- Auth middleware (optionnel mais recommandé en prod) ---- */
app.use((req, res, next) => {
  if (!API_AUTH_TOKEN) return next(); // pas de token configuré → ouvert
  if (req.path === "/health") return next();
  const sent = req.get("x-api-token");
  if (sent !== API_AUTH_TOKEN) return res.status(401).json({ error: "Non autorisé" });
  next();
});

/* ---- Rate limiting minimal (par IP, en mémoire) ---- */
const hits = new Map();
app.use((req, res, next) => {
  const ip = req.ip;
  const now = Date.now();
  const win = 60_000, max = 30; // 30 req / minute / IP
  const arr = (hits.get(ip) || []).filter((t) => now - t < win);
  arr.push(now);
  hits.set(ip, arr);
  if (arr.length > max) return res.status(429).json({ error: "Trop de requêtes, réessayez dans 1 minute." });
  next();
});

const limit = pLimit(3); // 3 appels Anthropic en parallèle max

/* ---- Appel Anthropic avec recherche web + repli ---- */
async function callAnthropic(prompt, withTools = true) {
  const body = {
    model: MODEL,
    max_tokens: Number(MAX_TOKENS),
    messages: [{ role: "user", content: prompt }],
  };
  if (withTools) body.tools = [{ type: "web_search_20250305", name: "web_search" }];

  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify(body),
  });
  const data = await r.json();
  if (data.error) throw new Error(data.error.message || "Erreur API Anthropic");
  const text = (data.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n");
  const clean = text.replace(/```json|```/g, "").trim();
  const a = clean.indexOf("{"), b = clean.lastIndexOf("}");
  if (a === -1 || b === -1) throw new Error("Réponse non structurée");
  return JSON.parse(clean.slice(a, b + 1));
}

async function generateSection(sectionId, genre, family, region) {
  const key = `${sectionId}:${genre}:${region || "default"}`;
  const cached = await cacheGet(key, Number(CACHE_TTL_HOURS));
  if (cached) return cached;
  const prompt = buildPrompt(sectionId, genre, family, region);
  let data;
  try {
    data = await callAnthropic(prompt, true);
  } catch {
    data = await callAnthropic(prompt + "\nSi la recherche web échoue, réponds avec tes meilleures connaissances.", false);
  }
  await cacheSet(key, data);
  return data;
}

/* ---- Routes ---- */
app.get("/health", (_req, res) => res.json({ ok: true, model: MODEL }));

// Génère UNE section (utilisé par le frontend qui envoie un prompt prêt).
app.post("/api/section", async (req, res) => {
  try {
    const { prompt, sectionId, genre, family, region } = req.body || {};
    let data;
    if (prompt) {
      // Le frontend a déjà construit le prompt
      try { data = await callAnthropic(prompt, true); }
      catch { data = await callAnthropic(prompt, false); }
    } else if (sectionId && genre) {
      data = await generateSection(sectionId, genre, family, region);
    } else {
      return res.status(400).json({ error: "Fournir 'prompt' ou ('sectionId' + 'genre')." });
    }
    res.json({ data });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Génère un DOSSIER complet (toutes les sections), en parallèle limité.
app.post("/api/dossier", async (req, res) => {
  try {
    const { genre, family, region } = req.body || {};
    if (!genre || !family) return res.status(400).json({ error: "'genre' et 'family' requis." });
    const results = await Promise.all(
      SECTIONS.map((s) => limit(() => generateSection(s.id, genre, family, region).then((data) => [s.id, data])))
    );
    const sections = {};
    for (const [id, data] of results) sections[id] = { status: "done", data };
    res.json({ genre, family, region, date: Date.now(), sections });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.listen(PORT, () => {
  console.log(`\n✅ MusicIntel backend en écoute sur http://localhost:${PORT}`);
  console.log(`   Modèle : ${MODEL} · Cache TTL : ${CACHE_TTL_HOURS}h · Auth : ${API_AUTH_TOKEN ? "activée" : "désactivée"}\n`);
});

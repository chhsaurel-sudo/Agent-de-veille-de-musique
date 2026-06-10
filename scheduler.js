/**
 * Planificateur — génère et envoie des dossiers à intervalle régulier.
 * Ex : « tous les jeudis à 8h ». À lancer en parallèle du serveur, ou via un
 * worker séparé : `node scheduler.js`.
 *
 * Définissez vos veilles dans WATCHES (ou chargez-les depuis une base).
 */
import cron from "node-cron";
import dotenv from "dotenv";
import { buildPrompt, SECTIONS } from "./prompts.js";
import { sendDossierEmail } from "./mailer.js";

dotenv.config();
const { ANTHROPIC_API_KEY, MODEL = "claude-sonnet-4-20250514", MAX_TOKENS = 6000 } = process.env;

/* Vos veilles programmées. cron : "min heure * * jour" (0 = dimanche … 4 = jeudi) */
const WATCHES = [
  // Exemple : tous les jeudis à 8h00, dossier Rap FR (zone France), envoyé par email
  { cron: "0 8 * * 4", genre: "Rap FR", family: "Hip-Hop / Rap", region: "fr", email: process.env.DEFAULT_RECIPIENT },
];

async function callAnthropic(prompt) {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model: MODEL, max_tokens: Number(MAX_TOKENS), messages: [{ role: "user", content: prompt }], tools: [{ type: "web_search_20250305", name: "web_search" }] }),
  });
  const data = await r.json();
  if (data.error) throw new Error(data.error.message);
  const text = (data.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n");
  const clean = text.replace(/```json|```/g, "").trim();
  return JSON.parse(clean.slice(clean.indexOf("{"), clean.lastIndexOf("}") + 1));
}

async function runWatch(w) {
  console.log(`▶ Génération programmée : ${w.genre} (${w.region})`);
  const sections = {};
  for (const s of SECTIONS) {
    try { sections[s.id] = { status: "done", data: await callAnthropic(buildPrompt(s.id, w.genre, w.family, w.region)) }; }
    catch (e) { sections[s.id] = { status: "error", error: e.message }; }
  }
  const dossier = { genre: w.genre, family: w.family, region: w.region, date: Date.now(), sections };
  if (w.email) await sendDossierEmail(w.email, dossier);
  console.log(`✅ Dossier ${w.genre} généré${w.email ? " et envoyé à " + w.email : ""}.`);
}

for (const w of WATCHES) {
  cron.schedule(w.cron, () => runWatch(w).catch(console.error));
  console.log(`🗓  Veille programmée : ${w.genre} → "${w.cron}"`);
}

console.log("Scheduler MusicIntel démarré. Ctrl+C pour arrêter.");

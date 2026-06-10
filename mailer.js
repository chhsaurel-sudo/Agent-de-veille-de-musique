/**
 * Envoi email du dossier (optionnel). Deux options au choix :
 *  - RESEND  : renseignez RESEND_API_KEY
 *  - SMTP    : renseignez SMTP_HOST / SMTP_USER / SMTP_PASS (via nodemailer)
 * Si aucune n'est configurée, l'envoi est simplement ignoré (log).
 */
import dotenv from "dotenv";
dotenv.config();

const { RESEND_API_KEY, MAIL_FROM = "MusicIntel <onboarding@resend.dev>", SMTP_HOST, SMTP_USER, SMTP_PASS } = process.env;

/* Convertit un dossier en HTML simple pour l'email. */
function dossierToHtml(d) {
  const sec = (title, body) => `<h2 style="font-size:18px;border-bottom:1px solid #ddd;padding-bottom:4px">${title}</h2>${body}`;
  let html = `<div style="font-family:Arial,sans-serif;max-width:680px;margin:auto;color:#1a1d24">
    <h1 style="border-bottom:3px solid #C9A227;padding-bottom:8px">Dossier MusicIntel — ${d.genre}</h1>
    <p style="color:#666">Zone : ${d.region || "—"} · ${new Date(d.date).toLocaleString("fr-FR")}</p>`;
  const s = d.sections || {};
  if (s.business?.data) html += sec("Business & Ventes", `<p>${s.business.data.resume || ""}</p><p><em>${s.business.data.analyse || ""}</em></p>`);
  if (s.contrats?.data) html += sec("Contrats & Royalties", `<p>${s.contrats.data.resume || ""}</p>`);
  if (s.evolution?.data) html += sec("Évolution & Tendances", `<p>${s.evolution.data.resume || ""}</p>`);
  if (s.label?.data) html += sec("Espace Label", `<p>${s.label.data.resume || ""}</p>`);
  html += `<p style="color:#999;font-size:12px;margin-top:24px">Généré automatiquement par MusicIntel. Données indicatives.</p></div>`;
  return html;
}

export async function sendDossierEmail(to, dossier) {
  const subject = `📊 Dossier MusicIntel — ${dossier.genre}`;
  const html = dossierToHtml(dossier);

  if (RESEND_API_KEY) {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: MAIL_FROM, to, subject, html }),
    });
    if (!r.ok) throw new Error(`Resend ${r.status}`);
    return;
  }

  if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
    const nodemailer = (await import("nodemailer")).default;
    const transport = nodemailer.createTransport({ host: SMTP_HOST, port: 587, auth: { user: SMTP_USER, pass: SMTP_PASS } });
    await transport.sendMail({ from: MAIL_FROM, to, subject, html });
    return;
  }

  console.log(`✉️  (aucun fournisseur email configuré) — dossier ${dossier.genre} non envoyé à ${to}`);
}

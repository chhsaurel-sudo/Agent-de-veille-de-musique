# 🚀 Déploiement

Trois voies, de la plus simple à la plus contrôlée. Dans tous les cas : la **clé API se met dans les variables d'environnement de l'hébergeur**, jamais dans le code.

---

## Option 1 — Render (recommandé, gratuit pour démarrer)

1. Poussez ce dépôt sur GitHub.
2. Sur [render.com](https://render.com) → **New Web Service** → connectez le repo.
3. Réglages :
   - **Root Directory** : `backend`
   - **Build Command** : `npm install`
   - **Start Command** : `npm start`
4. **Environment → Add Environment Variable** :
   - `ANTHROPIC_API_KEY` = votre clé
   - (optionnel) `API_AUTH_TOKEN`, `ALLOWED_ORIGIN`, etc.
5. Déployez. Render fournit une URL `https://xxx.onrender.com`.
6. Mettez cette URL dans `frontend/musicintel.jsx` → `SERVER_URL`.

---

## Option 2 — Docker

```bash
cd backend
docker build -t musicintel-backend .
docker run -p 8787:8787 --env-file .env musicintel-backend
```

Pour un hébergeur conteneurs (Fly.io, Railway, VPS), poussez l'image et injectez les variables d'environnement via leur interface.

---

## Option 3 — Frontend statique (Vercel / Netlify / GitHub Pages)

Le frontend est un composant React. Intégrez-le dans un projet Vite, puis :

- **Vercel** : `vercel` (déploie le frontend). Mettez `SERVER_URL` vers votre backend.
- **GitHub Pages** : buildez le projet Vite et publiez `dist/`.

> Le **mode démo** ne nécessite aucun backend : vous pouvez publier le frontend seul pour une démo 100 % gratuite et ouverte.

---

## Checklist sécurité avant de rendre public

- [ ] `.env` **non commité** (vérifiez `git status` — il doit être ignoré).
- [ ] Clé API uniquement dans les variables d'environnement de l'hébergeur.
- [ ] `ALLOWED_ORIGIN` réglé sur l'URL de votre frontend (pas `*`) en prod.
- [ ] `API_AUTH_TOKEN` activé si le backend est public.
- [ ] Aucune donnée personnelle privée dans le repo (voir `CONTACT.md`).

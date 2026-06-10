# MusicIntel — Frontend

`musicintel.jsx` est un composant **React** autonome (l'app complète).

## Mode démo (sans serveur)

Tel quel, en haut du fichier :

```js
MODE: "demo",
SERVER_URL: null,
```

L'app fonctionne sans clé API sur des dossiers pré-compilés (Rap FR, Drum & Bass). Idéal pour une démo publique.

## Mode PRO (avec backend)

```js
MODE: "pro",
SERVER_URL: "https://votre-backend.onrender.com",
```

L'app appelle votre serveur ; la clé API reste côté serveur.

## L'intégrer

C'est un composant React standard (export default). Pour un projet Vite/Next/CRA :

```jsx
import MusicIntel from "./musicintel.jsx";
export default function App() { return <MusicIntel />; }
```

Dépendances : **React 18+**. Aucune autre librairie obligatoire (les polices se chargent via Google Fonts).

> Sur claude.ai, ce fichier se colle directement comme artifact React.

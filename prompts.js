/**
 * Prompts de génération des sections de dossier.
 * Reprend la logique du frontend, avec support de la ZONE DE VEILLE (region).
 */

export const SECTIONS = [
  { id: "business", label: "Business & Ventes" },
  { id: "contrats", label: "Contrats & Royalties" },
  { id: "evolution", label: "Évolution & Tendances" },
  { id: "acteurs", label: "Acteurs & Opportunités" },
  { id: "annuaire", label: "Annuaire & Contacts" },
  { id: "artiste", label: "Espace Artiste" },
  { id: "label", label: "Espace Label" },
];

const REGION_LABELS = {
  fr: "France", uk: "Royaume-Uni", us: "États-Unis", eu: "Europe",
  latam: "Amérique latine", afrique: "Afrique", monde: "Monde",
};

export function buildPrompt(sectionId, genre, family, region = "fr") {
  const zone = REGION_LABELS[region] || "Monde";
  const ctx = `Tu es un expert senior de l'industrie musicale (A&R, business affairs, juriste musical, data analyste streaming). Tu produis un dossier de niveau professionnel, étudiable par des cadres de l'industrie : précis, chiffré, nuancé, jamais vague. Genre : "${genre}" (famille : ${family}). ZONE DE VEILLE : ${zone} — adapte chiffres, acteurs et tendances à cette zone. Date : ${new Date().toLocaleDateString("fr-FR")}. Recherche le web (plusieurs sources récentes et fiables) avant de répondre. Réponds UNIQUEMENT avec un objet JSON valide, sans markdown ni backticks. Textes en français. Les champs "analyse" font 4 à 6 phrases d'analyse de fond.`;

  const prompts = {
    business: `${ctx}
Schéma : {"resume":"2-3 phrases","analyse":"modèle économique (4-6 phrases)","chiffres":[{"label":"...","valeur":"...","tendance":"up|down|stable"}],"formats":{"streaming":"%","vinyle":"%","cd":"%","autres":"%"},"streamingEco":"économie du streaming chiffrée","moteurs":["4 moteurs"],"marchesCles":["pays/régions"],"revenus":"taille/dynamique + revenus d'un top artiste"}`,
    contrats: `${ctx}
Schéma : {"resume":"2 phrases","analyse":"mécaniques contractuelles (4-6 phrases)","types":[{"nom":"...","royalty":"%","avance":"...","usage":"..."}],"recoupment":"récupération d'avance chiffrée","edition":"droits d'édition/publishing","splits":"master/édition/featuring/producteur","conseils":["5 conseils"]}`,
    evolution: `${ctx}
Schéma : {"resume":"2 phrases","analyse":"dynamique du genre (4-6 phrases)","timeline":[{"periode":"...","evenement":"..."}],"tendances":[{"nom":"...","statut":"montant|dominant|declin","description":"..."}],"signauxFaibles":["4"],"predictions":["4 à 12-24 mois"]}`,
    acteurs: `${ctx}
Schéma : {"analyse":"chaîne de valeur (4-6 phrases)","labelsGroupes":[{"groupe":"maison-mère/catégorie","type":"Major|Indépendant|Distributeur","labels":[{"nom":"...","note":"..."}]}],"artistes":[{"nom":"...","note":"..."}],"medias":["..."],"opportunites":[{"type":"sync|type beat|niche|live|export","description":"..."}],"playlist":{"bpm":"...","moods":["4-5"],"references":["5-6"],"sonorites":"..."}}`,
    annuaire: `${ctx}
IMPORTANT : uniquement des canaux PUBLICS et professionnels (sites officiels, comptes vérifiés, portails de soumission). N'invente JAMAIS de numéro personnel, email privé ou coordonnée non publique.
Schéma : {"avertissement":"phrase","categories":[{"categorie":"Labels & A&R|Booking|Médias & playlists|Distribution","entrees":[{"nom":"...","canal":"site officiel","reseau":"@handle ou —","contact":"canal public"}]}],"figures":"comment sourcer les figures influentes sans données privées"}`,
    artiste: `${ctx}
Conseiller de carrière d'artiste.
Schéma : {"resume":"2-3 phrases","conceptsASuivre":[{"nom":"...","description":"..."}],"commsTendances":["4"],"contratsConseilles":[{"situation":"palier d'audience","recommandation":"..."}],"developpement":[{"etape":"...","description":"..."}],"analyseMarche":"analyse de marché (4-6 phrases)"}`,
    label: `${ctx}
Directeur A&R conseillant un label.
Schéma : {"resume":"2-3 phrases","analyseSignature":"stratégie A&R (4-6 phrases)","ciblesSignature":{"note":"les chiffres précis nécessitent une API data live","lignes":[{"archetype":"profil (pas un nom réel inventé)","auditeurs":"< 10k ou < 100k","momentum":"...","sousGenre":"...","signal":"..."}]},"hitsMomentum":[{"titre":"...","artiste":"profil","signal":"..."}],"sousCategories":[{"nom":"...","statut":"montant|dominant|declin","description":"..."}]}
Pour ciblesSignature : ARCHÉTYPES de profils. Pour des noms + chiffres réels, branchez une API data (Spotify/Chartmetric/Soundcharts) — voir docs.`,
  };
  return prompts[sectionId];
}

import React, { useState, useEffect, useCallback } from "react";

/* ============================================================
   MUSICINTEL — Plateforme de veille & intelligence musicale
   Version "expert" : dossiers approfondis, étudiables par des pros.
   ------------------------------------------------------------
   ARCHITECTURE CONFIG :
   - SERVER_URL: null → l'app tourne en autonome (frontend + démo).
   - Branchez un backend (clé API payante CÔTÉ SERVEUR, jamais ici)
     pour la vraie recherche web multi-pages + cron + emails + cache.
   ============================================================ */

const CONFIG = {
  APP_NAME: "MUSICINTEL",
  TAGLINE: "Intelligence économique de l'industrie musicale",
  MODEL: "claude-sonnet-4-20250514",
  // MODE : "demo" = build public GitHub (données embarquées, sans clé).
  //        "pro"  = build serveur (SERVER_URL + clé API payante côté backend).
  // Un seul codebase, deux modes. La démo publique = l'app pro en mode démo.
  MODE: "demo",
  SERVER_URL: null,
  STORAGE_KEYS: { SUBS: "mi-subscriptions", ARCHIVE: "mi-archive-index" },
};

const TAXONOMY = [
  { id: "hiphop", name: "Hip-Hop / Rap", color: "#E3B341", glyph: "◆",
    subs: ["Rap FR", "Drill", "Trap", "Cloud Rap", "Boom Bap", "Rap US", "Grime", "Rap alternatif", "Underground"] },
  { id: "rock", name: "Rock / Alternatif", color: "#E0564F", glyph: "▲",
    subs: ["Indie Rock", "Shoegaze", "Post-Punk", "Grunge Revival", "Emo Revival", "Alt-Pop Rock", "Rock classique", "Punk"] },
  { id: "electro", name: "Électronique", color: "#46C2B8", glyph: "●",
    subs: ["House", "Techno", "Drum & Bass", "Ambient", "Hyperpop", "EDM", "Trance", "French Touch", "UK Garage"] },
  { id: "pop", name: "Pop", color: "#C77DCC", glyph: "■",
    subs: ["Pop mainstream", "Alt-Pop", "K-Pop", "Synthpop", "Chanson française", "Pop urbaine"] },
  { id: "rnb", name: "R&B / Soul / Funk", color: "#D98E4A", glyph: "◗",
    subs: ["R&B contemporain", "Neo-Soul", "Funk", "Soul classique", "Alternative R&B"] },
  { id: "metal", name: "Metal", color: "#9AA5B5", glyph: "✦",
    subs: ["Metalcore", "Death Metal", "Doom", "Black Metal", "Nu-Metal Revival", "Metal symphonique"] },
  { id: "afro", name: "Afro / Caraïbes", color: "#5BBF6E", glyph: "◈",
    subs: ["Afrobeats", "Amapiano", "Dancehall", "Reggae", "Zouk", "Coupé-Décalé", "Afro-trap"] },
  { id: "latin", name: "Latin", color: "#E8A03C", glyph: "❖",
    subs: ["Reggaeton", "Latin Trap", "Corridos Tumbados", "Bachata", "Salsa", "Latin Pop"] },
  { id: "jazz", name: "Jazz / Blues", color: "#6E8FD9", glyph: "♦",
    subs: ["Jazz contemporain", "Nu-Jazz", "Blues", "Jazz fusion", "Jazz vocal"] },
  { id: "country", name: "Country / Folk", color: "#C2A878", glyph: "▼",
    subs: ["Country mainstream", "Americana", "Folk indie", "Bluegrass"] },
  { id: "classique", name: "Classique / BO", color: "#B8C4CE", glyph: "○",
    subs: ["Classique", "Néo-classique", "Musiques de film", "Musiques de jeux vidéo"] },
];

const GLOBAL_MARKET = [
  { label: "Marché mondial enregistré", value: "≈ 30 Md$", trend: "up" },
  { label: "Part du streaming", value: "≈ 69 %", trend: "up" },
  { label: "Croissance du vinyle", value: "18e année", trend: "up" },
  { label: "Part du physique", value: "≈ 17 %", trend: "stable" },
  { label: "Royalty streaming / écoute", value: "0,003–0,005 $", trend: "stable" },
  { label: "Deal licence — part artiste", value: "50–80 %", trend: "up" },
];

const SECTIONS = [
  { id: "business", label: "Business & Ventes" },
  { id: "contrats", label: "Contrats & Royalties" },
  { id: "evolution", label: "Évolution & Tendances" },
  { id: "acteurs", label: "Acteurs & Opportunités" },
  { id: "annuaire", label: "Annuaire & Contacts" },
  { id: "artiste", label: "Espace Artiste" },
  { id: "label", label: "Espace Label" },
];

/* Zones de veille (sélecteur région — actif en mode PRO). */
const REGIONS = [
  { id: "fr", label: "France" },
  { id: "uk", label: "Royaume-Uni" },
  { id: "us", label: "États-Unis" },
  { id: "eu", label: "Europe" },
  { id: "latam", label: "Amérique latine" },
  { id: "afrique", label: "Afrique" },
  { id: "monde", label: "Monde" },
];

/* ============================================================
   DOSSIERS DE DÉMONSTRATION — niveau expert, étudiables.
   ============================================================ */
const DEMO_DOSSIERS = {
  "Rap FR": {
    business: {
      resume: "Le rap est, depuis le milieu des années 2010, le premier genre consommé en France. Il pèse près d'un titre sur deux dans le Top streaming et structure désormais l'ensemble du marché phonographique national, au point que les majors ont reconfiguré leurs A&R, leurs équipes marketing et leurs grilles de signature autour de lui.",
      analyse: "Le modèle économique du rap FR repose sur un triptyque : un socle de streaming massif (le genre est le plus gros pourvoyeur de flux audio du pays), un live en pleine montée en gamme (passage des Zéniths aux Arenas et stades pour les têtes d'affiche), et un merchandising/branding devenu un poste de marge à part entière. La singularité française tient à la précocité de la bascule streaming : le rap s'est imposé sans radio ni télé grand public, par la prescription algorithmique (playlists éditoriales Spotify/Deezer, YouTube) et la viralité réseaux. Conséquence structurelle : la valeur s'est déplacée de l'objet (l'album) vers le flux et l'événement, ce qui réduit la dépendance aux avances des labels et explique l'inversion du rapport de force contractuel (voir section Contrats). Le retour du physique est paradoxal mais réel : vinyles et box CD ne sont plus des produits de masse mais des objets de collection à forte marge, vendus à un public fan déjà 100 % streaming, et utilisés comme leviers de premières semaines (chart impact).",
      chiffres: [
        { label: "Part du Top 200 albums France", valeur: "≈ 50 %", tendance: "stable" },
        { label: "Part du streaming dans la conso rap", valeur: "≈ 82 %", tendance: "up" },
        { label: "Ventes vinyle rap FR (volume)", valeur: "+20 à +25 %/an", tendance: "up" },
        { label: "1ères semaines Top albums", valeur: "30–120k éq. ventes", tendance: "stable" },
        { label: "Poids singles vs albums (conso)", valeur: "≈ 70 / 30", tendance: "up" },
        { label: "Revenu live d'un Top artiste", valeur: "1er poste (>50 %)", tendance: "up" },
      ],
      formats: { streaming: "82 %", vinyle: "6 %", cd: "9 %", autres: "3 %" },
      streamingEco: "À ≈ 0,003–0,005 € par écoute reversé au détenteur du master, 1 million de streams génère grossièrement 3 000–5 000 € bruts AVANT répartition label/artiste/édition. Un Top single français fait 20–80 M de streams sur sa première année : l'enjeu n'est donc pas le titre isolé mais le catalogue cumulé et la régularité de sortie (logique de 'feed' algorithmique plutôt que d'album-événement).",
      moteurs: [
        "Prescription algorithmique : les playlists éditoriales font et défont les carrières plus que les médias.",
        "Cadence de sortie élevée (singles fréquents) pour nourrir l'algorithme et rester en playlist.",
        "Live haut de gamme : la billetterie Arena/festival est devenue le vrai centre de profit.",
        "Diaspora francophone (Belgique, Suisse, Maghreb, Afrique de l'Ouest, Québec) : marché naturel d'export.",
      ],
      marchesCles: ["France", "Belgique", "Suisse", "Maghreb (diaspora)", "Afrique de l'Ouest francophone", "Québec"],
      revenus: "Premier marché national du rap non-anglophone au monde. Un artiste du Top tier génère un ordre de grandeur de 2–8 M€/an toutes sources confondues (streaming, live, merch, brand deals, édition), avec une part live et merch en forte croissance relative face au streaming pur.",
    },
    contrats: {
      resume: "Le rap FR a opéré l'une des inversions de rapport de force les plus marquées de l'industrie : les artistes établis signent désormais en licence ou en distribution et conservent leurs masters. Le contrat d'artiste classique (cession des masters) ne concerne plus, en pratique, que les nouveaux entrants sans audience préalable.",
      analyse: "La mécanique-clé à comprendre est la récupération (recoupment) : une avance n'est pas un cadeau, c'est un prêt récupérable sur les royalties de l'artiste. Tant que l'avance et les frais recoupables (marketing, clips, parfois studio) ne sont pas remboursés par les ventes/streams, l'artiste ne touche rien au-delà de l'avance. D'où l'intérêt, pour un artiste qui a déjà une audience, de prendre une avance plus faible mais un taux de royalty plus élevé (licence/distribution) plutôt qu'une grosse avance à 15 % non recoupée pendant des années. Deuxième pilier souvent négligé : la distinction master / édition. Le master, c'est l'enregistrement (le label l'exploite). L'édition, c'est la composition (paroles + musique), gérée par la Sacem et un éditeur : elle génère des droits d'auteur (Sacem) ET des droits d'édition, totalement distincts des royalties master. Céder son édition dans le même deal que son master est l'erreur classique : ce sont deux négociations, deux flux de revenus, à séparer absolument.",
      types: [
        { nom: "Contrat d'artiste (label major/indé)", royalty: "15–22 %", avance: "10–80 k€", usage: "Nouveaux artistes sans audience. Le label finance tout et détient les masters (souvent à vie ou longue durée). Avance recoupable." },
        { nom: "Licence", royalty: "50–65 %", avance: "50–300 k€", usage: "Standard du rap FR établi : l'artiste produit, le label exploite 5–10 ans, puis les masters reviennent à l'artiste. Le meilleur équilibre risque/contrôle." },
        { nom: "Distribution", royalty: "70–85 %", avance: "0–50 k€", usage: "Artistes/labels autonomes (type 92i). Le distributeur (Believe, IDOL) place la musique et prend un % sans détenir les masters." },
        { nom: "Deal 360", royalty: "Variable (15–50 %)", avance: "Élevée", usage: "Le label prend un % sur live, merch, image, édition en échange d'un investissement global. À éclater ligne par ligne — chaque flux se négocie séparément." },
        { nom: "DIY / Indépendant total", royalty: "≈ 100 % (master)", avance: "Aucune", usage: "DistroKid/TuneCore + TikTok. Voie d'entrée standard : on construit l'audience seul, puis on négocie en position de force." },
      ],
      recoupment: "Exemple chiffré : avance de 100 k€ à 18 % de royalty. Si l'artiste génère 500 k€ de revenus master, le label récupère d'abord son avance + frais recoupables avant que l'artiste ne touche son pourcentage au-delà. En licence à 55 %, le même artiste touche plus vite et davantage, au prix d'une avance plus faible et d'un autofinancement initial.",
      edition: "Droit d'auteur Sacem : 50 % minimum à l'auteur-compositeur, incompressible. Droits voisins (master) gérés par la SCPP/SPPF. Trois flux distincts à ne pas confondre : (1) royalties master (label), (2) droits d'auteur Sacem (édition), (3) droits voisins. Le sync (pub, séries, jeux) paie souvent mieux à l'acte que le streaming et relève de l'édition + master conjointement.",
      splits: "Master : 50–85 % artiste selon le deal. Édition : 50 % auteur incompressible côté Sacem. Featurings : split au cas par cas (souvent 50/50 sur le titre, ou fee fixe + points). Producteurs/beatmakers : 3–5 points (% du master) + parfois part d'édition s'ils sont crédités compositeurs.",
      conseils: [
        "Séparer impérativement la négociation master et la négociation édition — ce sont deux contrats, deux flux.",
        "Privilégier la licence à durée limitée (5–7 ans) avec clause de retour des masters plutôt que la cession définitive.",
        "Construire l'audience AVANT de signer : chaque tranche de 100k auditeurs mensuels change l'ordre de grandeur de l'avance ET améliore le taux.",
        "Vérifier le périmètre des frais recoupables : marketing recoupable ou non ? clips ? C'est là que se joue la vraie rentabilité.",
        "Sur un 360, refuser un % global flou : exiger un taux distinct par flux (live, merch, édition) avec justification de l'apport label sur chacun.",
      ],
    },
    evolution: {
      resume: "Après une décennie de domination trap puis drill, le rap FR entre dans une phase d'hybridation accélérée (afro-drill, jersey club, R&B mélo) doublée d'un revival boom bap en contre-tendance, sur fond d'irruption de l'IA générative comme nouveau sujet de friction économique et éthique.",
      analyse: "La trajectoire du rap FR illustre une loi générale des genres : alternance entre phases d'expansion (un son dominant capte le mainstream) et phases de fragmentation (lassitude, retour de niches). On est aujourd'hui en pleine fragmentation post-drill : le son drill reste dominant en volume mais n'est plus prescripteur de nouveauté, ce qui ouvre des fenêtres pour des sous-genres montants. Le moteur de fond reste sociologique et technologique : TikTok raccourcit les formats et accélère les cycles (un son peut exploser et saturer en 3 mois), tandis que la prescription algorithmique récompense la régularité plutôt que l'album-manifeste. L'enjeu structurant des 24 prochains mois est l'IA : morceaux entièrement générés accumulant des centaines de milliers de vues, voix clonées, beats IA — la question n'est plus technique mais contractuelle (qui possède quoi ?) et déontologique (transparence). C'est le prochain champ de bataille réglementaire du secteur.",
      timeline: [
        { periode: "1990–1998", evenement: "Âge d'or fondateur : IAM, NTM, Ministère AMER, génération Skyrock. Le rap s'installe comme contre-culture urbaine et entre dans l'industrie." },
        { periode: "2001–2012", evenement: "Crise du disque : le rap survit par le mixtape game, la rue et le street marketing (Booba, Rohff, Sefyu, La Fouine). Modèle économique sous tension." },
        { periode: "2013–2018", evenement: "Révolution streaming : PNL, Jul, Damso, Nekfeu. Le rap devient le genre n°1 sans passer par les médias traditionnels — la playlist remplace la radio." },
        { periode: "2019–2023", evenement: "Vague drill et explosion des certifications : Gazo, Ninho, Freeze Corleone. Le rap truste ≈ 50 % du Top albums et professionnalise ses labels d'artistes." },
        { periode: "2024–2026", evenement: "Hybridation totale (afro-drill, jersey, R&B mélo), revival boom bap, montée des scènes de province et premiers morceaux IA non signalés." },
      ],
      tendances: [
        { nom: "Afro-drill", statut: "montant", description: "Fusion drill + mélodies et percussions afro, portée par la jeune génération franco-africaine — créneau type beat le plus demandé sur BeatStars/YouTube." },
        { nom: "Drill 'sèche' FR", statut: "dominant", description: "Toujours dominante en volume mainstream, mais premiers signes nets d'essoufflement et de saturation sonore — n'est plus prescriptrice de nouveauté." },
        { nom: "Boom bap revival", statut: "montant", description: "Contre-tendance portée par la lassitude de l'uniformité. Playlists éditoriales 'boom bap essentials' et jeunes auditeurs redécouvrent le format texte/sample." },
        { nom: "Rap mélo / R&B trap", statut: "dominant", description: "Le format playlist/radio par excellence : croisement assumé avec la pop urbaine, fort potentiel sync et crossover." },
        { nom: "Jersey club / drill jersey", statut: "montant", description: "Importé des US, tempo rapide et kicks caractéristiques — niche TikTok à fort potentiel viral." },
      ],
      signauxFaibles: [
        "Morceaux générés par IA diffusés sans signalement (un cas notoire d'artiste majeur) — premier point de friction éthique et contractuel de la scène.",
        "Scènes locales de province (Lyon, Marseille, Bordeaux) documentées sur TikTok via open mics et freestyles, identifiées comme prochains viviers.",
        "Montée des formats ultra-courts (< 2 min) calibrés pour la boucle TikTok, au détriment de la structure couplet/refrain classique.",
        "Premiers labels d'artistes qui internalisent l'édition pour capter le 3e flux de revenus (et non plus seulement master + live).",
      ],
      predictions: [
        "Un cadre (charte de label, mention obligatoire, ou litige fondateur) sur la transparence de l'IA émergera sous 12–18 mois.",
        "2–3 artistes surprises issus des scènes locales de province perceront d'ici fin 2026 via TikTok avant tout deal.",
        "Le vinyle rap FR continuera de progresser comme produit de collection malgré un public 100 % streaming — outil de chart impact assumé.",
        "Consolidation des labels d'artistes : montée en compétence éditoriale et booking internalisé.",
      ],
    },
    acteurs: {
      analyse: "La chaîne de valeur du rap FR s'est aplatie : entre l'artiste et l'auditeur, les intermédiaires historiques (maison de disques, radio, distributeur physique) ont perdu en pouvoir au profit des plateformes (Spotify/Deezer/YouTube) et des distributeurs numériques (Believe, IDOL). Le pouvoir se concentre désormais sur trois points de contrôle : la prescription (qui place en playlist), la distribution numérique (qui place sur les plateformes et avance la trésorerie), et le booking/live (qui contrôle l'accès aux salles et festivals). Pour un nouvel entrant — producteur, entrepreneur ou artiste — l'opportunité se situe là où ces intermédiaires sont les plus faibles : la production (type beats), la supervision sync (encore peu structurée en France), et les niches sous-servies (boom bap, afro-drill) avant leur saturation.",
      labelsGroupes: [
        { groupe: "Universal Music France", type: "Major", labels: [
          { nom: "Capitol Music France", note: "Pop urbaine & rap mainstream" },
          { nom: "Def Jam France", note: "Rap/urbain, héritage hip-hop" },
          { nom: "Polydor", note: "Variété & crossover" },
          { nom: "Barclay", note: "Catalogue & développement d'artistes" },
        ]},
        { groupe: "Warner Music France", type: "Major", labels: [
          { nom: "Rec. 118", note: "Label rap phare (Ninho et al.)" },
          { nom: "Warner Music France", note: "Structure principale" },
        ]},
        { groupe: "Sony Music France", type: "Major", labels: [
          { nom: "Columbia France", note: "Rap & pop urbaine" },
          { nom: "Sony Music France", note: "Structure principale" },
        ]},
        { groupe: "Labels d'artistes & indépendants", type: "Indépendant", labels: [
          { nom: "92i", note: "Label de Booba" },
          { nom: "Tous des Bandits", note: "Indé influent" },
          { nom: "Foufoune Palace", note: "Indé / alternatif" },
        ]},
        { groupe: "Distribution numérique", type: "Distributeur", labels: [
          { nom: "Believe", note: "Distributeur n°1 du rap FR indépendant" },
          { nom: "IDOL", note: "Distribution indé premium" },
          { nom: "Wagram Music", note: "Distribution & label" },
        ]},
      ],
      artistes: [
        { nom: "Timar", note: "Rookie de l'année selon la presse — trap alternative à textes, créneau Josman. Album Requiem salué pour sa maîtrise textuelle et sa voix haut perchée." },
        { nom: "Theodora", note: "Seule artiste à réunir des publics qui d'ordinaire se mélangent peu — crossover pop/rap massif, Mega BBL dans le Top albums." },
        { nom: "La Rvfleuse", note: "Drill sèche au flow chirurgical, figure féminine majeure du créneau, Zénith programmé — preuve d'un public live solide." },
        { nom: "L2B", note: "Trajectoire drill explosive, viralité TikTok constante — archétype de la percée algorithmique rapide." },
      ],
      medias: ["Booska-P", "Yard", "Raplume", "Mouv'", "Konbini", "Genius France", "Clique TV"],
      opportunites: [
        { type: "type beat", description: "Drill sèche FR et afro-drill : les deux créneaux les plus demandés sur YouTube/BeatStars. Pour un beatmaker FL Studio, c'est le point d'entrée le plus liquide du marché." },
        { type: "sync", description: "Le rap FR entre massivement dans la pub, les séries et le sport français. La supervision musicale manque d'instrumentaux clearés (master + édition) prêts à l'usage — niche B2B sous-exploitée." },
        { type: "niche", description: "Le boom bap revival manque cruellement de beatmakers FR identifiés : fenêtre de positionnement de 12–18 mois avant saturation." },
        { type: "export", description: "La diaspora francophone (Afrique de l'Ouest, Québec, Belgique) est un marché d'export naturel encore peu travaillé en stratégie de release coordonnée." },
      ],
      playlist: {
        bpm: "70–90 (trap/mélo) · 130–145 (drill)",
        moods: ["sombre", "mélancolique", "énergique", "introspectif", "nocturne"],
        references: ["Ninho", "Gazo", "Timar", "Theodora", "Josman", "Damso"],
        sonorites: "808 glissantes (slides), mélodies piano/guitare sombres et nappes minimales, voix auto-tunées en couches. Drill : hi-hats en triolets, kicks décalés, 808 agressives. Mélo : arpèges cristallins, reverb large, topline chantée.",
      },
    },
    annuaire: {
      avertissement: "Annuaire de canaux PUBLICS et professionnels (sites officiels, comptes vérifiés, portails de soumission). Vérifiez chaque canal avant usage : il évolue. Aucun numéro personnel ni contact privé n'est listé — la collecte de coordonnées privées doit passer par votre réseau, LinkedIn, ou une base pro (Chartmetric/Soundcharts). La version serveur (API payante) vérifie et actualise ces contacts automatiquement.",
      categories: [
        { categorie: "Labels & A&R — soumission de démos", entrees: [
          { nom: "Rec. 118 (Warner)", canal: "warnermusic.fr", reseau: "@warnermusicfrance", contact: "Soumission via portail / réseau A&R" },
          { nom: "Capitol Music France", canal: "universalmusic.fr", reseau: "@capitolmusicfrance", contact: "Via portail label" },
          { nom: "92i", canal: "Réseaux officiels du label", reseau: "@92i", contact: "DM pro / management" },
        ]},
        { categorie: "Booking & tourneurs", entrees: [
          { nom: "Tourneurs spécialisés rap/urbain", canal: "Sites officiels des tourneurs (ex : Bleu Citron, Garorock prod.)", reseau: "—", contact: "Page contact pro / booking" },
          { nom: "Salles & Zéniths", canal: "Sites officiels des salles", reseau: "—", contact: "Service programmation" },
        ]},
        { categorie: "Médias & playlists prescripteurs", entrees: [
          { nom: "Booska-P", canal: "booska-p.com", reseau: "@booskap", contact: "Rubrique contact / presse" },
          { nom: "Raplume", canal: "raplume.fr", reseau: "@raplume", contact: "Contact via site" },
          { nom: "Mouv' (Radio France)", canal: "mouv.fr", reseau: "@mouv", contact: "Service antenne" },
          { nom: "Genius France", canal: "genius.com", reseau: "@geniusfrance", contact: "Éditorial via site" },
        ]},
        { categorie: "Distribution & services", entrees: [
          { nom: "Believe", canal: "believe.com", reseau: "@believemusic", contact: "Onboarding artistes via site" },
          { nom: "IDOL", canal: "idol.io", reseau: "@idol_io", contact: "Contact via site" },
          { nom: "DistroKid / TuneCore", canal: "distrokid.com / tunecore.com", reseau: "—", contact: "Self-service DIY" },
        ]},
      ],
      figures: "Les figures influentes (patrons de label, directeurs A&R, programmateurs, journalistes clés) se sourcent via LinkedIn et leurs comptes publics. La version serveur reconstruit un annuaire nominatif vérifié à partir de sources publiques + bases pro — non inclus dans la démo pour des raisons de fiabilité et de respect de la vie privée.",
    },
    artiste: {
      resume: "Pour un artiste rap FR en développement, la priorité n'est pas de signer vite mais de construire une audience défendable (streaming + TikTok) qui inverse le rapport de force au moment du deal. Le marché récompense la régularité de sortie et la signature artistique claire, plus que le coup unique.",
      conceptsASuivre: [
        { nom: "Cadence de sortie", description: "Nourrir l'algorithme : un single toutes les 4-6 semaines maintient la présence en playlist éditoriale et l'élan d'auditeurs mensuels, bien plus efficace qu'un album isolé." },
        { nom: "Identité sonore + visuelle cohérente", description: "Un univers reconnaissable (palette, type beat signature, ton) facilite la prescription algorithmique et la mémorisation. Le flou tue la découverte." },
        { nom: "Format TikTok-natif", description: "Penser le hook dès la composition : 15-30 s mémorisables, montée chantée ou punchline. Le titre sert la boucle, pas l'inverse." },
        { nom: "Data ownership", description: "Garder la main sur ses comptes (Spotify for Artists, Meta, TikTok) : ce sont tes actifs de négociation. Ne jamais les céder à un tiers sans contrat clair." },
      ],
      commsTendances: [
        "Storytelling de coulisses (studio, processus) : crée de l'attachement avant la sortie.",
        "Snippets en avant-première sur TikTok/Reels pour tester un titre avant de le finaliser.",
        "Collaborations croisées entre artistes émergents pour mutualiser les audiences.",
        "Réactivité aux trends/sons viraux sans diluer son identité (équilibre opportunisme/cohérence).",
      ],
      contratsConseilles: [
        { situation: "Moins de 50k auditeurs mensuels", recommandation: "Rester en DIY (DistroKid) ou distribution simple. Ne pas céder ses masters pour une petite avance — l'audience n'est pas assez forte pour négocier." },
        { situation: "50k–500k auditeurs, momentum réel", recommandation: "Viser la licence (5-7 ans, retour des masters) plutôt que le contrat d'artiste. Négocier le marketing recoupable ou non — c'est là que se joue la rentabilité." },
        { situation: "Forte demande de plusieurs labels", recommandation: "Mettre les labels en concurrence sur le taux ET le périmètre (marketing, clips, sync). Séparer impérativement la négociation édition de la négociation master." },
      ],
      developpement: [
        { etape: "Phase 1 — Identité", description: "Verrouiller l'univers sonore et visuel, sortir 3-4 titres cohérents pour poser une signature." },
        { etape: "Phase 2 — Traction", description: "Industrialiser la cadence, activer TikTok, viser l'entrée en playlists éditoriales et la barre des 100k auditeurs mensuels." },
        { etape: "Phase 3 — Levier", description: "Capitaliser l'audience pour négocier un deal favorable (licence) ou structurer son propre label d'artiste." },
        { etape: "Phase 4 — Diversification", description: "Live (premières parties → headline), merch, sync, édition internalisée : transformer l'audience en revenus multiples." },
      ],
      analyseMarche: "Le rap FR est un marché saturé en volume mais ouvert en niches : la drill mainstream est embouteillée, tandis que l'afro-drill, le boom bap revival et le rap mélo à textes offrent des espaces moins disputés. Pour un nouvel entrant, le différenciateur n'est pas la technique pure (le niveau moyen est très haut) mais la singularité de proposition et la maîtrise de la distribution algorithmique. La fenêtre la plus favorable se situe sur les sous-genres montants avant leur saturation : s'y positionner tôt vaut mieux que concurrencer le centre du marché.",
    },
    label: {
      resume: "Pour un label, le rap FR est le marché le plus liquide mais le plus concurrentiel : la valeur se capte en détectant tôt les artistes à audience naissante mais à momentum fort, avant que les majors ne s'alignent et fassent monter les enchères.",
      analyseSignature: "La stratégie A&R gagnante en rap FR n'est plus de signer des stars établies (trop chères, déjà autonomes) mais de repérer le momentum précoce : un artiste sous les 50k auditeurs avec une croissance TikTok à deux/trois chiffres vaut mieux qu'un artiste à 300k stagnant. Le signal le plus fiable n'est pas le volume absolu mais la dérivée : vitesse de croissance des auditeurs, taux de sauvegarde (saves), et conversion TikTok → Spotify.",
      ciblesSignature: {
        note: "DÉMO — données simulées illustratives. En mode PRO, ce tableau se remplit en direct via API data (Spotify for Artists / Chartmetric / Soundcharts) avec filtres < 10k et < 100k auditeurs.",
        lignes: [
          { archetype: "Profil afro-drill (Île-de-France)", auditeurs: "4,2k", momentum: "+185 % / 30j", sousGenre: "Afro-drill", signal: "Son viral TikTok en montée, 0 deal" },
          { archetype: "Profil rap mélo à textes (Sud)", auditeurs: "8,7k", momentum: "+90 % / 30j", sousGenre: "Rap mélo", signal: "Fort taux de saves, presse naissante" },
          { archetype: "Profil boom bap revival (Lyon)", auditeurs: "23k", momentum: "+60 % / 30j", sousGenre: "Boom bap", signal: "Niche peu disputée, public fidèle" },
          { archetype: "Profil drill féminine (Nord)", auditeurs: "61k", momentum: "+45 % / 30j", sousGenre: "Drill", signal: "Plafond proche, deal imminent probable" },
        ],
      },
      hitsMomentum: [
        { titre: "Son afro-drill viral (type)", artiste: "Émergent non signé", signal: "Boucle TikTok 30s, +200k vidéos/sem (simulé)" },
        { titre: "Remix jersey (type)", artiste: "Collectif local", signal: "Montée régionale, pas encore en playlist nationale" },
        { titre: "Freestyle boom bap (type)", artiste: "Rookie province", signal: "Buzz YouTube, fort engagement commentaires" },
      ],
      sousCategories: [
        { nom: "Afro-drill", statut: "montant", description: "Le créneau à cibler en priorité : forte demande, peu de labels positionnés, viralité TikTok native." },
        { nom: "Boom bap revival", statut: "montant", description: "Niche à faible concurrence A&R, public fidèle et qualitatif — idéal pour un label de niche identitaire." },
        { nom: "Drill jersey", statut: "montant", description: "Importé des US, tempo rapide, potentiel viral fort mais fenêtre courte avant saturation." },
      ],
    },
  },

  "Drum & Bass": {
    business: {
      resume: "La drum & bass vit sa plus forte renaissance commerciale depuis vingt ans. Née niche club britannique, elle est devenue un marché mondial en croissance à deux chiffres, propulsée par TikTok et un crossover pop assumé (le 174 BPM entre régulièrement dans les charts UK), avec des festivals dédiés à guichets fermés.",
      analyse: "L'économie de la D&B est structurellement différente de celle du rap : c'est une économie de scène et de club avant d'être une économie de catalogue. Le centre de gravité du revenu est le live (cachets DJ, festivals, club nights), le streaming jouant un rôle de découverte et de crédibilité plutôt que de poste de profit majeur pour la plupart des artistes. La conséquence directe est un écosystème de labels indépendants puissants (Hospital, Critical, Shogun) qui fonctionnent comme des marques-curatrices et des agences de booking autant que comme des éditeurs phonographiques. Le vinyle y conserve une centralité culturelle unique (dubplates, pressages limités, culture du DJ qui 'teste' en club avant sortie) : c'est la musique électronique où la part physique reste la plus élevée. La renaissance actuelle ajoute une couche pop : des voix féminines sur des productions 174 BPM ont fait basculer le genre du club vers le chart, créant une tension entre la base puriste et un nouveau public mainstream issu de TikTok.",
      chiffres: [
        { label: "Croissance streams mondiale", valeur: "+25 à +30 %/an", tendance: "up" },
        { label: "Part dans le marché UK dance", valeur: "≈ 15–20 %", tendance: "up" },
        { label: "Singles D&B charts UK", valeur: "Record décennal", tendance: "up" },
        { label: "Part du revenu issue du live (DJ)", valeur: "≈ 60–70 %", tendance: "stable" },
        { label: "Part physique (vinyle)", valeur: "La + élevée des électro", tendance: "up" },
      ],
      formats: { streaming: "75 %", vinyle: "12 %", cd: "3 %", autres: "10 %" },
      streamingEco: "Le streaming reste secondaire dans la monétisation D&B : un titre club peut tourner des années en sets et générer l'essentiel de sa valeur en bookings plutôt qu'en flux. La logique économique privilégie le single/EP régulier (entretien de la présence en club et en playlist spécialisée) plutôt que l'album. Le revenu sync (jeux vidéo, sport, pub énergie) est proportionnellement plus important que dans d'autres genres.",
      moteurs: [
        "Live et clubbing : cœur du modèle, le booking DJ pèse plus que le streaming.",
        "Crossover pop TikTok : nouvelles voix 174 BPM qui ouvrent le genre au mainstream et au chart.",
        "Culture vinyle/dubplate : objet de rareté et outil marketing (exclusivité testée en club).",
        "Sync : standard pour les jeux de course/sport et les pubs à forte énergie.",
      ],
      marchesCles: ["Royaume-Uni", "République tchèque", "Pays-Bas", "Australie / NZ", "Allemagne", "Brésil (émergent)"],
      revenus: "Marché centré sur l'événementiel : un headliner D&B tire 60–70 % de ses revenus des cachets DJ et de la tournée. Les labels-marques (Hospital, etc.) monétisent autant la night et le booking que la sortie phonographique.",
    },
    contrats: {
      resume: "L'écosystème D&B est dominé par des labels indépendants historiques fonctionnant au single/EP, avec des deals courts, des splits proches du 50/50 et des masters souvent partagés. C'est l'un des genres les plus 'artist-friendly' de l'industrie, mais le vrai enjeu contractuel s'y déplace vers le booking.",
      analyse: "Dans la D&B, signer sur un label comme Hospital ou Critical n'a pas la même fonction que dans le rap ou la pop : on n'y signe pas d'abord pour une avance (souvent faible), mais pour la curation et l'accès. Le label est une marque qui valide l'artiste auprès des promoteurs et des DJ, et qui ouvre les portes du circuit live et festival. Le contrat phonographique (souvent un simple single/EP deal à 50 %) est donc presque secondaire face à la question : est-ce que ce label me donne accès à son agence de booking et à son réseau de nights ? D'où un conseil structurant : négocier le live et le booking au moins autant que la sortie. L'édition (publishing) est l'autre angle mort rentable : la D&B est très synchronisée (jeux, sport, pub) et garder son édition peut rapporter davantage que les royalties master sur la durée. Les remixes, eux, fonctionnent souvent au fee fixe (forfait) sans royalties — un modèle à connaître pour ne pas brader son travail.",
      types: [
        { nom: "Single / EP deal (label indé)", royalty: "≈ 50 %", avance: "0–5 k£", usage: "Le standard du genre : cession d'un titre/EP au label pour son audience, sa curation et sa crédibilité club. Deal court." },
        { nom: "Album deal", royalty: "25–50 %", avance: "5–40 k£", usage: "Réservé aux artistes installés. Inclut souvent un accompagnement live/booking — c'est là que se joue la vraie valeur." },
        { nom: "Licence exclusive limitée", royalty: "50–70 %", avance: "Faible", usage: "Cession 3–5 ans puis retour des masters. De plus en plus demandée par la nouvelle génération soucieuse de garder son catalogue." },
        { nom: "Remix (fee fixe)", royalty: "0 % (forfait)", avance: "500–3 000 £", usage: "Modèle dominant pour les remixes : un forfait, rarement des royalties. À négocier en points si le remix devient un hit." },
        { nom: "Self-release + distribution", royalty: "80–100 %", avance: "Aucune", usage: "Bandcamp + DistroKid. Viable grâce à la culture d'achat direct des fans D&B (dubplates, vinyles limités à forte marge)." },
      ],
      recoupment: "Les avances étant faibles, la problématique de recoupment est moins lourde que dans le rap. Le vrai 'investissement' du label est immatériel : sa marque et son réseau. L'artiste doit donc évaluer le deal à l'aune de l'accès procuré (booking, festivals, playlists) plutôt que du seul taux de royalty.",
      edition: "L'édition est l'angle rentable du genre : forte demande sync (jeux de course/sport, pubs énergie, trailers). Garder son publishing ou négocier un co-pub favorable peut dépasser, sur la durée, les revenus master. Les samples (breaks type 'amen') posent des questions de clearance : un break non clearé peut bloquer une sync lucrative.",
      splits: "Master : 50/50 artiste-label typique sur single. Édition souvent conservée par l'artiste (à protéger). Remixes : fee fixe sans royalties dans la majorité des cas. Collaborations DJ/MC : split au cas par cas, souvent 50/50 sur le titre.",
      conseils: [
        "Négocier l'accès à l'agence de booking du label autant que la sortie — c'est le vrai actif.",
        "Conserver l'édition : la D&B est très synchronisée, le publishing y est plus rentable que le streaming.",
        "Clearer les samples (breaks) en amont : une sync lucrative peut tomber à l'eau sur un break non autorisé.",
        "Exploiter les pressages vinyle limités (300–500) : marge directe vers le fan, à ne jamais céder entièrement au label.",
        "Sur un remix, demander des points si le morceau a un potentiel hit, plutôt que d'accepter systématiquement le forfait.",
      ],
    },
    evolution: {
      resume: "Du jungle des raves UK à la pop des charts, la D&B a bouclé un cycle de trente ans et touche aujourd'hui sa plus jeune audience historique, avec une tension croissante mais féconde entre puristes du club et nouvelle vague crossover.",
      analyse: "La D&B suit un cycle long de visibilité mainstream : pic d'exposition (fin 90s avec le jungle, fin 2000s avec le crossover EDM Pendulum/Chase & Status), repli en niche, puis nouveau pic. Le pic actuel (2022→) est inédit par son moteur : ce n'est pas un artiste-locomotive mais un format (le 174 BPM + voix pop) propulsé par TikTok, ce qui le rend à la fois explosif et fragile (un format viral sature plus vite qu'un artiste). En parallèle, un revival jungle nostalgique (breaks amen, esthétique 1994) capte la gen Z en quête d'authenticité, créant deux pôles complémentaires : un pôle pop/chart et un pôle underground/club. L'enjeu des prochains mois est la pérennisation : transformer l'engouement TikTok en base d'audience durable, et éviter l'effet 'mode' qui avait suivi le pic EDM des années 2010. Les hybridations émergentes (baile funk, amapiano) et l'internationalisation (Brésil, Inde) sont les vecteurs de renouvellement à surveiller.",
      timeline: [
        { periode: "1992–1997", evenement: "Naissance du jungle puis de la D&B dans les raves UK — Goldie, LTJ Bukem, Roni Size, label Metalheadz. Esthétique breakbeat + sub-bass." },
        { periode: "1998–2008", evenement: "Structuration des labels piliers : Hospital, RAM, Shogun. Ères liquid (mélodique) et neurofunk (sombre, technique) qui définissent les sous-genres." },
        { periode: "2009–2015", evenement: "Crossover EDM : Pendulum, Chase & Status, Netsky, Sub Focus portent le genre dans les grands festivals mainstream." },
        { periode: "2016–2021", evenement: "Repli en niche club après l'essoufflement EDM. Scène tchèque (Let It Roll) et jump-up underground maintiennent la flamme." },
        { periode: "2022–2026", evenement: "Renaissance TikTok : Nia Archives (jungle revival), Venbee, Kenya Grace (D&B-pop). Le 174 BPM entre dans la pop mondiale." },
      ],
      tendances: [
        { nom: "D&B-pop crossover", statut: "dominant", description: "Voix pop féminines sur productions 174 BPM — le format chart actuel (Venbee, Kenya Grace). Moteur principal de la visibilité mainstream." },
        { nom: "Jungle revival", statut: "montant", description: "Retour aux breaks amen et à l'esthétique 1994, porté par Nia Archives et la gen Z — pôle authenticité face au pôle pop." },
        { nom: "Jump-up", statut: "dominant", description: "Le son des clubs et festivals (basses 'wobble', énergie immédiate). Scène ultra-active (Hedex, K Motionz), public live fidèle." },
        { nom: "Liquid classique", statut: "declin", description: "Format playlist mélodique saturé, en perte de fraîcheur relative face au revival jungle et au crossover pop." },
        { nom: "Neurofunk / techy", statut: "dominant", description: "Pôle technique et sombre, base de connaisseurs stable — l'aile 'sérieuse' du genre côté production." },
      ],
      signauxFaibles: [
        "Scènes D&B émergentes hors UK : Brésil, Inde et Europe de l'Est en structuration rapide — futurs relais de croissance.",
        "Hybridations naissantes avec le baile funk et l'amapiano repérées sur SoundCloud — prochains croisements potentiels.",
        "Retour stratégique des dubplates exclusives comme outil marketing de rareté à l'ère du streaming.",
        "Montée de la D&B 'introspective' / ambient (sub-genre lent) calibrée pour le streaming passif et le focus/study.",
      ],
      predictions: [
        "Un titre D&B atteindra durablement le Top 5 mondial Spotify sous 18 mois si le format crossover tient.",
        "Les majors signeront ou s'allieront à 2–3 labels indés D&B historiques (rachats ou joint-ventures).",
        "Le revival jungle deviendra le créneau sample pack / type beat le plus rentable du genre.",
        "Internationalisation : un marché non-UK (Brésil ou Australie) émergera comme second pôle majeur.",
      ],
    },
    acteurs: {
      analyse: "La chaîne de valeur D&B est verticalement intégrée autour des labels-marques : Hospital, Critical ou Shogun ne sont pas que des éditeurs, ce sont des écosystèmes (label + booking + night + média + merch). Le pouvoir s'y concentre donc moins sur la prescription algorithmique (comme dans le rap) que sur l'accès au circuit live et la curation. Pour un nouvel entrant, les points d'entrée les plus ouverts sont : la production (instrus 174 BPM 'topline-ready' pour le crossover pop, très demandés), le sync (le genre est sous-exploité côté supervision hors UK), et le self-release vinyle (la culture d'achat direct des fans permet une marge sans intermédiaire). Le booking restant la clé du revenu, tout artiste sérieux doit penser 'scène' avant 'catalogue'.",
      labelsGroupes: [
        { groupe: "Indépendants historiques (piliers)", type: "Indépendant", labels: [
          { nom: "Hospital Records", note: "Label-marque + Hospitality (event/booking)" },
          { nom: "Critical Music", note: "Techy / neurofunk de référence" },
          { nom: "Shogun Audio", note: "Liquid / neurofunk premium" },
          { nom: "Metalheadz", note: "Label fondateur (Goldie)" },
          { nom: "1985 Music", note: "Label d'Alix Perez" },
        ]},
        { groupe: "Affiliés / rachetés par major", type: "Major", labels: [
          { nom: "RAM Records", note: "Racheté par BMG — pilier historique" },
        ]},
        { groupe: "Nouvelle génération / jump-up", type: "Indépendant", labels: [
          { nom: "Hi Jinx Records", note: "Jump-up moderne" },
          { nom: "Liondub International", note: "Jungle / ragga" },
        ]},
        { groupe: "Distribution spécialisée", type: "Distributeur", labels: [
          { nom: "Label Worx", note: "Distribution dance/électro (groupe Believe)" },
          { nom: "Believe / DistroKid", note: "Distribution numérique" },
        ]},
      ],
      artistes: [
        { nom: "Nia Archives", note: "Figure de proue du jungle revival, crossover critique et public, nommée au Mercury Prize — incarne le pont entre authenticité et mainstream." },
        { nom: "Venbee", note: "Incarnation du D&B-pop : streams massifs, audience TikTok largement hors scène club traditionnelle." },
        { nom: "Hedex", note: "Roi du jump-up nouvelle génération, sold out instantanés — preuve de la vitalité du pôle live/festival." },
        { nom: "Kenya Grace", note: "Auteure-interprète-productrice : démontre que le format DIY D&B-pop scale mondialement sans gros label." },
      ],
      medias: ["UKF (YouTube/label)", "DnB Allstars", "Hospitality", "Rinse FM", "r/DnB (Reddit)"],
      opportunites: [
        { type: "type beat", description: "Instrus 174 BPM 'chantables' (topline-ready) pour le crossover pop : le créneau production le plus demandé du moment, à la croisée D&B/pop." },
        { type: "sync", description: "Jeux vidéo (racing, sport), pubs énergie et trailers : la D&B est un standard de supervision musicale, sous-exploité hors UK." },
        { type: "live", description: "Le format DJ + MC tourne avec des coûts de production minimaux : meilleure marge live des musiques électroniques pour un artiste autonome." },
        { type: "niche", description: "Self-release vinyle limité : la culture d'achat direct des fans permet une marge sans intermédiaire, rare à l'ère du streaming." },
      ],
      playlist: {
        bpm: "170–178",
        moods: ["énergique", "euphorique", "nocturne", "nostalgique (jungle)", "introspectif (liquid)"],
        references: ["Nia Archives", "Venbee", "Hedex", "Chase & Status", "Sub Focus", "Goldie"],
        sonorites: "Breaks rapides (amen, two-step), basses reese ou sub roulantes, pads atmosphériques, vocals pitchés/chops. Structure build/drop permanente. Jungle : breaks crus + ragga vocals ; liquid : nappes mélodiques ; neurofunk : design sonore sombre et technique.",
      },
    },
    annuaire: {
      avertissement: "Annuaire de canaux PUBLICS et professionnels (sites officiels, comptes vérifiés, portails de soumission). Vérifiez chaque canal avant usage. Aucun numéro personnel ni contact privé n'est listé — la collecte de coordonnées privées passe par votre réseau, LinkedIn, ou une base pro. La version serveur (API payante) vérifie et actualise ces contacts automatiquement.",
      categories: [
        { categorie: "Labels & démos (demo submission)", entrees: [
          { nom: "Hospital Records", canal: "hospitalrecords.com", reseau: "@hospitalrecords", contact: "Demo policy sur le site" },
          { nom: "Critical Music", canal: "criticalmusic.com", reseau: "@criticalmusic", contact: "Demo submission via site" },
          { nom: "Shogun Audio", canal: "shogunaudio.co.uk", reseau: "@shogunaudio", contact: "Contact / demos via site" },
        ]},
        { categorie: "Booking & événements", entrees: [
          { nom: "Hospitality (events)", canal: "hospitalitydnb.com", reseau: "@hospitality", contact: "Booking via site" },
          { nom: "Let It Roll (festival)", canal: "letitroll.eu", reseau: "@letitrollofficial", contact: "Programmation festival" },
        ]},
        { categorie: "Médias & playlists", entrees: [
          { nom: "UKF", canal: "ukf.com", reseau: "@ukf", contact: "Soumission via plateforme" },
          { nom: "DnB Allstars", canal: "dnballstars.co.uk", reseau: "@dnballstars", contact: "Contact via site" },
          { nom: "Rinse FM", canal: "rinse.fm", reseau: "@rinsefm", contact: "Programmation radio" },
        ]},
        { categorie: "Distribution & services", entrees: [
          { nom: "Label Worx", canal: "labelworx.com", reseau: "—", contact: "Distribution dance via site" },
          { nom: "Bandcamp", canal: "bandcamp.com", reseau: "@bandcamp", contact: "Self-release direct fans" },
        ]},
      ],
      figures: "Les fondateurs de label, bookers et résidents radio se sourcent via LinkedIn et leurs comptes publics. La version serveur reconstruit un annuaire nominatif vérifié — non inclus dans la démo pour des raisons de fiabilité et de vie privée.",
    },
    artiste: {
      resume: "En D&B, un artiste se construit d'abord par la scène et la crédibilité club, pas par le catalogue streaming. Le dubplate testé en club, le soutien d'un label-marque et la présence en festival pèsent plus qu'un gros chiffre de streams.",
      conceptsASuivre: [
        { nom: "Tester en club avant de sortir", description: "La culture du dubplate : faire jouer un titre en set par des DJ établis valide le morceau et crée la demande avant la sortie officielle." },
        { nom: "Viser un label-marque", description: "Signer sur Hospital, Critical ou Shogun n'apporte pas tant une avance qu'une curation et un accès au circuit live/festival — c'est l'actif réel." },
        { nom: "Maîtriser un sous-genre", description: "Liquid, neurofunk, jump-up, jungle : se positionner clairement sur un courant facilite la prescription et l'identité auprès des bookers." },
        { nom: "Format crossover 174 BPM", description: "Pour viser le mainstream/playlist : une topline chantée sur production D&B ouvre la porte du chart, mais ne sacrifie pas la base club." },
      ],
      commsTendances: [
        "Vidéos de sets et live clips (énergie de la foule) : meilleur vecteur d'image que le clip studio.",
        "Exclusivités dubplate annoncées comme événements rares pour créer la demande.",
        "Présence sur les chaînes média-labels (UKF, DnB Allstars) qui font office de prescription.",
        "Collaborations DJ/MC pour capter les deux publics (producteurs et clubbers).",
      ],
      contratsConseilles: [
        { situation: "Premiers EP, peu connu", recommandation: "Single/EP deal sur un label respecté pour la crédibilité et l'accès booking, même avec une avance faible. L'accès vaut plus que le cash." },
        { situation: "Artiste installé en club", recommandation: "Négocier prioritairement l'accès à l'agence de booking du label, pas seulement la sortie. Garder l'édition (sync rentable)." },
        { situation: "Remix demandé", recommandation: "Si potentiel hit, demander des points plutôt que le forfait fixe habituel. Clearer les samples (breaks) en amont." },
      ],
      developpement: [
        { etape: "Phase 1 — Son & sous-genre", description: "Maîtriser un courant identifiable, produire des dubplates testables en club." },
        { etape: "Phase 2 — Crédibilité label", description: "Décrocher des sorties sur des labels respectés, entrer dans les sets des DJ établis." },
        { etape: "Phase 3 — Live", description: "Transformer la crédibilité en bookings (clubs → festivals), centre de revenu du genre." },
        { etape: "Phase 4 — Crossover (optionnel)", description: "Explorer le format 174 BPM chanté pour viser le chart, sans perdre la base club." },
      ],
      analyseMarche: "La D&B vit un pic de visibilité mainstream porté par TikTok et le crossover pop, ce qui ouvre deux voies distinctes : la voie chart (174 BPM + voix pop, très exposée mais volatile) et la voie club/underground (jungle revival, jump-up, neurofunk, plus durable). Pour un artiste, le choix stratégique est clair : la voie club construit une carrière longue et défendable par le live, la voie crossover offre une exposition rapide mais fragile. Les deux ne s'excluent pas, mais mélanger les signaux dilue l'identité auprès des bookers comme des playlists.",
    },
    label: {
      resume: "Pour un label D&B, la valeur se capte moins par le streaming que par la curation et le booking : signer tôt un producteur identifié sur un sous-genre montant, puis l'intégrer à l'écosystème night/festival du label.",
      analyseSignature: "L'A&R en D&B repose sur l'oreille club et le réseau DJ plus que sur la data pure : un titre qui tourne dans les sets des DJ de référence vaut un signal d'achat. Néanmoins, la dérivée streaming (croissance rapide d'un petit producteur, fort taux de saves sur SoundCloud/Bandcamp) complète utilement la détection. Le créneau le plus rentable à cibler aujourd'hui : les producteurs du revival jungle et du crossover 174 BPM 'topline-ready'.",
      ciblesSignature: {
        note: "DÉMO — données simulées illustratives. En mode PRO, ce tableau se remplit en direct via API data (Spotify / Beatport / SoundCloud / Chartmetric) avec filtres < 10k et < 100k auditeurs.",
        lignes: [
          { archetype: "Producteur jungle revival (UK)", auditeurs: "3,8k", momentum: "+220 % / 30j", sousGenre: "Jungle", signal: "Soutien DJ établis en set, 0 deal" },
          { archetype: "Profil 174 crossover (toplines)", auditeurs: "9,1k", momentum: "+130 % / 30j", sousGenre: "D&B-pop", signal: "Topline virale TikTok, recherché" },
          { archetype: "Producteur neurofunk (CZ)", auditeurs: "27k", momentum: "+50 % / 30j", sousGenre: "Neurofunk", signal: "Base technique fidèle, niche stable" },
          { archetype: "DJ jump-up (festival)", auditeurs: "72k", momentum: "+40 % / 30j", sousGenre: "Jump-up", signal: "Fort live, plafond proche" },
        ],
      },
      hitsMomentum: [
        { titre: "Edit jungle amen (type)", artiste: "Producteur émergent", signal: "Tourne dans les sets, +150k plays SoundCloud (simulé)" },
        { titre: "Topline 174 (type)", artiste: "Voix non signée", signal: "Boucle TikTok en montée, recherchée par labels" },
        { titre: "Roller liquid (type)", artiste: "Newcomer", signal: "Playlist spécialisée, engagement fort" },
      ],
      sousCategories: [
        { nom: "Jungle revival", statut: "montant", description: "Le créneau prioritaire : esthétique 1994, public gen Z, peu de labels positionnés sur les nouveaux producteurs." },
        { nom: "D&B-pop / 174 crossover", statut: "montant", description: "Fort potentiel chart via toplines virales — fenêtre ouverte mais concurrence des majors qui arrivent." },
        { nom: "Neurofunk / techy", statut: "dominant", description: "Base de connaisseurs stable et fidèle, idéal pour un label de niche technique à forte rétention." },
      ],
    },
  },
};

/* ============================================================
   PROMPTS DE RECHERCHE — version approfondie (serveur).
   ============================================================ */
function buildPrompt(sectionId, genre, family) {
  const ctx = `Tu es un expert senior de l'industrie musicale (A&R, business affairs, juriste musical, data analyste streaming). Tu produis un dossier de niveau professionnel, étudiable par des cadres de l'industrie : précis, chiffré, nuancé, jamais vague. Genre analysé : "${genre}" (famille : ${family}). Date : ${new Date().toLocaleDateString("fr-FR")}. Recherche le web (plusieurs sources récentes et fiables) avant de répondre. Réponds UNIQUEMENT avec un objet JSON valide, sans markdown, sans backticks, sans texte avant/après. Textes en français. Les champs "analyse" doivent faire 4 à 6 phrases d'analyse de fond (mécanismes économiques, causalités, enjeux), pas un simple résumé.`;
  const prompts = {
    business: `${ctx}
Schéma exact : {"resume":"2-3 phrases de cadrage","analyse":"analyse de fond du modèle économique du genre (4-6 phrases : d'où vient l'argent, structure des revenus, spécificités)","chiffres":[{"label":"...","valeur":"...","tendance":"up|down|stable"}],"formats":{"streaming":"%","vinyle":"%","cd":"%","autres":"%"},"streamingEco":"explication chiffrée de l'économie du streaming pour ce genre (par-stream, volumes typiques)","moteurs":["4 moteurs de croissance/revenu"],"marchesCles":["pays/régions"],"revenus":"taille et dynamique du marché du genre, ordres de grandeur de revenus d'un top artiste"}
5-6 chiffres clés.`,
    contrats: `${ctx}
Schéma exact : {"resume":"2 phrases","analyse":"analyse de fond des mécaniques contractuelles du genre (4-6 phrases : recoupment, master vs édition, rapport de force)","types":[{"nom":"type de deal","royalty":"% artiste","avance":"fourchette","usage":"quand/pour qui"}],"recoupment":"explication concrète et chiffrée de la récupération d'avance dans ce genre","edition":"explication des droits d'édition/publishing (Sacem, sync, splits) pour ce genre","splits":"répartition master/édition/featuring/producteur","conseils":["5 conseils de négociation propres au genre"]}
Couvre 5 types de deals adaptés aux pratiques réelles du genre.`,
    evolution: `${ctx}
Schéma exact : {"resume":"2 phrases","analyse":"analyse de fond de la dynamique du genre (4-6 phrases : cycles, moteurs sociologiques/technologiques, tensions)","timeline":[{"periode":"année(s)","evenement":"étape clé détaillée"}],"tendances":[{"nom":"...","statut":"montant|dominant|declin","description":"..."}],"signauxFaibles":["4 signaux faibles récents"],"predictions":["4 prédictions 12-24 mois"]}
Timeline : 5 étapes des origines à aujourd'hui. Tendances : 5 courants actuels réels.`,
    acteurs: `${ctx}
Schéma exact : {"analyse":"analyse de la chaîne de valeur du genre (4-6 phrases : qui capte la valeur, points de contrôle, opportunités)","labelsGroupes":[{"groupe":"maison-mère ou catégorie (ex: Universal Music, Indépendants, Distribution)","type":"Major|Indépendant|Distributeur","labels":[{"nom":"label","note":"spécialité"}]}],"artistes":[{"nom":"artiste qui monte","note":"pourquoi, détaillé"}],"medias":["médias/playlists de référence"],"opportunites":[{"type":"sync|type beat|niche|live|export","description":"concrète et actionnable"}],"playlist":{"bpm":"fourchette","moods":["4-5 moods"],"references":["5-6 artistes référents"],"sonorites":"signature sonore détaillée"}}
Regroupe les labels par maison-mère (Universal/Warner/Sony) et catégories (indépendants, distribution). Artistes : 4 noms réels récents. Opportunités : 4.`,
    annuaire: `${ctx}
IMPORTANT : ne liste QUE des canaux PUBLICS et professionnels (sites officiels, comptes sociaux vérifiés, portails de soumission de démos, pages contact presse). N'invente JAMAIS de numéro de téléphone personnel, d'email privé ou de coordonnée non publique. Si une info n'est pas publiquement vérifiable, ne l'invente pas.
Schéma exact : {"avertissement":"phrase rappelant que ce sont des canaux publics à vérifier","categories":[{"categorie":"Labels & A&R|Booking|Médias & playlists|Distribution","entrees":[{"nom":"organisation","canal":"site officiel","reseau":"@handle public ou —","contact":"canal de contact public"}]}],"figures":"phrase expliquant comment sourcer les figures influentes (LinkedIn, comptes publics) sans divulguer de données privées"}`,
    artiste: `${ctx}
Place-toi comme conseiller de carrière d'artiste dans ce genre.
Schéma exact : {"resume":"2-3 phrases","conceptsASuivre":[{"nom":"...","description":"..."}],"commsTendances":["4 tendances de communication/marketing actuelles du genre"],"contratsConseilles":[{"situation":"palier d'audience","recommandation":"quel type de deal viser et pourquoi"}],"developpement":[{"etape":"phase","description":"..."}],"analyseMarche":"analyse de marché réelle pour un artiste qui veut percer dans ce genre (4-6 phrases : niches ouvertes, saturation, différenciateurs)"}`,
    label: `${ctx}
Place-toi comme directeur A&R conseillant un label sur qui signer dans ce genre.
Schéma exact : {"resume":"2-3 phrases","analyseSignature":"stratégie A&R gagnante (4-6 phrases : quels signaux détecter, dérivée vs volume)","ciblesSignature":{"note":"rappel que les chiffres précis nécessitent une API data live","lignes":[{"archetype":"profil d'artiste à cibler (pas un nom réel inventé)","auditeurs":"fourchette < 10k ou < 100k","momentum":"croissance estimée","sousGenre":"...","signal":"pourquoi le cibler"}]},"hitsMomentum":[{"titre":"type de son/hit en montée","artiste":"profil","signal":"signal TikTok/streaming"}],"sousCategories":[{"nom":"sous-genre émergent à cibler","statut":"montant|dominant|declin","description":"..."}]}
Pour ciblesSignature, utilise des ARCHÉTYPES de profils, pas des noms réels associés à des chiffres inventés.`,
  };
  return prompts[sectionId];
}

/* ============================================================
   APPEL API CLAUDE (fallback sans web search si refusé).
   ============================================================ */
async function callOnce(prompt, withTools) {
  const body = { model: CONFIG.MODEL, max_tokens: 1000, messages: [{ role: "user", content: prompt }] };
  if (withTools) body.tools = [{ type: "web_search_20250305", name: "web_search" }];
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (data.error) throw new Error(data.error.message || "Erreur API");
  if (!Array.isArray(data.content)) throw new Error("Réponse API inattendue");
  const text = data.content.filter((b) => b.type === "text").map((b) => b.text).join("\n");
  const clean = text.replace(/```json|```/g, "").trim();
  const start = clean.indexOf("{");
  const end = clean.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("Réponse non structurée");
  return JSON.parse(clean.slice(start, end + 1));
}
async function callClaude(prompt) {
  // PRO : si un serveur est branché, on l'utilise (la clé API vit côté serveur, jamais ici).
  if (CONFIG.SERVER_URL) {
    const r = await fetch(`${CONFIG.SERVER_URL}/api/section`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt }),
    });
    if (!r.ok) throw new Error(`Serveur ${r.status}`);
    const j = await r.json();
    return j.data ?? j;
  }
  // DÉMO / autonome : appel direct (Claude-in-artifact), avec repli sans recherche web.
  try {
    return await callOnce(prompt, true);
  } catch {
    return await callOnce(prompt + "\nSi tu ne peux pas faire de recherche web, réponds avec tes connaissances les plus récentes.", false);
  }
}

/* ---------- STOCKAGE PERSISTANT ---------- */
async function storageGet(key) {
  try { const r = await window.storage.get(key); return r ? JSON.parse(r.value) : null; } catch { return null; }
}
async function storageSet(key, value) {
  try { await window.storage.set(key, JSON.stringify(value)); } catch (e) { console.error(e); }
}
async function storageDelete(key) {
  try { await window.storage.delete(key); } catch (e) { console.error(e); }
}

/* ---------- EXPORT MARKDOWN (enrichi) ---------- */
function dossierToMarkdown(d) {
  const s = d.sections;
  let md = `# DOSSIER MUSICINTEL — ${d.genre}\n\n*Famille : ${d.family} · Généré le ${new Date(d.date).toLocaleString("fr-FR")}${d.demo ? " · MODE DÉMO" : ""}*\n\n`;
  if (s.business?.data) {
    const b = s.business.data;
    md += `## 💼 Business & Ventes\n\n${b.resume || ""}\n\n${b.analyse ? `**Analyse.** ${b.analyse}\n\n` : ""}`;
    if (b.formats) md += `**Répartition formats** — Streaming ${b.formats.streaming} · Vinyle ${b.formats.vinyle} · CD ${b.formats.cd} · Autres ${b.formats.autres}\n\n`;
    (b.chiffres || []).forEach((c) => (md += `- **${c.label}** : ${c.valeur} (${c.tendance})\n`));
    if (b.streamingEco) md += `\n**Économie du streaming.** ${b.streamingEco}\n`;
    if (b.moteurs) md += `\n**Moteurs.**\n${b.moteurs.map((x) => `- ${x}`).join("\n")}\n`;
    if (b.marchesCles) md += `\n**Marchés clés** : ${b.marchesCles.join(", ")}\n`;
    if (b.revenus) md += `\n**Revenus** : ${b.revenus}\n`;
    md += `\n`;
  }
  if (s.contrats?.data) {
    const c = s.contrats.data;
    md += `## 📝 Contrats & Royalties\n\n${c.resume || ""}\n\n${c.analyse ? `**Analyse.** ${c.analyse}\n\n` : ""}`;
    (c.types || []).forEach((t) => (md += `- **${t.nom}** — Royalty : ${t.royalty} · Avance : ${t.avance}\n  ${t.usage}\n`));
    if (c.recoupment) md += `\n**Récupération (recoupment).** ${c.recoupment}\n`;
    if (c.edition) md += `\n**Édition / publishing.** ${c.edition}\n`;
    if (c.splits) md += `\n**Splits typiques** : ${c.splits}\n`;
    if (c.conseils) md += `\n**Conseils de négociation.**\n${c.conseils.map((x) => `- ${x}`).join("\n")}\n`;
    md += `\n`;
  }
  if (s.evolution?.data) {
    const e = s.evolution.data;
    md += `## 📈 Évolution & Tendances\n\n${e.resume || ""}\n\n${e.analyse ? `**Analyse.** ${e.analyse}\n\n` : ""}### Timeline\n`;
    (e.timeline || []).forEach((t) => (md += `- **${t.periode}** : ${t.evenement}\n`));
    md += `\n### Tendances\n`;
    (e.tendances || []).forEach((t) => (md += `- **${t.nom}** [${t.statut}] — ${t.description}\n`));
    if (e.signauxFaibles?.length) md += `\n### Signaux faibles\n${e.signauxFaibles.map((x) => `- ${x}`).join("\n")}\n`;
    if (e.predictions?.length) md += `\n### Prédictions 12–24 mois\n${e.predictions.map((x) => `- ${x}`).join("\n")}\n`;
    md += `\n`;
  }
  if (s.acteurs?.data) {
    const a = s.acteurs.data;
    md += `## 🎯 Acteurs & Opportunités\n\n${a.analyse ? `**Chaîne de valeur.** ${a.analyse}\n\n` : ""}`;
    if (a.labelsGroupes) {
      md += `**Labels & structures (par maison-mère).**\n`;
      a.labelsGroupes.forEach((g) => {
        md += `\n*${g.groupe}${g.type ? ` (${g.type})` : ""}*\n`;
        (g.labels || []).forEach((l) => (md += `- ${l.nom}${l.note ? ` — ${l.note}` : ""}\n`));
      });
      md += `\n`;
    } else if (a.labels) md += `**Labels & structures** : ${a.labels.join(", ")}\n\n`;
    md += `**Artistes qui montent.**\n`;
    (a.artistes || []).forEach((x) => (md += `- **${x.nom}** — ${x.note}\n`));
    if (a.medias) md += `\n**Médias de référence** : ${a.medias.join(", ")}\n\n`;
    md += `**Opportunités.**\n`;
    (a.opportunites || []).forEach((o) => (md += `- [${o.type}] ${o.description}\n`));
    if (a.playlist) {
      md += `\n### 🎧 Specs Playlist / Création\n\n- **BPM** : ${a.playlist.bpm}\n- **Moods** : ${(a.playlist.moods || []).join(", ")}\n- **Références** : ${(a.playlist.references || []).join(", ")}\n- **Sonorités** : ${a.playlist.sonorites}\n`;
    }
    md += `\n`;
  }
  if (s.annuaire?.data) {
    const an = s.annuaire.data;
    md += `## 📇 Annuaire & Contacts\n\n${an.avertissement ? `> ${an.avertissement}\n\n` : ""}`;
    (an.categories || []).forEach((c) => {
      md += `### ${c.categorie}\n`;
      (c.entrees || []).forEach((e) => (md += `- **${e.nom}** — Site : ${e.canal} · Réseau : ${e.reseau} · Contact : ${e.contact}\n`));
      md += `\n`;
    });
    if (an.figures) md += `*${an.figures}*\n\n`;
  }
  if (s.artiste?.data) {
    const ar = s.artiste.data;
    md += `## 🎤 Espace Artiste\n\n${ar.resume || ""}\n\n`;
    if (ar.conceptsASuivre) { md += `### Concepts à suivre\n`; ar.conceptsASuivre.forEach((x) => (md += `- **${x.nom}** : ${x.description}\n`)); md += `\n`; }
    if (ar.commsTendances) md += `### Comms & tendances\n${ar.commsTendances.map((x) => `- ${x}`).join("\n")}\n\n`;
    if (ar.contratsConseilles) { md += `### Contrats conseillés\n`; ar.contratsConseilles.forEach((x) => (md += `- **${x.situation}** → ${x.recommandation}\n`)); md += `\n`; }
    if (ar.developpement) { md += `### Choix de développement\n`; ar.developpement.forEach((x) => (md += `- **${x.etape}** : ${x.description}\n`)); md += `\n`; }
    if (ar.analyseMarche) md += `### Analyse de marché\n${ar.analyseMarche}\n\n`;
  }
  if (s.label?.data) {
    const lb = s.label.data;
    md += `## 🏷️ Espace Label\n\n${lb.resume || ""}\n\n${lb.analyseSignature ? `**Stratégie A&R.** ${lb.analyseSignature}\n\n` : ""}`;
    if (lb.ciblesSignature) {
      md += `### Cibles de signature\n${lb.ciblesSignature.note ? `> ${lb.ciblesSignature.note}\n\n` : ""}`;
      md += `| Profil | Auditeurs | Momentum | Sous-genre | Signal |\n|---|---|---|---|---|\n`;
      (lb.ciblesSignature.lignes || []).forEach((r) => (md += `| ${r.archetype} | ${r.auditeurs} | ${r.momentum} | ${r.sousGenre} | ${r.signal} |\n`));
      md += `\n`;
    }
    if (lb.hitsMomentum) { md += `### Hits & sons à momentum\n`; lb.hitsMomentum.forEach((h) => (md += `- **${h.titre}** (${h.artiste}) — ${h.signal}\n`)); md += `\n`; }
    if (lb.sousCategories) { md += `### Sous-catégories à cibler\n`; lb.sousCategories.forEach((sc) => (md += `- **${sc.nom}** [${sc.statut}] — ${sc.description}\n`)); md += `\n`; }
  }
  md += `\n---\n*Dossier généré par ${CONFIG.APP_NAME} — données issues de recherches web IA, à recouper pour tout usage contractuel. Ce document n'est pas un conseil juridique.*\n`;
  return md;
}
function downloadMarkdown(d) {
  const blob = new Blob([dossierToMarkdown(d)], { type: "text/markdown" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `dossier-${d.genre.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.md`;
  a.click();
  URL.revokeObjectURL(url);
}

/* ---------- EXPORT HTML IMPRIMABLE (→ PDF) ---------- */
function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function mdToHtmlBody(md) {
  // conversion légère markdown → HTML pour l'impression
  const lines = md.split("\n");
  let html = "", inTable = false, inList = false;
  const closeList = () => { if (inList) { html += "</ul>"; inList = false; } };
  const closeTable = () => { if (inTable) { html += "</tbody></table>"; inTable = false; } };
  for (let raw of lines) {
    const line = raw.trimEnd();
    if (line.startsWith("## ")) { closeList(); closeTable(); html += `<h2>${esc(line.slice(3))}</h2>`; continue; }
    if (line.startsWith("### ")) { closeList(); closeTable(); html += `<h3>${esc(line.slice(4))}</h3>`; continue; }
    if (line.startsWith("# ")) { closeList(); closeTable(); html += `<h1>${esc(line.slice(2))}</h1>`; continue; }
    if (line.startsWith("> ")) { closeList(); closeTable(); html += `<blockquote>${esc(line.slice(2))}</blockquote>`; continue; }
    if (line.startsWith("| ")) {
      if (line.includes("---")) continue;
      const cells = line.split("|").slice(1, -1).map((c) => c.trim());
      if (!inTable) { closeList(); html += `<table><thead><tr>${cells.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>`; inTable = true; }
      else html += `<tr>${cells.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`;
      continue;
    } else closeTable();
    if (line.startsWith("- ")) { if (!inList) { html += "<ul>"; inList = true; } html += `<li>${fmt(line.slice(2))}</li>`; continue; }
    closeList();
    if (line === "---") { html += "<hr/>"; continue; }
    if (line === "") { html += ""; continue; }
    html += `<p>${fmt(line)}</p>`;
  }
  closeList(); closeTable();
  return html;
  function fmt(t) { return esc(t).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "<em>$1</em>"); }
}
function dossierToHtml(d) {
  const body = mdToHtmlBody(dossierToMarkdown(d));
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Dossier ${esc(d.genre)} — ${CONFIG.APP_NAME}</title>
<style>
@page { margin: 18mm; }
body { font-family: -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif; color: #1A1D24; line-height: 1.6; max-width: 820px; margin: 0 auto; padding: 24px; }
h1 { font-size: 30px; border-bottom: 3px solid #C9A227; padding-bottom: 10px; }
h2 { font-size: 21px; margin-top: 30px; color: #1A1D24; border-bottom: 1px solid #E2DDD0; padding-bottom: 6px; }
h3 { font-size: 16px; margin-top: 20px; color: #8A6F1E; }
blockquote { background: #FAF6EA; border-left: 4px solid #C9A227; margin: 12px 0; padding: 10px 14px; font-size: 14px; color: #4A4636; }
table { border-collapse: collapse; width: 100%; margin: 12px 0; font-size: 13px; }
th, td { border: 1px solid #D8D2C2; padding: 8px 10px; text-align: left; }
th { background: #F3EEDF; }
ul { padding-left: 20px; } li { margin-bottom: 4px; }
hr { border: none; border-top: 1px solid #DDD; margin: 24px 0; }
.head-badge { display:inline-block; background:#1A1D24; color:#C9A227; font-size:11px; letter-spacing:1px; padding:4px 10px; border-radius:4px; margin-bottom:8px; }
@media print { body { padding: 0; } }
</style></head><body>
<div class="head-badge">${esc(CONFIG.APP_NAME)} · DOSSIER PRO</div>
${body}
<p style="margin-top:30px;color:#999;font-size:11px;">Astuce : pour obtenir un PDF, ouvrez ce fichier puis imprimez (Ctrl/Cmd + P) → « Enregistrer au format PDF ».</p>
</body></html>`;
}
function downloadHtml(d) {
  const blob = new Blob([dossierToHtml(d)], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `dossier-${d.genre.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.html`;
  a.click();
  URL.revokeObjectURL(url);
}

/* ---------- PLANIFICATION ---------- */
const DAYS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
function lastScheduled(sub) {
  const now = new Date();
  const d = new Date(now);
  d.setHours(sub.hour, 0, 0, 0);
  if (sub.freq === "quotidien") { if (d > now) d.setDate(d.getDate() - 1); return d; }
  if (sub.freq === "hebdo") {
    const diff = (d.getDay() - sub.day + 7) % 7;
    d.setDate(d.getDate() - diff);
    if (d > now) d.setDate(d.getDate() - 7);
    return d;
  }
  d.setDate(Math.min(sub.day || 1, 28));
  if (d > now) d.setMonth(d.getMonth() - 1);
  return d;
}
function isDue(sub) { return !sub.lastRun || new Date(sub.lastRun) < lastScheduled(sub); }

/* ============================================================
   UI
   ============================================================ */
const T = {
  bg: "#0A0C10", surface: "#12151C", surface2: "#181D27", border: "#242B38",
  text: "#E9E7E1", muted: "#8A93A3", gold: "#E3B341", goldDim: "#8A6F2E",
  up: "#46C28E", down: "#E0564F", stable: "#8A93A3",
};

const styles = `
@import url('https://fonts.googleapis.com/css2?family=Archivo:wght@500;600;700;800&family=IBM+Plex+Mono:wght@400;500;600&family=Inter:wght@400;500;600&display=swap');
* { box-sizing: border-box; margin: 0; }
body { background: ${T.bg}; }
.mi-root { font-family: 'Inter', sans-serif; background: ${T.bg}; color: ${T.text}; min-height: 100vh; }
.mi-display { font-family: 'Archivo', sans-serif; }
.mi-mono { font-family: 'IBM Plex Mono', monospace; }
.mi-ticker { display: flex; overflow: hidden; white-space: nowrap; border-bottom: 1px solid ${T.border}; }
.mi-ticker-inner { display: inline-flex; animation: ticker 45s linear infinite; }
@keyframes ticker { from { transform: translateX(0); } to { transform: translateX(-50%); } }
@media (prefers-reduced-motion: reduce) { .mi-ticker-inner { animation: none; } }
.mi-card { background: ${T.surface}; border: 1px solid ${T.border}; border-radius: 10px; }
.mi-card-hover { transition: border-color .15s, transform .15s; cursor: pointer; }
.mi-card-hover:hover { border-color: ${T.gold}; transform: translateY(-2px); }
.mi-analyse { background: linear-gradient(135deg, #14171F, #1A170F); border: 1px solid ${T.goldDim}; border-radius: 10px; padding: 18px; }
.mi-btn { font-family: 'Archivo', sans-serif; font-weight: 600; border: none; border-radius: 8px; cursor: pointer; transition: opacity .15s; }
.mi-btn:hover { opacity: .85; }
.mi-btn:focus-visible, .mi-chip:focus-visible, .mi-tab:focus-visible { outline: 2px solid ${T.gold}; outline-offset: 2px; }
.mi-chip { background: ${T.surface2}; border: 1px solid ${T.border}; color: ${T.text}; border-radius: 999px; padding: 7px 14px; font-size: 13px; cursor: pointer; font-family: 'Inter', sans-serif; transition: border-color .15s; }
.mi-chip:hover { border-color: ${T.gold}; color: ${T.gold}; }
.mi-tab { background: none; border: none; border-bottom: 2px solid transparent; color: ${T.muted}; padding: 10px 4px; font-family: 'Archivo', sans-serif; font-weight: 600; font-size: 13px; cursor: pointer; }
.mi-tab.active { color: ${T.gold}; border-bottom-color: ${T.gold}; }
.mi-spin { width: 16px; height: 16px; border: 2px solid ${T.border}; border-top-color: ${T.gold}; border-radius: 50%; animation: spin .8s linear infinite; display: inline-block; }
@keyframes spin { to { transform: rotate(360deg); } }
.mi-fade { animation: fade .3s ease; }
@keyframes fade { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
select, input { background: ${T.surface2}; border: 1px solid ${T.border}; color: ${T.text}; border-radius: 8px; padding: 9px 12px; font-family: 'Inter', sans-serif; font-size: 14px; }
::-webkit-scrollbar { width: 8px; } ::-webkit-scrollbar-thumb { background: ${T.border}; border-radius: 4px; }
.mi-h3 { font-family: 'Archivo', sans-serif; font-weight: 700; font-size: 13px; color: ${T.gold}; letter-spacing: .5px; margin-bottom: 12px; }
`;

function Trend({ t }) {
  const map = { up: ["▲", T.up], down: ["▼", T.down], stable: ["▶", T.stable], montant: ["▲", T.up], dominant: ["●", T.gold], declin: ["▼", T.down] };
  const [g, c] = map[t] || ["•", T.muted];
  return <span className="mi-mono" style={{ color: c, fontSize: 11, fontWeight: 600 }}>{g} {t?.toUpperCase()}</span>;
}

function Analyse({ text }) {
  if (!text) return null;
  return <ExpandText text={text} label="ANALYSE D'EXPERT" />;
}

/* Bloc d'analyse repliable : aperçu + « lire la suite » (expansion au clic). */
function ExpandText({ text, label }) {
  const [open, setOpen] = useState(false);
  if (!text) return null;
  const long = text.length > 240;
  const shown = open || !long ? text : text.slice(0, 240).trimEnd() + "…";
  return (
    <div className="mi-analyse" style={{ marginBottom: 20 }}>
      {label && <div className="mi-mono" style={{ fontSize: 10, color: T.gold, letterSpacing: 2, marginBottom: 8 }}>◆ {label}</div>}
      <p style={{ fontSize: 14.5, lineHeight: 1.7 }}>{shown}</p>
      {long && (
        <button className="mi-btn" onClick={() => setOpen(!open)} style={{ background: "none", color: T.gold, padding: 0, marginTop: 8, fontSize: 13 }}>
          {open ? "▴ Réduire" : "▾ Lire l'analyse complète"}
        </button>
      )}
      {CONFIG.MODE !== "pro" && long && (
        <div className="mi-mono" style={{ fontSize: 10, color: T.muted, marginTop: 8 }}>⚙ Approfondissement IA illimité disponible en version PRO</div>
      )}
    </div>
  );
}

/* Accordéon générique : titre cliquable qui déplie le contenu. */
function Accordion({ title, subtitle, badge, defaultOpen, children }) {
  const [open, setOpen] = useState(!!defaultOpen);
  return (
    <div className="mi-card" style={{ marginBottom: 10, overflow: "hidden" }}>
      <button onClick={() => setOpen(!open)} style={{ width: "100%", background: open ? T.surface2 : "none", border: "none", color: T.text, cursor: "pointer", padding: "14px 16px", display: "flex", alignItems: "center", gap: 12, textAlign: "left" }}>
        <span style={{ color: T.gold, fontSize: 13, width: 14 }}>{open ? "▾" : "▸"}</span>
        <span style={{ flex: 1 }}>
          <span className="mi-display" style={{ fontWeight: 700, fontSize: 15 }}>{title}</span>
          {subtitle && <span className="mi-mono" style={{ fontSize: 11, color: T.muted, marginLeft: 8 }}>{subtitle}</span>}
        </span>
        {badge && <span className="mi-mono" style={{ fontSize: 10, color: T.gold, border: `1px solid ${T.goldDim}`, borderRadius: 999, padding: "2px 8px" }}>{badge}</span>}
      </button>
      {open && <div className="mi-fade" style={{ padding: "4px 16px 16px 42px" }}>{children}</div>}
    </div>
  );
}

function ProBadge() {
  return <span className="mi-mono" style={{ fontSize: 9, color: T.gold, border: `1px solid ${T.goldDim}`, borderRadius: 999, padding: "2px 7px", marginLeft: 8 }}>PRO · LIVE</span>;
}

function SectionState({ st, onRetry }) {
  if (st.status === "loading")
    return <div style={{ display: "flex", alignItems: "center", gap: 10, color: T.muted, padding: 30 }}><span className="mi-spin" /> Recherche web avancée en cours…</div>;
  if (st.status === "error")
    return (
      <div style={{ padding: 30, color: T.down }}>
        Échec de la recherche : {st.error}{" "}
        <button className="mi-btn" onClick={onRetry} style={{ background: T.surface2, color: T.gold, padding: "6px 14px", marginLeft: 8, border: `1px solid ${T.border}` }}>Réessayer</button>
      </div>
    );
  return null;
}

function DossierView({ genre, family, color, dossier, region, onRegion, onGenerate, onRetrySection, onBack, onArchive, onLoadDemo }) {
  const [tab, setTab] = useState("business");
  const s = dossier?.sections || {};
  const done = SECTIONS.filter((x) => s[x.id]?.status === "done").length;
  const anyLoading = SECTIONS.some((x) => s[x.id]?.status === "loading");
  const hasDemo = !!DEMO_DOSSIERS[genre];
  const complete = done === SECTIONS.length;
  const isPro = CONFIG.MODE === "pro";

  return (
    <div className="mi-fade" style={{ maxWidth: 1100, margin: "0 auto", padding: "24px 20px 60px" }}>
      <button className="mi-btn" onClick={onBack} style={{ background: "none", color: T.muted, padding: 0, marginBottom: 16, fontSize: 13 }}>← Retour aux genres</button>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", gap: 16, marginBottom: 8 }}>
        <div style={{ flex: 1, minWidth: 250 }}>
          <div className="mi-mono" style={{ color, fontSize: 12, letterSpacing: 2 }}>{family.toUpperCase()}</div>
          <h1 className="mi-display" style={{ fontSize: 38, fontWeight: 800, letterSpacing: -1 }}>{genre}</h1>
          {dossier?.date && <div className="mi-mono" style={{ color: T.muted, fontSize: 12, marginTop: 4 }}>Dossier du {new Date(dossier.date).toLocaleString("fr-FR")} · {done}/{SECTIONS.length} sections{dossier.demo ? " · DÉMO" : ""}</div>}
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          {/* Sélecteur de zone de veille — actif en PRO uniquement */}
          <div style={{ display: "flex", alignItems: "center", gap: 6 }} title={isPro ? "Zone de veille commerciale" : "Changement de région disponible en version PRO"}>
            <span className="mi-mono" style={{ fontSize: 11, color: T.muted }}>🌍</span>
            <select value={region} disabled={!isPro} onChange={(e) => onRegion(e.target.value)} style={{ padding: "8px 10px", fontSize: 13, opacity: isPro ? 1 : 0.55, cursor: isPro ? "pointer" : "not-allowed" }}>
              {REGIONS.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
            </select>
          </div>
          {/* Icônes téléchargement MD / PDF */}
          {complete && (
            <>
              <button className="mi-btn" title="Télécharger le dossier en Markdown (.md)" onClick={() => downloadMarkdown(dossier)} style={{ background: T.surface2, color: T.text, padding: "10px 12px", fontSize: 13, border: `1px solid ${T.border}`, display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ fontSize: 15 }}>⬇</span> <span className="mi-mono" style={{ fontSize: 12, fontWeight: 600 }}>.MD</span>
              </button>
              <button className="mi-btn" title="Télécharger en HTML imprimable → PDF (Ctrl/Cmd+P)" onClick={() => downloadHtml(dossier)} style={{ background: T.surface2, color: T.text, padding: "10px 12px", fontSize: 13, border: `1px solid ${T.border}`, display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ fontSize: 15 }}>📄</span> <span className="mi-mono" style={{ fontSize: 12, fontWeight: 600 }}>.PDF</span>
              </button>
            </>
          )}
          <button className="mi-btn" disabled={anyLoading} onClick={onGenerate} style={{ background: T.gold, color: "#1A1407", padding: "11px 18px", fontSize: 14, opacity: anyLoading ? 0.5 : 1 }}>
            {anyLoading ? "Génération…" : dossier ? "↻ Régénérer" : "⚡ Générer"}
          </button>
          {hasDemo && <button className="mi-btn" onClick={onLoadDemo} style={{ background: T.surface2, color: T.gold, padding: "11px 16px", fontSize: 14, border: `1px solid ${T.goldDim}` }}>◉ Démo</button>}
          {complete && <button className="mi-btn" onClick={onArchive} style={{ background: T.surface2, color: T.text, padding: "11px 16px", fontSize: 14, border: `1px solid ${T.border}` }}>🗂</button>}
        </div>
      </div>

      {!dossier && (
        <div className="mi-card" style={{ padding: 40, textAlign: "center", marginTop: 20 }}>
          <div style={{ fontSize: 40, marginBottom: 10 }}>📊</div>
          <div className="mi-display" style={{ fontSize: 18, fontWeight: 700, marginBottom: 6 }}>Aucun dossier généré pour ce genre</div>
          <div style={{ color: T.muted, fontSize: 14, maxWidth: 540, margin: "0 auto", lineHeight: 1.6 }}>
            La génération complète (recherche web multi-pages, données du jour, zone de veille, tableaux live) passe par le serveur de veille — réservée à la version PRO.
            {hasDemo ? " Le Mode démo affiche un dossier expert complet pré-compilé pour ce genre." : " Le bouton Générer tente une compilation IA sur les connaissances du modèle (profondeur limitée par le navigateur)."}
          </div>
          {hasDemo && <button className="mi-btn" onClick={onLoadDemo} style={{ background: T.gold, color: "#1A1407", padding: "11px 22px", fontSize: 14, marginTop: 18 }}>◉ Charger le dossier de démonstration</button>}
        </div>
      )}

      {dossier && (
        <>
          <div style={{ display: "flex", gap: 22, borderBottom: `1px solid ${T.border}`, margin: "18px 0 22px", overflowX: "auto" }}>
            {SECTIONS.map((x) => (
              <button key={x.id} className={`mi-tab ${tab === x.id ? "active" : ""}`} onClick={() => setTab(x.id)} style={{ whiteSpace: "nowrap" }}>
                {x.label} {s[x.id]?.status === "loading" && <span className="mi-spin" style={{ width: 10, height: 10, marginLeft: 4 }} />}
                {s[x.id]?.status === "error" && <span style={{ color: T.down }}> !</span>}
              </button>
            ))}
          </div>
          {tab === "business" && <BusinessTab st={s.business} onRetry={() => onRetrySection("business")} />}
          {tab === "contrats" && <ContratsTab st={s.contrats} onRetry={() => onRetrySection("contrats")} />}
          {tab === "evolution" && <EvolutionTab st={s.evolution} onRetry={() => onRetrySection("evolution")} />}
          {tab === "acteurs" && <ActeursTab st={s.acteurs} onRetry={() => onRetrySection("acteurs")} />}
          {tab === "annuaire" && <AnnuaireTab st={s.annuaire} onRetry={() => onRetrySection("annuaire")} />}
          {tab === "artiste" && <ArtisteTab st={s.artiste} onRetry={() => onRetrySection("artiste")} />}
          {tab === "label" && <LabelTab st={s.label} onRetry={() => onRetrySection("label")} />}
        </>
      )}
    </div>
  );
}

function BusinessTab({ st, onRetry }) {
  if (!st || st.status !== "done") return <SectionState st={st || {}} onRetry={onRetry} />;
  const d = st.data;
  return (
    <div className="mi-fade">
      <p style={{ fontSize: 15, lineHeight: 1.6, marginBottom: 18, maxWidth: 800 }}>{d.resume}</p>
      <Analyse text={d.analyse} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12, marginBottom: 20 }}>
        {(d.chiffres || []).map((c, i) => (
          <div key={i} className="mi-card" style={{ padding: 18 }}>
            <div style={{ color: T.muted, fontSize: 12, marginBottom: 6 }}>{c.label}</div>
            <div className="mi-display" style={{ fontSize: 21, fontWeight: 700, marginBottom: 4 }}>{c.valeur}</div>
            <Trend t={c.tendance} />
          </div>
        ))}
      </div>
      {d.formats && (
        <div className="mi-card" style={{ padding: 20, marginBottom: 16 }}>
          <div className="mi-h3">RÉPARTITION PAR FORMAT</div>
          <FormatBars formats={d.formats} />
        </div>
      )}
      {d.streamingEco && (
        <div className="mi-card" style={{ padding: 18, marginBottom: 16 }}>
          <div className="mi-h3">ÉCONOMIE DU STREAMING</div>
          <p style={{ fontSize: 14, lineHeight: 1.6 }}>{d.streamingEco}</p>
        </div>
      )}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12 }}>
        {d.moteurs && (
          <div className="mi-card" style={{ padding: 18 }}>
            <div className="mi-h3">MOTEURS DE CROISSANCE</div>
            {d.moteurs.map((m, i) => <div key={i} style={{ fontSize: 13.5, marginBottom: 8, lineHeight: 1.5 }}>· {m}</div>)}
          </div>
        )}
        <div className="mi-card" style={{ padding: 18 }}>
          <div className="mi-h3">MARCHÉS CLÉS</div>
          <div style={{ fontSize: 14, marginBottom: 14 }}>{(d.marchesCles || []).join(" · ")}</div>
          <div className="mi-h3">REVENUS DU GENRE</div>
          <div style={{ fontSize: 14, lineHeight: 1.6 }}>{d.revenus}</div>
        </div>
      </div>
    </div>
  );
}

function FormatBars({ formats }) {
  const items = [["Streaming", formats.streaming, T.gold], ["Vinyle", formats.vinyle, "#C9D3DC"], ["CD", formats.cd, "#6E8FD9"], ["Autres", formats.autres, T.muted]];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {items.map(([label, val, color]) => {
        const pct = parseFloat(String(val).replace(/[^\d.,]/g, "").replace(",", ".")) || 0;
        return (
          <div key={label} style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span className="mi-mono" style={{ width: 80, fontSize: 12, color: T.muted }}>{label}</span>
            <div style={{ flex: 1, height: 10, background: T.surface2, borderRadius: 5, overflow: "hidden" }}>
              <div style={{ width: `${Math.min(pct, 100)}%`, height: "100%", background: color, borderRadius: 5 }} />
            </div>
            <span className="mi-mono" style={{ width: 56, fontSize: 13, fontWeight: 600, textAlign: "right" }}>{val}</span>
          </div>
        );
      })}
    </div>
  );
}

function ContratsTab({ st, onRetry }) {
  if (!st || st.status !== "done") return <SectionState st={st || {}} onRetry={onRetry} />;
  const d = st.data;
  return (
    <div className="mi-fade">
      <p style={{ fontSize: 15, lineHeight: 1.6, marginBottom: 18, maxWidth: 800 }}>{d.resume}</p>
      <Analyse text={d.analyse} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: 12, marginBottom: 18 }}>
        {(d.types || []).map((t, i) => (
          <div key={i} className="mi-card" style={{ padding: 18 }}>
            <div className="mi-display" style={{ fontWeight: 700, fontSize: 15, marginBottom: 10 }}>{t.nom}</div>
            <div style={{ display: "flex", gap: 18, marginBottom: 10 }}>
              <div><div className="mi-mono" style={{ fontSize: 10, color: T.muted }}>ROYALTY ARTISTE</div><div className="mi-display" style={{ fontSize: 18, fontWeight: 700, color: T.gold }}>{t.royalty}</div></div>
              <div><div className="mi-mono" style={{ fontSize: 10, color: T.muted }}>AVANCE</div><div className="mi-display" style={{ fontSize: 18, fontWeight: 700 }}>{t.avance}</div></div>
            </div>
            <div style={{ fontSize: 13, color: T.muted, lineHeight: 1.5 }}>{t.usage}</div>
          </div>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 12, marginBottom: 14 }}>
        {d.recoupment && <div className="mi-card" style={{ padding: 18 }}><div className="mi-h3">RÉCUPÉRATION (RECOUPMENT)</div><p style={{ fontSize: 13.5, lineHeight: 1.6 }}>{d.recoupment}</p></div>}
        {d.edition && <div className="mi-card" style={{ padding: 18 }}><div className="mi-h3">ÉDITION / PUBLISHING</div><p style={{ fontSize: 13.5, lineHeight: 1.6 }}>{d.edition}</p></div>}
      </div>
      {d.splits && <div className="mi-card" style={{ padding: 18, marginBottom: 14 }}><div className="mi-h3">SPLITS TYPIQUES</div><div style={{ fontSize: 14, lineHeight: 1.6 }}>{d.splits}</div></div>}
      {(d.conseils || []).map((c, i) => (
        <div key={i} style={{ borderLeft: `3px solid ${T.gold}`, padding: "8px 14px", marginBottom: 8, fontSize: 14, background: T.surface, borderRadius: "0 8px 8px 0" }}>💡 {c}</div>
      ))}
    </div>
  );
}

function EvolutionTab({ st, onRetry }) {
  if (!st || st.status !== "done") return <SectionState st={st || {}} onRetry={onRetry} />;
  const d = st.data;
  return (
    <div className="mi-fade">
      <p style={{ fontSize: 15, lineHeight: 1.6, marginBottom: 18, maxWidth: 800 }}>{d.resume}</p>
      <Analyse text={d.analyse} />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, alignItems: "start" }}>
        <div className="mi-card" style={{ padding: 20 }}>
          <div className="mi-h3">TIMELINE DU GENRE</div>
          {(d.timeline || []).map((t, i) => (
            <div key={i} style={{ display: "flex", gap: 14, paddingBottom: 14, borderLeft: `2px solid ${T.border}`, marginLeft: 4, paddingLeft: 16, position: "relative" }}>
              <span style={{ position: "absolute", left: -5, top: 4, width: 8, height: 8, borderRadius: "50%", background: T.gold }} />
              <div><div className="mi-mono" style={{ fontSize: 12, color: T.gold, fontWeight: 600 }}>{t.periode}</div><div style={{ fontSize: 13, lineHeight: 1.5 }}>{t.evenement}</div></div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {(d.tendances || []).map((t, i) => (
            <div key={i} className="mi-card" style={{ padding: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <span className="mi-display" style={{ fontWeight: 700, fontSize: 14 }}>{t.nom}</span><Trend t={t.statut} />
              </div>
              <div style={{ fontSize: 13, color: T.muted, lineHeight: 1.5 }}>{t.description}</div>
            </div>
          ))}
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginTop: 16 }}>
        <div className="mi-card" style={{ padding: 18 }}>
          <div className="mi-h3">📡 SIGNAUX FAIBLES</div>
          {(d.signauxFaibles || []).map((x, i) => <div key={i} style={{ fontSize: 13, marginBottom: 8, lineHeight: 1.5 }}>· {x}</div>)}
        </div>
        <div className="mi-card" style={{ padding: 18 }}>
          <div className="mi-h3">🔮 PRÉDICTIONS 12–24 MOIS</div>
          {(d.predictions || []).map((x, i) => <div key={i} style={{ fontSize: 13, marginBottom: 8, lineHeight: 1.5 }}>· {x}</div>)}
        </div>
      </div>
    </div>
  );
}

function ActeursTab({ st, onRetry }) {
  if (!st || st.status !== "done") return <SectionState st={st || {}} onRetry={onRetry} />;
  const d = st.data;
  return (
    <div className="mi-fade">
      <Analyse text={d.analyse} />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, alignItems: "start" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div>
            <div className="mi-h3">LABELS & STRUCTURES <span className="mi-mono" style={{ fontSize: 10, color: T.muted, fontWeight: 400 }}>— cliquez pour déplier</span></div>
            {d.labelsGroupes
              ? d.labelsGroupes.map((g, i) => (
                  <Accordion key={i} title={g.groupe} badge={g.type} defaultOpen={i === 0}>
                    {(g.labels || []).map((l, j) => (
                      <div key={j} style={{ marginBottom: 8 }}>
                        <span className="mi-display" style={{ fontWeight: 700, fontSize: 13.5 }}>{l.nom}</span>
                        {l.note && <span style={{ fontSize: 13, color: T.muted }}> — {l.note}</span>}
                      </div>
                    ))}
                  </Accordion>
                ))
              : <div className="mi-card" style={{ padding: 18, fontSize: 14, lineHeight: 1.7 }}>{(d.labels || []).join(" · ")}</div>}
          </div>
          <div className="mi-card" style={{ padding: 18 }}>
            <div className="mi-h3">🎤 ARTISTES QUI MONTENT</div>
            {(d.artistes || []).map((a, i) => (
              <div key={i} style={{ marginBottom: 12 }}><span className="mi-display" style={{ fontWeight: 700, fontSize: 14 }}>{a.nom}</span><div style={{ fontSize: 13, color: T.muted, lineHeight: 1.5 }}>{a.note}</div></div>
            ))}
          </div>
          <div className="mi-card" style={{ padding: 18 }}><div className="mi-h3">MÉDIAS DE RÉFÉRENCE</div><div style={{ fontSize: 14 }}>{(d.medias || []).join(" · ")}</div></div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {(d.opportunites || []).map((o, i) => (
            <div key={i} className="mi-card" style={{ padding: 16, borderLeft: `3px solid ${T.gold}` }}>
              <span className="mi-mono" style={{ fontSize: 10, color: T.gold, letterSpacing: 1 }}>{(o.type || "").toUpperCase()}</span>
              <div style={{ fontSize: 13, lineHeight: 1.5, marginTop: 4 }}>{o.description}</div>
            </div>
          ))}
          {d.playlist && (
            <div className="mi-card" style={{ padding: 18, background: "linear-gradient(135deg, #181D27, #1C1A12)" }}>
              <div className="mi-h3">🎧 SPECS PLAYLIST / CRÉATION</div>
              <div className="mi-mono" style={{ fontSize: 12, color: T.muted }}>BPM</div><div style={{ fontSize: 14, marginBottom: 8 }}>{d.playlist.bpm}</div>
              <div className="mi-mono" style={{ fontSize: 12, color: T.muted }}>MOODS</div><div style={{ fontSize: 14, marginBottom: 8 }}>{(d.playlist.moods || []).join(" · ")}</div>
              <div className="mi-mono" style={{ fontSize: 12, color: T.muted }}>RÉFÉRENCES</div><div style={{ fontSize: 14, marginBottom: 8 }}>{(d.playlist.references || []).join(" · ")}</div>
              <div className="mi-mono" style={{ fontSize: 12, color: T.muted }}>SONORITÉS</div><div style={{ fontSize: 14, lineHeight: 1.6 }}>{d.playlist.sonorites}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- ANNUAIRE ---------- */
function AnnuaireTab({ st, onRetry }) {
  if (!st || st.status !== "done") return <SectionState st={st || {}} onRetry={onRetry} />;
  const d = st.data;
  return (
    <div className="mi-fade">
      {d.avertissement && (
        <div style={{ background: "#1E1A10", border: `1px solid ${T.goldDim}`, borderRadius: 10, padding: 14, marginBottom: 18, fontSize: 13, lineHeight: 1.6, color: "#D8C99A" }}>
          ⚠ {d.avertissement}
        </div>
      )}
      <div className="mi-h3" style={{ marginBottom: 10 }}>RÉPERTOIRE PRO <span className="mi-mono" style={{ fontSize: 10, color: T.muted, fontWeight: 400 }}>— cliquez une catégorie pour déplier</span></div>
      {(d.categories || []).map((c, i) => (
        <Accordion key={i} title={c.categorie} subtitle={`${(c.entrees || []).length} entrées`} defaultOpen={i === 0}>
          {(c.entrees || []).map((e, j) => (
            <div key={j} className="mi-card" style={{ padding: 12, marginBottom: 8, background: T.surface2 }}>
              <div className="mi-display" style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{e.nom}</div>
              <div className="mi-mono" style={{ fontSize: 12, color: T.muted, lineHeight: 1.7 }}>
                🌐 {e.canal}{e.reseau && e.reseau !== "—" ? <> · 📱 {e.reseau}</> : null} · ✉ {e.contact}
              </div>
            </div>
          ))}
        </Accordion>
      ))}
      {d.figures && <div style={{ fontSize: 13, color: T.muted, lineHeight: 1.6, marginTop: 14, fontStyle: "italic" }}>{d.figures}</div>}
    </div>
  );
}

/* ---------- ESPACE ARTISTE ---------- */
function ArtisteTab({ st, onRetry }) {
  if (!st || st.status !== "done") return <SectionState st={st || {}} onRetry={onRetry} />;
  const d = st.data;
  return (
    <div className="mi-fade">
      <p style={{ fontSize: 15, lineHeight: 1.6, marginBottom: 18, maxWidth: 800 }}>{d.resume}</p>
      <ExpandText text={d.analyseMarche} label="ANALYSE DE MARCHÉ" />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16 }}>
        <div>
          <div className="mi-h3">CONCEPTS À SUIVRE</div>
          {(d.conceptsASuivre || []).map((c, i) => (
            <Accordion key={i} title={c.nom} defaultOpen={i < 2}><p style={{ fontSize: 13.5, lineHeight: 1.6 }}>{c.description}</p></Accordion>
          ))}
          <div className="mi-card" style={{ padding: 18, marginTop: 12 }}>
            <div className="mi-h3">📣 COMMS & TENDANCES</div>
            {(d.commsTendances || []).map((x, i) => <div key={i} style={{ fontSize: 13.5, marginBottom: 8, lineHeight: 1.5 }}>· {x}</div>)}
          </div>
        </div>
        <div>
          <div className="mi-h3">CONTRATS CONSEILLÉS</div>
          {(d.contratsConseilles || []).map((c, i) => (
            <div key={i} className="mi-card" style={{ padding: 14, marginBottom: 8, borderLeft: `3px solid ${T.gold}` }}>
              <div className="mi-display" style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 4 }}>{c.situation}</div>
              <div style={{ fontSize: 13, color: T.muted, lineHeight: 1.5 }}>{c.recommandation}</div>
            </div>
          ))}
          <div className="mi-h3" style={{ marginTop: 16 }}>CHOIX DE DÉVELOPPEMENT</div>
          {(d.developpement || []).map((c, i) => (
            <div key={i} style={{ display: "flex", gap: 12, paddingBottom: 12, borderLeft: `2px solid ${T.border}`, marginLeft: 4, paddingLeft: 14, position: "relative" }}>
              <span style={{ position: "absolute", left: -5, top: 4, width: 8, height: 8, borderRadius: "50%", background: T.gold }} />
              <div><div className="mi-display" style={{ fontSize: 13.5, fontWeight: 700, color: T.gold }}>{c.etape}</div><div style={{ fontSize: 13, lineHeight: 1.5 }}>{c.description}</div></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------- ESPACE LABEL ---------- */
function LabelTab({ st, onRetry }) {
  if (!st || st.status !== "done") return <SectionState st={st || {}} onRetry={onRetry} />;
  const d = st.data;
  const cs = d.ciblesSignature;
  return (
    <div className="mi-fade">
      <p style={{ fontSize: 15, lineHeight: 1.6, marginBottom: 18, maxWidth: 800 }}>{d.resume}</p>
      <ExpandText text={d.analyseSignature} label="STRATÉGIE A&R" />

      {cs && (
        <div className="mi-card" style={{ padding: 18, marginBottom: 16 }}>
          <div className="mi-h3" style={{ display: "flex", alignItems: "center" }}>🎯 CIBLES DE SIGNATURE {CONFIG.MODE === "pro" ? <ProBadge /> : <span className="mi-mono" style={{ fontSize: 9, color: T.muted, border: `1px solid ${T.border}`, borderRadius: 999, padding: "2px 7px", marginLeft: 8 }}>DÉMO · SIMULÉ</span>}</div>
          {cs.note && <div style={{ fontSize: 12, color: T.muted, marginBottom: 12, lineHeight: 1.5 }}>{cs.note}</div>}
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ textAlign: "left", color: T.muted }}>
                  {["Profil", "Auditeurs", "Momentum", "Sous-genre", "Signal"].map((h) => <th key={h} className="mi-mono" style={{ padding: "8px 10px", borderBottom: `1px solid ${T.border}`, fontSize: 11, fontWeight: 600, whiteSpace: "nowrap" }}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {(cs.lignes || []).map((r, i) => (
                  <tr key={i} style={{ borderBottom: `1px solid ${T.border}` }}>
                    <td style={{ padding: "10px", fontWeight: 600 }}>{r.archetype}</td>
                    <td style={{ padding: "10px" }} className="mi-mono">{r.auditeurs}</td>
                    <td style={{ padding: "10px", color: T.up, fontWeight: 600 }} className="mi-mono">{r.momentum}</td>
                    <td style={{ padding: "10px" }}>{r.sousGenre}</td>
                    <td style={{ padding: "10px", color: T.muted }}>{r.signal}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
        <div className="mi-card" style={{ padding: 18 }}>
          <div className="mi-h3">🔥 HITS & SONS À MOMENTUM {CONFIG.MODE === "pro" && <ProBadge />}</div>
          {(d.hitsMomentum || []).map((h, i) => (
            <div key={i} style={{ marginBottom: 10 }}>
              <div className="mi-display" style={{ fontWeight: 700, fontSize: 13.5 }}>{h.titre} <span style={{ color: T.muted, fontWeight: 400 }}>· {h.artiste}</span></div>
              <div style={{ fontSize: 12.5, color: T.muted, lineHeight: 1.5 }}>{h.signal}</div>
            </div>
          ))}
        </div>
        <div className="mi-card" style={{ padding: 18 }}>
          <div className="mi-h3">🎯 SOUS-CATÉGORIES À CIBLER</div>
          {(d.sousCategories || []).map((sc, i) => (
            <div key={i} style={{ marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                <span className="mi-display" style={{ fontWeight: 700, fontSize: 13.5 }}>{sc.nom}</span><Trend t={sc.statut} />
              </div>
              <div style={{ fontSize: 13, color: T.muted, lineHeight: 1.5 }}>{sc.description}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function PlanningView({ subs, onAdd, onRemove, onRunNow }) {
  const [genreId, setGenreId] = useState("");
  const [freq, setFreq] = useState("hebdo");
  const [day, setDay] = useState(4);
  const [hour, setHour] = useState(8);
  const allGenres = TAXONOMY.flatMap((f) => f.subs.map((s) => ({ id: `${f.id}::${s}`, label: `${s} (${f.name})` })));
  return (
    <div className="mi-fade" style={{ maxWidth: 800, margin: "0 auto", padding: "24px 20px 60px" }}>
      <h1 className="mi-display" style={{ fontSize: 30, fontWeight: 800, marginBottom: 6 }}>Programmation des dossiers</h1>
      <p style={{ color: T.muted, fontSize: 14, marginBottom: 24, lineHeight: 1.6 }}>
        Définissez vos veilles récurrentes. À chaque ouverture, les dossiers dus sont signalés et générables en un clic. L'envoi automatique par email (ex : « tous les jeudis 8h ») nécessite le branchement d'un serveur (CONFIG.SERVER_URL).
      </p>
      <div className="mi-card" style={{ padding: 20, marginBottom: 24 }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
          <select value={genreId} onChange={(e) => setGenreId(e.target.value)} style={{ flex: 2, minWidth: 200 }}>
            <option value="">— Choisir un genre —</option>
            {allGenres.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
          </select>
          <select value={freq} onChange={(e) => setFreq(e.target.value)}>
            <option value="quotidien">Tous les jours</option><option value="hebdo">Toutes les semaines</option><option value="mensuel">Tous les mois</option>
          </select>
          {freq === "hebdo" && <select value={day} onChange={(e) => setDay(Number(e.target.value))}>{DAYS.map((d, i) => <option key={i} value={i}>{d}</option>)}</select>}
          {freq === "mensuel" && <select value={day} onChange={(e) => setDay(Number(e.target.value))}>{Array.from({ length: 28 }, (_, i) => <option key={i + 1} value={i + 1}>Le {i + 1}</option>)}</select>}
          <select value={hour} onChange={(e) => setHour(Number(e.target.value))}>{Array.from({ length: 24 }, (_, i) => <option key={i} value={i}>{i}h00</option>)}</select>
          <button className="mi-btn" disabled={!genreId} onClick={() => { onAdd({ id: Date.now(), genreId, freq, day, hour, lastRun: null }); setGenreId(""); }} style={{ background: T.gold, color: "#1A1407", padding: "10px 18px", fontSize: 14, opacity: genreId ? 1 : 0.5 }}>+ Ajouter</button>
        </div>
      </div>
      {subs.length === 0 && <div style={{ color: T.muted, textAlign: "center", padding: 30 }}>Aucune veille programmée.</div>}
      {subs.map((sub) => {
        const [famId, sname] = sub.genreId.split("::");
        const fam = TAXONOMY.find((f) => f.id === famId);
        const due = isDue(sub);
        return (
          <div key={sub.id} className="mi-card" style={{ padding: 16, marginBottom: 10, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
            <span style={{ color: fam?.color, fontSize: 16 }}>{fam?.glyph}</span>
            <div style={{ flex: 1, minWidth: 180 }}>
              <div className="mi-display" style={{ fontWeight: 700, fontSize: 15 }}>{sname}</div>
              <div className="mi-mono" style={{ fontSize: 11, color: T.muted }}>
                {sub.freq === "quotidien" ? `Quotidien · ${sub.hour}h` : sub.freq === "hebdo" ? `${DAYS[sub.day]} · ${sub.hour}h` : `Le ${sub.day} du mois · ${sub.hour}h`}
                {sub.lastRun && ` · Dernier : ${new Date(sub.lastRun).toLocaleDateString("fr-FR")}`}
              </div>
            </div>
            {due && <span className="mi-mono" style={{ background: "#3A2E10", color: T.gold, fontSize: 11, padding: "4px 10px", borderRadius: 999, fontWeight: 600 }}>● DOSSIER DÛ</span>}
            <button className="mi-btn" onClick={() => onRunNow(sub)} style={{ background: T.surface2, color: T.gold, padding: "8px 14px", fontSize: 13, border: `1px solid ${T.border}` }}>⚡ Générer</button>
            <button className="mi-btn" onClick={() => onRemove(sub.id)} style={{ background: "none", color: T.down, padding: "8px 10px", fontSize: 13 }}>✕</button>
          </div>
        );
      })}
    </div>
  );
}

function ArchivesView({ archive, onOpen, onDelete }) {
  return (
    <div className="mi-fade" style={{ maxWidth: 800, margin: "0 auto", padding: "24px 20px 60px" }}>
      <h1 className="mi-display" style={{ fontSize: 30, fontWeight: 800, marginBottom: 20 }}>Archives</h1>
      {archive.length === 0 && <div style={{ color: T.muted, textAlign: "center", padding: 30 }}>Aucun dossier archivé.</div>}
      {archive.map((a) => (
        <div key={a.key} className="mi-card" style={{ padding: 16, marginBottom: 10, display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ flex: 1 }}><div className="mi-display" style={{ fontWeight: 700, fontSize: 15 }}>{a.genre}</div><div className="mi-mono" style={{ fontSize: 11, color: T.muted }}>{a.family} · {new Date(a.date).toLocaleString("fr-FR")}</div></div>
          <button className="mi-btn" onClick={() => onOpen(a)} style={{ background: T.surface2, color: T.gold, padding: "8px 14px", fontSize: 13, border: `1px solid ${T.border}` }}>Ouvrir</button>
          <button className="mi-btn" onClick={() => onDelete(a)} style={{ background: "none", color: T.down, padding: "8px 10px", fontSize: 13 }}>✕</button>
        </div>
      ))}
    </div>
  );
}

function HomeView({ onSelect, dueCount, goPlanning }) {
  const [openFam, setOpenFam] = useState(null);
  return (
    <div className="mi-fade" style={{ maxWidth: 1100, margin: "0 auto", padding: "30px 20px 60px" }}>
      {dueCount > 0 && (
        <button className="mi-btn" onClick={goPlanning} style={{ width: "100%", background: "#3A2E10", border: `1px solid ${T.goldDim}`, color: T.gold, padding: 14, fontSize: 14, marginBottom: 24, borderRadius: 10, textAlign: "left" }}>
          ⏰ {dueCount} dossier{dueCount > 1 ? "s" : ""} programmé{dueCount > 1 ? "s" : ""} en attente → ouvrir la programmation
        </button>
      )}
      <div style={{ marginBottom: 36 }}>
        <div className="mi-mono" style={{ color: T.gold, fontSize: 12, letterSpacing: 3, marginBottom: 8 }}>SÉLECTIONNEZ UN GENRE</div>
        <h1 className="mi-display" style={{ fontSize: 42, fontWeight: 800, letterSpacing: -1.5, lineHeight: 1.1, maxWidth: 720 }}>Tout le business d'un genre musical, en un dossier d'expert.</h1>
        <p style={{ color: T.muted, fontSize: 15, marginTop: 12, maxWidth: 640, lineHeight: 1.6 }}>Ventes par format, contrats et royalties détaillés, évolution du style, chaîne de valeur et opportunités — analysés en profondeur. Choisissez une famille, puis un style précis.</p>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: 14 }}>
        {TAXONOMY.map((f) => (
          <div key={f.id} className={`mi-card ${openFam === f.id ? "" : "mi-card-hover"}`} style={{ padding: 20, borderColor: openFam === f.id ? f.color : undefined }}>
            <button onClick={() => setOpenFam(openFam === f.id ? null : f.id)} style={{ background: "none", border: "none", color: T.text, cursor: "pointer", width: "100%", textAlign: "left", padding: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}><span style={{ color: f.color, fontSize: 18 }}>{f.glyph}</span><span className="mi-display" style={{ fontWeight: 700, fontSize: 17 }}>{f.name}</span></div>
              <div className="mi-mono" style={{ fontSize: 11, color: T.muted }}>{f.subs.length} styles · {openFam === f.id ? "replier ▴" : "explorer ▾"}</div>
            </button>
            {openFam === f.id && (
              <div className="mi-fade" style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 14 }}>
                <button className="mi-chip" style={{ borderColor: f.color, color: f.color, fontWeight: 600 }} onClick={() => onSelect(f.name, f.name, f.color)}>Famille entière →</button>
                {f.subs.map((s) => <button key={s} className="mi-chip" onClick={() => onSelect(s, f.name, f.color)}>{s}{DEMO_DOSSIERS[s] ? " ◉" : ""}</button>)}
              </div>
            )}
          </div>
        ))}
      </div>
      <div style={{ marginTop: 40 }}>
        <div className="mi-mono" style={{ color: T.muted, fontSize: 11, letterSpacing: 2, marginBottom: 12 }}>MARCHÉ GLOBAL — REPÈRES DE RÉFÉRENCE</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 10 }}>
          {GLOBAL_MARKET.map((m, i) => (
            <div key={i} className="mi-card" style={{ padding: 14 }}><div style={{ fontSize: 11, color: T.muted, marginBottom: 4 }}>{m.label}</div><div className="mi-display" style={{ fontSize: 17, fontWeight: 700 }}>{m.value}</div><Trend t={m.trend} /></div>
          ))}
        </div>
        <p style={{ color: T.muted, fontSize: 12, marginTop: 10 }}>Ordres de grandeur indicatifs (sources publiques type IFPI/SNEP). Les dossiers générés actualisent ces données par genre via recherche web. Les styles marqués ◉ disposent d'un dossier de démonstration complet.</p>
      </div>
    </div>
  );
}

/* ============================================================
   APP
   ============================================================ */
export default function MusicIntel() {
  const [view, setView] = useState("home");
  const [selected, setSelected] = useState(null);
  const [dossiers, setDossiers] = useState({});
  const [subs, setSubs] = useState([]);
  const [archive, setArchive] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [region, setRegion] = useState("fr");

  useEffect(() => {
    (async () => {
      const s = await storageGet(CONFIG.STORAGE_KEYS.SUBS);
      const a = await storageGet(CONFIG.STORAGE_KEYS.ARCHIVE);
      if (s) setSubs(s);
      if (a) setArchive(a);
      setLoaded(true);
    })();
  }, []);

  const saveSubs = useCallback((next) => { setSubs(next); storageSet(CONFIG.STORAGE_KEYS.SUBS, next); }, []);
  const saveArchive = useCallback((next) => { setArchive(next); storageSet(CONFIG.STORAGE_KEYS.ARCHIVE, next); }, []);

  const generateSection = useCallback(async (genre, family, sectionId) => {
    setDossiers((prev) => {
      const d = prev[genre] || { genre, family, date: Date.now(), sections: {} };
      return { ...prev, [genre]: { ...d, sections: { ...d.sections, [sectionId]: { status: "loading" } } } };
    });
    try {
      const data = await callClaude(buildPrompt(sectionId, genre, family));
      setDossiers((prev) => { const d = prev[genre]; return { ...prev, [genre]: { ...d, sections: { ...d.sections, [sectionId]: { status: "done", data } } } }; });
    } catch (e) {
      setDossiers((prev) => { const d = prev[genre]; return { ...prev, [genre]: { ...d, sections: { ...d.sections, [sectionId]: { status: "error", error: e.message } } } }; });
    }
  }, []);

  const generateDossier = useCallback((genre, family) => {
    setDossiers((prev) => ({ ...prev, [genre]: { genre, family, date: Date.now(), sections: {} } }));
    SECTIONS.forEach((s) => generateSection(genre, family, s.id));
  }, [generateSection]);

  const loadDemo = useCallback((genre, family) => {
    const demo = DEMO_DOSSIERS[genre];
    if (!demo) return;
    const sections = {};
    SECTIONS.forEach((s) => { sections[s.id] = { status: "done", data: demo[s.id] }; });
    setDossiers((prev) => ({ ...prev, [genre]: { genre, family, date: Date.now(), demo: true, sections } }));
  }, []);

  const archiveDossier = useCallback(async (d) => {
    const key = `mi-dossier-${d.genre.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${d.date}`;
    await storageSet(key, d);
    saveArchive([{ key, genre: d.genre, family: d.family, date: d.date }, ...archive.filter((x) => x.key !== key)]);
  }, [archive, saveArchive]);

  const openArchived = useCallback(async (a) => {
    const d = await storageGet(a.key);
    if (d) {
      setDossiers((prev) => ({ ...prev, [d.genre]: d }));
      const fam = TAXONOMY.find((f) => f.name === d.family);
      setSelected({ genre: d.genre, family: d.family, color: fam?.color || T.gold });
      setView("dossier");
    }
  }, []);

  const runSubNow = useCallback((sub) => {
    const [famId, sname] = sub.genreId.split("::");
    const fam = TAXONOMY.find((f) => f.id === famId);
    saveSubs(subs.map((x) => (x.id === sub.id ? { ...x, lastRun: Date.now() } : x)));
    setSelected({ genre: sname, family: fam.name, color: fam.color });
    setView("dossier");
    if (DEMO_DOSSIERS[sname]) loadDemo(sname, fam.name); else generateDossier(sname, fam.name);
  }, [subs, saveSubs, generateDossier, loadDemo]);

  const dueCount = subs.filter(isDue).length;
  const tickerItems = [...GLOBAL_MARKET, ...GLOBAL_MARKET];

  return (
    <div className="mi-root">
      <style>{styles}</style>
      <header style={{ borderBottom: `1px solid ${T.border}`, background: T.surface }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", padding: "14px 20px", display: "flex", alignItems: "center", gap: 20, flexWrap: "wrap" }}>
          <button onClick={() => setView("home")} style={{ background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 10, padding: 0 }}>
            <span style={{ width: 26, height: 26, borderRadius: "50%", border: `2px solid ${T.gold}`, display: "inline-flex", alignItems: "center", justifyContent: "center" }}><span style={{ width: 8, height: 8, borderRadius: "50%", background: T.gold }} /></span>
            <span className="mi-display" style={{ fontWeight: 800, fontSize: 17, letterSpacing: 1, color: T.text }}>{CONFIG.APP_NAME}</span>
            <span className="mi-mono" style={{ fontSize: 9, color: CONFIG.MODE === "pro" ? T.gold : T.muted, border: `1px solid ${CONFIG.MODE === "pro" ? T.goldDim : T.border}`, borderRadius: 999, padding: "2px 7px", marginLeft: 8 }}>{CONFIG.MODE === "pro" ? "PRO" : "DÉMO"}</span>
          </button>
          <span className="mi-mono" style={{ fontSize: 11, color: T.muted, flex: 1 }}>{CONFIG.TAGLINE}</span>
          <nav style={{ display: "flex", gap: 18 }}>
            {[["home", "Genres"], ["planning", `Programmation${dueCount ? ` (${dueCount})` : ""}`], ["archives", "Archives"]].map(([v, label]) => (
              <button key={v} className={`mi-tab ${view === v ? "active" : ""}`} onClick={() => setView(v)} style={{ padding: "4px 0" }}>{label}</button>
            ))}
          </nav>
        </div>
      </header>

      <div className="mi-ticker" style={{ background: T.bg, padding: "8px 0" }}>
        <div className="mi-ticker-inner">
          {tickerItems.map((m, i) => (
            <span key={i} className="mi-mono" style={{ fontSize: 12, color: T.muted, padding: "0 26px", whiteSpace: "nowrap" }}>
              {m.label} <span style={{ color: T.text, fontWeight: 600 }}>{m.value}</span>{" "}
              <span style={{ color: m.trend === "up" ? T.up : m.trend === "down" ? T.down : T.muted }}>{m.trend === "up" ? "▲" : m.trend === "down" ? "▼" : "▶"}</span>
            </span>
          ))}
        </div>
      </div>

      {!loaded && <div style={{ textAlign: "center", padding: 60, color: T.muted }}><span className="mi-spin" /> Chargement…</div>}
      {loaded && view === "home" && <HomeView dueCount={dueCount} goPlanning={() => setView("planning")} onSelect={(genre, family, color) => { setSelected({ genre, family, color }); setView("dossier"); }} />}
      {loaded && view === "dossier" && selected && (
        <DossierView genre={selected.genre} family={selected.family} color={selected.color} dossier={dossiers[selected.genre] || null}
          region={region} onRegion={setRegion}
          onGenerate={() => generateDossier(selected.genre, selected.family)} onRetrySection={(sid) => generateSection(selected.genre, selected.family, sid)}
          onBack={() => setView("home")} onArchive={() => archiveDossier(dossiers[selected.genre])} onLoadDemo={() => loadDemo(selected.genre, selected.family)} />
      )}
      {loaded && view === "planning" && <PlanningView subs={subs} onAdd={(sub) => saveSubs([...subs, sub])} onRemove={(id) => saveSubs(subs.filter((x) => x.id !== id))} onRunNow={runSubNow} />}
      {loaded && view === "archives" && <ArchivesView archive={archive} onOpen={openArchived} onDelete={(a) => { storageDelete(a.key); saveArchive(archive.filter((x) => x.key !== a.key)); }} />}

      <footer style={{ borderTop: `1px solid ${T.border}`, padding: "16px 20px", textAlign: "center" }}>
        <span className="mi-mono" style={{ fontSize: 11, color: T.muted }}>{CONFIG.APP_NAME} · Recherche IA + web search · Serveur optionnel : {CONFIG.SERVER_URL || "non branché"} · Données indicatives, à recouper · Pas un conseil juridique</span>
      </footer>
    </div>
  );
}

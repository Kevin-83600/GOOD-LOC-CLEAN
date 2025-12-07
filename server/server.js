// ============================================================================
// GOODLOC'CLEAN — SERVER.JS (VERSION PRODUCTION + CLOUDFLARE TUNNEL)
// ============================================================================
// - Node.js + Express (CommonJS uniquement)
// - Sessions admin compatibles HTTPS + proxy (Cloudflare Tunnel)
// - API prestations (services)
// - API avis clients (avis + étoiles)
// - Static files : HTML, CSS, JS, images, JSON
// ============================================================================

require("dotenv").config({ path: __dirname + "/.env" });
console.log("PORT direct:", JSON.stringify(process.env.PORT));
console.log(
  "ADMIN_PASSWORD direct:",
  JSON.stringify(process.env.ADMIN_PASSWORD)
);

const express = require("express");
const path = require("path");
const fs = require("fs");
const session = require("express-session");
const bodyParser = require("body-parser");

// ----------------------------------------------------------------------------
// CONFIG DE BASE
// ----------------------------------------------------------------------------
const app = express();

// Port HTTP (modifiable via variable d’environnement si besoin)
const PORT = process.env.PORT || 4000;

// Répertoire racine du projet (un cran au-dessus du dossier /server)
const root = path.join(__dirname, "..");

// Secret de session (en prod : définir SESSION_SECRET dans le .env)
const SESSION_SECRET = process.env.SESSION_SECRET || "GOODLOCCLEANSECRET";

// IMPORTANT : on indique à Express qu’il est derrière un proxy (Cloudflare)
// Cela permet à express-session de considérer la connexion comme HTTPS
// et d’accepter l’option cookie.secure = true
app.set("trust proxy", 1); // 1 = premier proxy (Cloudflare Tunnel)

app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", req.headers.origin || "*");
  res.header("Access-Control-Allow-Credentials", "true");
  next();
});

// ============================================================================
// MIDDLEWARES GLOBAUX
// ============================================================================

// Parse le JSON des requêtes (fetch POST, etc.)
app.use(bodyParser.json());

// Parse les formulaires classiques (x-www-form-urlencoded)
app.use(bodyParser.urlencoded({ extended: true }));

// Dossier public (CSS, JS front, images…)
// URL publique : /public/...
app.use(express.static(path.join(root, "public")));

// Sert les JSON dans /data pour lecture front simple (si besoin)
app.use("/data", express.static(path.join(root, "data")));

// ============================================================================
// SESSIONS ADMIN (COMPATIBLES CLOUDFLARE TUNNEL)
// ============================================================================
// - httpOnly: true  → le cookie n’est pas accessible en JS (anti XSS basique)
// - secure: true    → cookie seulement envoyé sur HTTPS (Cloudflare = OK)
// - sameSite: "none"→ autorise l’usage via domaine du tunnel
// ============================================================================
app.use(
  session({
    secret: SESSION_SECRET, // en prod : mettre une vraie valeur complexe dans .env
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: true, // obligatoire pour HTTPS (Cloudflare)
      sameSite: "none", // nécessaire pour que le cookie passe via trycloudflare.com
    },
  })
);

// ============================================================================
// FONCTIONS UTILITAIRES — LECTURE / ÉCRITURE JSON SÉCURISÉE
// ============================================================================

/**
 * Lit un fichier JSON de façon sécurisée.
 * - Retourne defaultValue si le fichier n'existe pas ou est invalide.
 */
function safeReadJson(filePath, defaultValue) {
  try {
    if (!fs.existsSync(filePath)) {
      return defaultValue;
    }
    const raw = fs.readFileSync(filePath, "utf8");
    if (!raw.trim()) return defaultValue;
    return JSON.parse(raw);
  } catch (err) {
    console.error(`Erreur lecture JSON (${filePath}) :`, err);
    return defaultValue;
  }
}

/**
 * Écrit un objet JS dans un fichier JSON, avec indentation.
 */
function safeWriteJson(filePath, data) {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
  } catch (err) {
    console.error(`Erreur écriture JSON (${filePath}) :`, err);
  }
}

// ============================================================================
// ROUTES PRINCIPALES (PAGES HTML)
// ============================================================================

// PAGE ACCUEIL
app.get("/", (req, res) => {
  res.sendFile(path.join(root, "index.html"));
});

// Alias explicite pour /index.html
app.get("/index.html", (req, res) => {
  res.sendFile(path.join(root, "index.html"));
});

// PAGE ADMIN (le contrôle d'accès se fait maintenant côté API + JS)
app.get("/admin", (req, res) => {
  res.sendFile(path.join(root, "public", "html", "admin.html"));
});

// ============================================================================
// AUTHENTIFICATION ADMIN
// ============================================================================

// POST /api/admin/login — connexion admin
app.post("/api/admin/login", (req, res) => {
  console.log("====== LOGIN DEBUG ======");
  console.log("Password reçu :", JSON.stringify(req.body.password));
  console.log("Password attendu :", JSON.stringify(process.env.ADMIN_PASSWORD));
  console.log("==========================");

  const password = (req.body.password || "").trim();
  const adminPass = (process.env.ADMIN_PASSWORD || "").trim();

  if (password === adminPass) {
    req.session.admin = true;
    return res.json({ success: true });
  }

  return res.status(403).json({ success: false });
});

// POST /api/admin/logout — déconnexion
app.post("/api/admin/logout", (req, res) => {
  req.session.destroy(() => {
    res.json({ success: true });
  });
});

// GET /api/admin/check — savoir si l'admin est authentifié
app.get("/api/admin/check", (req, res) => {
  const isAuthenticated = req.session && req.session.admin === true;
  res.json({ authenticated: isAuthenticated });
});

// ============================================================================
// GESTION PRESTATIONS (SERVICES)
// ============================================================================

const PRESTATIONS_FILE = path.join(root, "data", "prestations.json");

// GET /api/services — liste complète des prestations (admin uniquement)
app.get("/api/services", (req, res) => {
  if (!req.session.admin) {
    return res.status(403).json({ error: "Accès interdit" });
  }

  const prestations = safeReadJson(PRESTATIONS_FILE, []);
  res.json(prestations);
});

// POST /api/services — ajouter une prestation
app.post("/api/services", (req, res) => {
  if (!req.session.admin) {
    return res.status(403).json({ error: "Accès interdit" });
  }

  const { titre, sousTitre } = req.body;

  const data = safeReadJson(PRESTATIONS_FILE, []);
  const newItem = {
    id: "service_" + Date.now(), // identifiant simple basé sur timestamp
    titre,
    sousTitre,
    disponible: false,
    icone: "",
    image: "",
  };

  data.push(newItem);
  safeWriteJson(PRESTATIONS_FILE, data);

  res.json({ success: true, item: newItem });
});

// PATCH /api/services/:id/visibility — changer la visibilité
app.patch("/api/services/:id/visibility", (req, res) => {
  if (!req.session.admin) {
    return res.status(403).json({ error: "Accès interdit" });
  }

  const id = req.params.id;
  const services = safeReadJson(PRESTATIONS_FILE, []);
  const item = services.find((s) => s.id === id);

  if (!item) {
    return res.json({ success: false });
  }

  // On force à booléen
  item.disponible = Boolean(req.body.disponible);
  safeWriteJson(PRESTATIONS_FILE, services);

  res.json({ success: true });
});

// DELETE /api/services/:id — supprimer une prestation
app.delete("/api/services/:id", (req, res) => {
  if (!req.session.admin) {
    return res.status(403).json({ error: "Accès interdit" });
  }

  const id = req.params.id;
  const services = safeReadJson(PRESTATIONS_FILE, []);
  const updated = services.filter((s) => s.id !== id);

  safeWriteJson(PRESTATIONS_FILE, updated);
  res.json({ success: true });
});

// PUT /api/services/:id — modifier une prestation (titre, desc, icone, image…)
app.put("/api/services/:id", (req, res) => {
  if (!req.session.admin) {
    return res.status(403).json({ error: "Accès interdit" });
  }

  const id = req.params.id;
  const services = safeReadJson(PRESTATIONS_FILE, []);

  // On cherche la prestation à modifier
  const item = services.find((s) => s.id === id);
  if (!item) {
    return res.status(404).json({ error: "Service introuvable" });
  }

  // Mise à jour partielle des champs (on garde les anciens si non fournis)
  item.titre = req.body.titre ?? item.titre;
  item.sousTitre = req.body.sousTitre ?? item.sousTitre;
  item.description = req.body.description ?? item.description;
  item.icone = req.body.icone ?? item.icone;
  item.image = req.body.image ?? item.image;
  item.disponible =
    typeof req.body.disponible !== "undefined"
      ? req.body.disponible
      : item.disponible;

  // Sauvegarde propre
  safeWriteJson(PRESTATIONS_FILE, services);

  res.json({ success: true, item });
});

// ============================================================================
// ROUTES AVIS CLIENT (FORMULAIRE AVIS + ÉTOILES)
// ============================================================================

const AVIS_FILE = path.join(root, "data", "avis.json");

// GET /api/avis — liste complète des avis (utilisé pour carrousel + admin)
app.get("/api/avis", (req, res) => {
  try {
    const avis = safeReadJson(AVIS_FILE, []);
    res.json(avis);
  } catch (e) {
    console.error("Erreur lecture avis.json :", e);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// POST /api/avis — ajout d’un avis depuis la page index
app.post("/api/avis", (req, res) => {
  try {
    const avis = safeReadJson(AVIS_FILE, []);

    const note = Number(req.body.note || 0);

    const newAvis = {
      id: Date.now(), // identifiant unique simple
      nom: (req.body.nom || "").trim(),
      message: (req.body.message || "").trim(),
      note: Number.isNaN(note) ? 0 : note, // sécurité sur la note
      statut: "pending", // en attente de validation admin
      date: new Date().toISOString(),
    };

    avis.push(newAvis);
    safeWriteJson(AVIS_FILE, avis);

    res.json({ success: true });
  } catch (e) {
    console.error("Erreur écriture avis.json :", e);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// PATCH /api/avis/:id — validation / refus par l’admin
app.patch("/api/avis/:id", (req, res) => {
  try {
    const avis = safeReadJson(AVIS_FILE, []);
    const id = Number(req.params.id);

    const index = avis.findIndex((a) => a.id === id);
    if (index === -1) {
      return res.status(404).json({ error: "Avis introuvable" });
    }

    // statut attendu : "valide" ou "refuse"
    const statut = req.body.statut;
    if (!["valide", "refuse", "pending"].includes(statut)) {
      return res.status(400).json({ error: "Statut invalide" });
    }

    avis[index].statut = statut;
    safeWriteJson(AVIS_FILE, avis);

    res.json({ success: true });
  } catch (e) {
    console.error("Erreur update avis.json :", e);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// DELETE /api/avis/:id — suppression définitive d’un avis
app.delete("/api/avis/:id", (req, res) => {
  try {
    const avis = safeReadJson(AVIS_FILE, []);
    const id = Number(req.params.id);

    const index = avis.findIndex((a) => a.id === id);
    if (index === -1) {
      return res.status(404).json({ error: "Avis introuvable" });
    }

    // On retire l’avis du tableau
    const updated = avis.filter((a) => a.id !== id);
    safeWriteJson(AVIS_FILE, updated);

    res.json({ success: true });
  } catch (e) {
    console.error("Erreur suppression avis.json :", e);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// ============================================================================
// 404 GLOBALE (API) — propre pour toute route /api inconnue
// ============================================================================

app.use("/api", (req, res) => {
  res.status(404).json({ error: "Route API introuvable" });
});

// ============================================================================
// DÉMARRAGE DU SERVEUR
// ============================================================================

app.listen(PORT, () => {
  console.log(`GOODLOC'CLEAN SERVER OK — http://localhost:${PORT}`);
});

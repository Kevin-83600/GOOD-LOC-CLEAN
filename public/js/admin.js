/* ============================================================================
   ADMIN.JS — GoodLoc'Clean
   Version complète, optimisée et ultra commentée
   - Gère :
     • Déconnexion admin
     • Chargement des prestations
     • Tableau admin + actions (visibilité / édition / suppression)
     • Modale d’édition
============================================================================ */

document.addEventListener("DOMContentLoaded", async () => {
  // Vérifie si la session admin existe
  const res = await fetch("/api/admin/check", {
    credentials: "include",
  });

  const data = await res.json();

  const loginWrapper = document.getElementById("admin-login-wrapper");
  const adminContent = document.getElementById("admin-content");

  if (data.authenticated) {
    // Déjà connecté → on affiche l'admin
    loginWrapper.style.display = "none";
    adminContent.style.display = "block";
  } else {
    // Pas connecté → on affiche le login
    loginWrapper.style.display = "flex";
    adminContent.style.display = "none";
  }

  // Gestion du bouton Connexion
  const loginBtn = document.getElementById("login-btn");
  if (loginBtn) {
    loginBtn.addEventListener("click", async () => {
      const password = document.getElementById("admin-password").value;

      const result = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ password }),
      });

      const text = await result.text();

      let json;
      try {
        json = JSON.parse(text);
      } catch {
        document.getElementById("error-msg").style.display = "block";
        return;
      }

      if (json.success) {
        // OK → afficher admin
        loginWrapper.style.display = "none";
        adminContent.style.display = "block";
        location.reload();
      } else {
        document.getElementById("error-msg").style.display = "block";
      }
    });
  }
});

/* ============================================================================
   0) CACHE GLOBAL DES PRESTATIONS
   ---------------------------------------------------------------------------
   On garde en mémoire la dernière liste renvoyée par /api/services.
   Cela permet :
   - d’ouvrir la modale "Modifier" SANS refaire un fetch
   - d’éviter les erreurs JSON quand l’API /api/services/:id n’existe pas
============================================================================ */
let ADMIN_SERVICES_CACHE = [];

/* ============================================================================
   1) DÉCONNEXION ADMIN
============================================================================ */
function logoutAdmin() {
  fetch("/api/admin/logout", { method: "POST" })
    .then(() => {
      // On renvoie toujours sur la page de login admin
      window.location.href = "/admin";
    })
    .catch((err) => {
      console.error("Erreur lors de la déconnexion :", err);
      alert("Erreur lors de la déconnexion.");
    });
}

/* ============================================================================
   2) CHARGEMENT GLOBAL DES PRESTATIONS (AJAX)
   ---------------------------------------------------------------------------
   - Récupère TOUTES les prestations depuis /api/services
   - Met à jour le cache global ADMIN_SERVICES_CACHE
   - Affiche :
      • le tableau admin
      • l’aperçu visuel des cartes
============================================================================ */
async function loadPrestations() {
  try {
    const res = await fetch("/api/services");

    // On parse la réponse en JSON
    const services = await res.json();

    // On met à jour le cache global
    ADMIN_SERVICES_CACHE = Array.isArray(services) ? services : [];

    // Affichage du tableau + aperçu visuel
    afficherTableau(ADMIN_SERVICES_CACHE);
    afficherCartesAdmin(ADMIN_SERVICES_CACHE);
  } catch (err) {
    console.error("Erreur chargement prestations :", err);
  }
}

/* ============================================================================
   3) GÉNÉRATION ICÔNE / IMAGE (tableau admin uniquement)
   ---------------------------------------------------------------------------
   Fonction utilitaire pour ne pas dupliquer le code.
============================================================================ */
function renderIcon(service) {
  // 1) Icône FontAwesome (on attend par ex. "fa-bed", "fa-building"...)
  if (service.icone && service.icone.includes("fa-")) {
    // On force fa-solid au besoin
    const iconClass = service.icone.includes("fa-solid")
      ? service.icone
      : "fa-solid " + service.icone;

    return `<i class="${iconClass}" style="font-size:24px; color:#d4af37;"></i>`;
  }

  // 2) Image .webp / .png / .jpg
  if (typeof service.image === "string" && service.image.trim() !== "") {
    const cleanPath = service.image
      .replace(/^public\//, "")
      .replace(/^\/+/, "");
    const imgPath = "/" + cleanPath;
    return `<img src="${imgPath}" style="width:40px;height:40px;object-fit:contain;">`;
  }

  // 3) Aucun visuel défini
  return "-";
}

/* ============================================================================
   4) AFFICHAGE DES CARTES VISUELLES (aperçu admin)
   ---------------------------------------------------------------------------
   Zone de prévisualisation optionnelle dans admin.html :
   <div id="admin-services-slider"></div>
============================================================================ */
function afficherCartesAdmin(services) {
  const zone = document.querySelector("#admin-services-slider");
  if (!zone) return; // Si la zone n’existe pas, on ne fait rien

  zone.innerHTML = "";

  services.forEach((s) => {
    let iconeHTML = "";

    // Icône FontAwesome
    if (s.icone && (s.icone.includes("fa-") || s.icone.includes("fa-solid"))) {
      const iconClass = s.icone.includes("fa-solid")
        ? s.icone
        : "fa-solid " + s.icone;
      iconeHTML = `<i class="${iconClass}" style="font-size:55px;color:#d4af37;"></i>`;
    }
    // Image
    else if (typeof s.image === "string" && s.image.trim() !== "") {
      const cleanPath = s.image.replace(/^public\//, "").replace(/^\/+/, "");
      const imgPath = "/" + cleanPath;
      iconeHTML = `<img src="${imgPath}" 
                   style="width:70px;height:65px;object-fit:contain" 
                   alt="">`;
    }

    // Icône "?" par défaut
    else {
      iconeHTML = `<i class="fa-solid fa-circle-question" 
                      style="font-size:55px;color:#d4af37;"></i>`;
    }

    zone.innerHTML += `
      <div class="service-wrapper" style="min-width:300px">
        <div class="service-card-luxe rounded-4 overflow-hidden">
          <div class="service-bg">
            <div class="service-icon d-flex justify-content-center align-items-center">
              ${iconeHTML}
            </div>
          </div>

          <hr class="separateur"/>

          <div class="service-header px-4 pt-3 pb-2">
            <h3 class="h5 fw-bold mb-1 text-white">${s.titre}</h3>
            <p class="small text-white-50 mb-0">${s.sousTitre}</p>
          </div>

          <div class="collapse show">
            <div class="service-desc p-4 text-white">
              <p>${s.description || ""}</p>
            </div>
          </div>
        </div>
      </div>
    `;
  });
}

/* ============================================================================
   5) AFFICHAGE DU TABLEAU ADMIN
   ---------------------------------------------------------------------------
   - Injecte une ligne <tr> par prestation dans #prestations-table tbody
   - Chaque ligne contient :
     • Nom
     • Sous-titre
     • Visible (Oui/Non)
     • Icône / Image (aperçu)
     • Boutons : œil, crayon, poubelle
============================================================================ */
function afficherTableau(services) {
  const tbody = document.querySelector("#prestations-table tbody");
  if (!tbody) return;

  tbody.innerHTML = "";

  services.forEach((s) => {
    const tr = document.createElement("tr");

    /* === COLONNES === */

    // Nom
    const tdNom = document.createElement("td");
    tdNom.textContent = s.titre;
    tr.appendChild(tdNom);

    // Sous-titre
    const tdSous = document.createElement("td");
    tdSous.textContent = s.sousTitre;
    tr.appendChild(tdSous);

    // Visible
    const tdVisible = document.createElement("td");
    tdVisible.textContent = s.disponible ? "Oui" : "Non";
    tr.appendChild(tdVisible);

    // Icône / Image
    const tdMedia = document.createElement("td");
    tdMedia.innerHTML = renderIcon(s);
    tr.appendChild(tdMedia);

    // Actions (3 boutons alignés)
    const tdActions = document.createElement("td");

    // Bouton visibilité (œil / œil barré)
    tdActions.innerHTML += `
      <button class="btn-visibility" data-id="${s.id}" data-visible="${
      s.disponible
    }">
        <i class="fa-solid ${s.disponible ? "fa-eye" : "fa-eye-slash"}"></i>
      </button>
    `;

    // Bouton modifier (crayon)
    tdActions.innerHTML += `
      <button class="btn-edit" data-id="${s.id}">
        <i class="fa-solid fa-pen-to-square"></i>
      </button>
    `;

    // Bouton supprimer (poubelle)
    tdActions.innerHTML += `
      <button class="btn-delete" data-id="${s.id}">
        <i class="fa-solid fa-trash"></i>
      </button>
    `;

    tr.appendChild(tdActions);
    tbody.appendChild(tr);
  });
}

/* ============================================================================
   6) OUVERTURE DE LA MODALE "MODIFIER"
   ---------------------------------------------------------------------------
   - Remplit tous les champs de la modale avec les valeurs du service
   - Ajoute la classe .open sur #edit-prestation-modal
============================================================================ */
function ouvrirModale(service) {
  if (!service) return;

  document.getElementById("edit-id").value = service.id;
  document.getElementById("edit-nom").value = service.titre || "";
  document.getElementById("edit-sous-titre").value = service.sousTitre || "";
  document.getElementById("edit-description").value = service.description || "";
  document.getElementById("edit-points").value = Array.isArray(service.points)
    ? service.points.join("\n")
    : "";
  document.getElementById("edit-visible").checked =
    !!service.disponible === true;

  // Affiche la modale
  document.getElementById("edit-prestation-modal").classList.add("open");
}

/* ============================================================================
   7) FERMETURE MODALE
============================================================================ */
function fermerModale() {
  const modal = document.getElementById("edit-prestation-modal");
  if (modal) modal.classList.remove("open");
}

/* ============================================================================
   8) SAUVEGARDE MODIFICATIONS
   ---------------------------------------------------------------------------
   - Récupère les valeurs du formulaire
   - Envoie un PUT /api/services/:id
   - Si succès :
      • on ferme la modale
      • on recharge le tableau + l’aperçu (loadPrestations)
============================================================================ */
async function sauvegarderModifications(e) {
  e.preventDefault();

  const id = document.getElementById("edit-id").value;

  const payload = {
    titre: document.getElementById("edit-nom").value.trim(),
    sousTitre: document.getElementById("edit-sous-titre").value.trim(),
    description: document.getElementById("edit-description").value.trim(),

    points: document
      .getElementById("edit-points")
      .value.split("\n")
      .map((p) => p.trim())
      .filter((p) => p !== ""),

    disponible: document.getElementById("edit-visible").checked,
  };

  try {
    const res = await fetch(`/api/services/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    // On essaie de parser proprement, mais SANS crasher si ce n'est pas du JSON
    let data = {};
    try {
      data = await res.json();
    } catch (jsonErr) {
      console.warn("Réponse non JSON après PUT /api/services/:id", jsonErr);
    }

    if (res.ok && data.success) {
      fermerModale();
      await loadPrestations(); // on rafraîchit le cache + l’UI
    } else {
      console.error("Erreur sauvegarde :", data);
      alert("Erreur lors de la sauvegarde de la prestation.");
    }
  } catch (error) {
    console.error("Erreur sauvegarde:", error);
    alert("Erreur réseau lors de la sauvegarde.");
  }
}

/* ============================================================================
   9) CHANGEMENT VISIBILITÉ
============================================================================ */
async function toggleVisibilite(id, visibleActuel) {
  try {
    const res = await fetch(`/api/services/${id}/visibility`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ disponible: !visibleActuel }),
    });

    let data = {};
    try {
      data = await res.json();
    } catch (jsonErr) {
      console.warn(
        "Réponse non JSON après PATCH /api/services/:id/visibility",
        jsonErr
      );
    }

    if (res.ok && data.success) {
      await loadPrestations();
    } else {
      console.error("Erreur visibilité :", data);
      alert("Erreur lors du changement de visibilité.");
    }
  } catch (error) {
    console.error("Erreur visibilité :", error);
  }
}

/* ============================================================================
   10) SUPPRESSION D’UNE PRESTATION
============================================================================ */
async function supprimerService(id) {
  if (!confirm("Supprimer cette prestation ?")) return;

  try {
    const res = await fetch(`/api/services/${id}`, { method: "DELETE" });

    let data = {};
    try {
      data = await res.json();
    } catch (jsonErr) {
      console.warn("Réponse non JSON après DELETE /api/services/:id", jsonErr);
    }

    if (res.ok && data.success) {
      await loadPrestations();
    } else {
      console.error("Erreur suppression :", data);
      alert("Erreur lors de la suppression de la prestation.");
    }
  } catch (error) {
    console.error("Erreur suppression:", error);
  }
}

/* ============================================================================
   11) INITIALISATION GLOBALE (listeners)
============================================================================ */
document.addEventListener("DOMContentLoaded", () => {
  /* --- Bouton de déconnexion --- */
  const logoutBtn = document.getElementById("admin-logout-btn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", logoutAdmin);
  }

  /* --- Formulaire de la modale (submit) --- */
  const formEdit = document.getElementById("edit-prestation-form");
  if (formEdit) {
    formEdit.addEventListener("submit", sauvegarderModifications);
  }

  /* --- Tous les éléments qui ferment la modale --- */
  document
    .querySelectorAll("[data-close-modal]")
    .forEach((el) => el.addEventListener("click", fermerModale));

  /* --- Délégation des actions sur le tableau --- */
  const tbody = document.querySelector("#prestations-table tbody");
  if (tbody) {
    tbody.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;

      const id = btn.dataset.id;

      // 1) Visibilité
      if (btn.classList.contains("btn-visibility")) {
        const visibleActuel = btn.dataset.visible === "true";
        toggleVisibilite(id, visibleActuel);
        return;
      }

      // 2) Modifier : on utilise UNIQUEMENT le cache
      if (btn.classList.contains("btn-edit")) {
        // On récupère le service dans le cache global
        const service = ADMIN_SERVICES_CACHE.find(
          (s) => String(s.id) === String(id)
        );

        if (!service) {
          console.error(
            "Service introuvable dans le cache pour l’ID :",
            id,
            ADMIN_SERVICES_CACHE
          );
          alert(
            "Impossible de charger cette prestation (non trouvée dans le cache)."
          );
          return;
        }

        // On ouvre la modale pré-remplie
        ouvrirModale(service);
        return;
      }

      // 3) Supprimer
      if (btn.classList.contains("btn-delete")) {
        supprimerService(id);
      }
    });
  }

  // ============================================================================
  // AVIS CLIENTS — CHARGEMENT + ACTIONS ADMIN
  // ============================================================================
  async function loadAvis() {
    try {
      const res = await fetch("/api/avis");
      const avis = await res.json();

      const tbody = document.querySelector("#avis-table tbody");
      if (!tbody) return;

      tbody.innerHTML = "";

      avis.forEach((a) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
  <td>${a.nom}</td>
  <td>${a.message}</td>
  <td>${new Date(a.date).toLocaleString()}</td>
  <td>${"⭐".repeat(a.note || 0)}</td>

  <td class="statut-col">
    <span class="badge ${
      a.statut === "pending"
        ? "bg-warning text-dark"
        : a.statut === "valide"
        ? "bg-success"
        : "bg-danger"
    }">
      ${a.statut}
    </span>
  </td>

  <td class="actions-col">

    ${
      a.statut === "pending"
        ? `
        <button class="btn-action btn-validate" title="Valider" data-action="valider" data-id="${a.id}">
          <i class="fa-solid fa-check"></i>
        </button>
        `
        : ""
    }

    ${
      a.statut === "pending"
        ? `
        <button class="btn-action btn-refuse" title="Refuser" data-action="refuser" data-id="${a.id}">
          <i class="fa-solid fa-xmark"></i>
        </button>
        `
        : ""
    }

    <button class="btn-action btn-delete" title="Supprimer" data-action="supprimer" data-id="${
      a.id
    }">
      <i class="fa-solid fa-trash"></i>
    </button>

  </td>
`;

        tbody.appendChild(tr);
      });
    } catch (err) {
      console.error("Erreur chargement avis :", err);
    }
  }

  async function updateAvis(id, statut) {
    try {
      await fetch(`/api/avis/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ statut }),
      });

      loadAvis();
    } catch (err) {
      console.error("Erreur update avis :", err);
    }
  }

  async function deleteAvis(id) {
    if (!confirm("Supprimer définitivement cet avis ?")) return;

    try {
      const res = await fetch(`/api/avis/${id}`, { method: "DELETE" });

      if (!res.ok) {
        console.error("Erreur HTTP suppression avis :", res.status);
        alert("Erreur lors de la suppression de l’avis.");
        return;
      }

      loadAvis();
    } catch (err) {
      console.error("Erreur suppression avis :", err);
      alert("Erreur réseau lors de la suppression de l’avis.");
    }
  }

  // Gestion clic sur valider / refuser avis
  const avisTable = document.querySelector("#avis-table tbody");
  if (avisTable) {
    avisTable.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;

      const id = btn.dataset.id;
      const action = btn.dataset.action;

      if (action === "valider") updateAvis(id, "valide");
      if (action === "refuser") updateAvis(id, "refuse");
      if (action === "supprimer") deleteAvis(id);
    });

    loadAvis();
  }

  /* --- Lancement initial --- */
  loadPrestations();
});

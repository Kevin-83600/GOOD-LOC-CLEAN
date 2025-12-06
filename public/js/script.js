/* ============================================================================
   GOODLOC'CLEAN — SCRIPT FRONT-END GLOBAL (VERSION CORRIGÉE)
   ============================================================================ */

document.addEventListener("DOMContentLoaded", () => {
  // ============================================================================
  // CHARGEMENT DYNAMIQUE DES PRESTATIONS (page d’accueil)
  // ============================================================================

  async function loadPrestations() {
    try {
      // 1) Récupération du JSON
      const res = await fetch("/data/prestations.json");
      const prestations = await res.json();

      // 2) Sélection du slider
      const slider = document.querySelector(".services-slider");
      if (!slider) {
        console.error("AUCUN slider trouvé (.services-slider)");
        return;
      }
      // On vide le contenu existant
      slider.innerHTML = "";

      // 3) Affichage des prestations disponibles
      prestations
        .filter((p) => p.disponible === true) // correspond à ton JSON
        .forEach((p) => {
          // -------------------------------------------------------------------
          // Gestion TITRE / SOUS-TITRE
          // -------------------------------------------------------------------
          // Certains objets peuvent utiliser "nom", d’autres "titre"
          const titre = p.nom || p.titre || "Titre non défini";
          const sousTitre =
            p.sousTitre || p.sous_titre || "Sous-titre non défini";

          // -------------------------------------------------------------------
          // Gestion ICÔNE / IMAGE (robuste avec toutes les variantes)
          // -------------------------------------------------------------------
          // On récupère d'abord la valeur brute potentielle
          const rawIcon = p.icon || p.icone || ""; // "fa-solid fa-bed" OU chemin image
          let renduIcone = "";

          // 1) Icône Font Awesome (classe)
          if (rawIcon && rawIcon.includes("fa-")) {
            // Si le JSON contient déjà "fa-solid fa-bed" on le réutilise tel quel
            renduIcone = `<i class="${rawIcon}" style="font-size:55px;color:#d4af37"></i>`;
          }
          // 2) Icône fournie sous forme d'image (rawIcon = chemin .webp/.png/.jpg)
          else if (rawIcon && /\.(webp|png|jpe?g|svg)$/i.test(rawIcon.trim())) {
            renduIcone = `<img src="${rawIcon}" style="width:70px;height:65px" alt="">`;
          }
          // 3) Champ "image" dans le JSON (vitres, jante, yacht, etc.)
          else if (p.image) {
            renduIcone = `<img src="${p.image}" style="width:70px;height:65px" alt="">`;
          }
          // 4) Pas d’icône renseignée → fallback
          else {
            renduIcone =
              '<i class="fa-solid fa-circle-question" style="font-size:55px;color:#d4af37"></i>';
          }

          // -------------------------------------------------------------------
          // Liste des points : on sécurise pour éviter toute erreur JS
          // -------------------------------------------------------------------
          const pointsArray = Array.isArray(p.points) ? p.points : [];

          // -------------------------------------------------------------------
          // Carte HTML générée dynamiquement
          // -------------------------------------------------------------------
          const card = `
            <div class="service-wrapper">
              <div class="service-card-luxe flex-shrink-0 rounded-4 overflow-hidden">

                <!-- Bloc icône / image -->
                <div class="service-bg position-relative">
                  <div class="service-icon d-flex justify-content-center align-items-center">
                    ${renduIcone}
                  </div>
                </div>

                <hr class="separateur" />

                <!-- Titre -->
                <div class="service-header px-4 pt-3 pb-2">
                  <h3 class="h5 fw-bold mb-1">${titre}</h3>
                  <p class="small mb-0">${sousTitre}</p>
                </div>

                <!-- Contenu déroulant -->
                <div class="collapse" id="${p.id}">
                  <div class="service-desc p-4 text-white">

                    <p>${p.description || ""}</p>

                    <ul class="list-unstyled small mt-3">
                      ${pointsArray
                        .map(
                          (point) => `
                        <li>
                          <img src="public/assets/icones/bulle.webp"
                               width="10" height="10" class="me-2" alt=""/>
                          ${point}
                        </li>`
                        )
                        .join("")}
                    </ul>

                    <a href="#contact"
                       class="btn btn-warning mt-3 px-4 fw-semibold">
                       Demander un devis
                    </a>

                  </div>
                </div>

                <!-- Bouton "En savoir plus" -->
                <button class="footer-card btn btn-link fw-semibold py-3 w-100"
                  type="button"
                  data-bs-toggle="collapse"
                  data-bs-target="#${p.id}">
                  En savoir plus <i class="fa-solid fa-angle-down ms-1"></i>
                </button>

              </div>
            </div>
          `;

          // On insère la carte dans le slider
          slider.insertAdjacentHTML("beforeend", card);
        });
    } catch (err) {
      console.error("Erreur chargement prestations :", err);
    }
  }

  // Chargement initial des prestations
  loadPrestations();

  // ============================================================================
  // ANIMATION D'APPARITION (IntersectionObserver)
  // ============================================================================

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) entry.target.classList.add("show");
    });
  });

  document
    .querySelectorAll(".animate-img")
    .forEach((img) => observer.observe(img));

  // ============================================================================
  // GESTION VISUELLE DES CARTES : Active / désactive
  // ============================================================================

  document.addEventListener("click", (e) => {
    const clickedCard = e.target.closest(".service-card-luxe");

    // Si on clique en dehors d’une carte, on désactive tout
    if (!clickedCard) {
      document
        .querySelectorAll(".service-card-luxe")
        .forEach((card) => card.classList.remove("card-active", "card-open"));
      return;
    }

    // On enlève l’état actif sur toutes les cartes
    document
      .querySelectorAll(".service-card-luxe")
      .forEach((card) => card.classList.remove("card-active"));

    // On active uniquement la carte cliquée
    clickedCard.classList.add("card-active");
  });

  // ============================================================================
  // SYNCHRO COLLAPSE BOOTSTRAP (card-open)
  // ============================================================================

  document.querySelectorAll(".collapse").forEach((collapseEl) => {
    collapseEl.addEventListener("show.bs.collapse", function () {
      const card = this.closest(".service-card-luxe");
      if (card) card.classList.add("card-open");
    });

    collapseEl.addEventListener("hide.bs.collapse", function () {
      const card = this.closest(".service-card-luxe");
      if (card) card.classList.remove("card-open");
    });
  });

  // ============================================================================
  // SLIDER SERVICES — DRAG + INERTIE ULTRA FLUIDE POUR PC
  // ============================================================================

  const slider = document.querySelector(".services-slider");
  if (slider) {
    let isDown = false;
    let startX = 0;
    let scrollLeft = 0;
    let velocity = 0;
    let momentumID;

    // Empêche le drag natif des images
    slider.addEventListener("dragstart", (e) => e.preventDefault());

    const stopMomentum = () => {
      if (momentumID) cancelAnimationFrame(momentumID);
    };

    const momentumLoop = () => {
      slider.scrollLeft += velocity;
      velocity *= 0.97; // coefficient de friction
      if (Math.abs(velocity) > 0.5) {
        momentumID = requestAnimationFrame(momentumLoop);
      }
    };

    slider.addEventListener("mousedown", (e) => {
      isDown = true;
      startX = e.pageX - slider.offsetLeft;
      scrollLeft = slider.scrollLeft;
      stopMomentum(); // on coupe toute inertie en cours
    });

    slider.addEventListener("mouseup", () => {
      isDown = false;
      momentumLoop(); // on relance l’inertie à la fin du drag
    });

    slider.addEventListener("mouseleave", () => {
      if (!isDown) return;
      isDown = false;
      momentumLoop();
    });

    slider.addEventListener("mousemove", (e) => {
      if (!isDown) return;
      e.preventDefault();

      const x = e.pageX - slider.offsetLeft;
      const movement = x - startX;

      // Scroll horizontal en fonction du mouvement
      slider.scrollLeft = scrollLeft - movement;

      // Vitesse utilisée pour l’inertie
      velocity = movement * -0.2;
    });
  }

  /* ============================================================================
   MODALE DE CONFIRMATION — OUVERTURE AVANT LE FORMULAIRE AVIS
   Fonctionnement :
   - L’utilisateur clique sur “Laisser un avis”
   - → ouverture de NOTRE modale premium (#confirm-modal)
   - Si “Oui” → ouverture du formulaire (#avis-wrapper)
   - Si “Annuler” → fermeture simple de la modale
   ============================================================================ */

  // ======= 1. Sélection des éléments HTML =======
  const btnOpenAvis = document.getElementById("btn-open-avis"); // bouton "Laisser un avis"
  const modalConfirm = document.getElementById("confirm-modal"); // overlay modale
  const btnConfirmYes = document.getElementById("confirm-yes"); // bouton "Oui"
  const btnConfirmNo = document.getElementById("confirm-no"); // bouton "Annuler"
  const avisWrapper = document.getElementById("avis-wrapper"); // bloc du formulaire

  // ======= 2. OUVERTURE DE LA MODALE LORS DU CLIC SUR LE BOUTON =======
  if (btnOpenAvis) {
    btnOpenAvis.addEventListener("click", () => {
      // ❗ On empêche l’ancienne popup confirm() d’apparaître
      // et on affiche NOTRE modale premium
      modalConfirm.style.display = "flex";
    });
  }

  // ======= 3. BOUTON “ANNULER” → fermeture sans action =======
  if (btnConfirmNo) {
    btnConfirmNo.addEventListener("click", () => {
      modalConfirm.style.display = "none"; // on masque la modale
    });
  }

  // ======= 4. BOUTON “OUI” → ouverture du formulaire + fermeture modale =======
  if (btnConfirmYes) {
    btnConfirmYes.addEventListener("click", () => {
      modalConfirm.style.display = "none"; // ferme la modale
      avisWrapper.style.display = "block"; // montre le formulaire
      btnOpenAvis.style.display = "none"; // masque le bouton (option premium)

      // Animation douce d’apparition
      avisWrapper.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  // ============================================================================
  // FORMULAIRE AVIS — ENREGISTREMENT SUR LE SERVEUR (POST /api/avis)
  // Ce bloc gère :
  //  - la validation des champs
  //  - la prévention du double envoi
  //  - l'appel API POST sécurisé
  //  - la fermeture du formulaire après envoi
  //  - le réaffichage du bouton principal
  //  - la notification premium stylisée
  // ============================================================================

  // RÉFÉRENCES DOM PRINCIPALES
  const avisForm = document.getElementById("avis-form"); // <form> complet
  const notifAvis = document.getElementById("notif-avis"); // notification premium
  const ratingInput = document.getElementById("avis-rating"); // note sélectionnée (1–5)

  if (avisForm) {
    avisForm.addEventListener("submit", async (e) => {
      e.preventDefault(); // Empêche le refresh page → indispensable

      // ------------------------------------------------------------------------
      // 1. Construction du payload envoyé au serveur
      // ------------------------------------------------------------------------
      const payload = {
        nom: document.getElementById("avis-nom").value.trim(),
        message: document.getElementById("avis-message").value.trim(),
        note: Number(ratingInput.value) || 0,
        statut: "pending", // Tous les avis arrivent en "pending"
        date: new Date().toISOString(), // Date ISO standard
      };

      // ------------------------------------------------------------------------
      // 2. Vérification manuelle — évite les envois vides ou incomplets
      // ------------------------------------------------------------------------
      if (!payload.nom || !payload.message || payload.note === 0) {
        alert("Veuillez remplir tous les champs et sélectionner une note.");
        return; // On stoppe ici → rien n'est envoyé
      }

      // ------------------------------------------------------------------------
      // 3. Désactivation temporaire du bouton submit (anti double clic)
      // ------------------------------------------------------------------------
      const submitBtn = avisForm.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;

      try {
        // ----------------------------------------------------------------------
        // 4. Appel API — Envoi sécurisé au serveur
        // ----------------------------------------------------------------------
        const res = await fetch("/api/avis.php", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        // Si l'API répond autre chose que 200–299 → erreur affichée
        if (!res.ok) {
          alert("Erreur lors de l’envoi de l’avis.");
          if (submitBtn) submitBtn.disabled = false;
          return;
        }

        // ----------------------------------------------------------------------
        // 5. Réinitialisation visuelle du formulaire pour nouvel envoi
        // ----------------------------------------------------------------------
        avisForm.reset();
        ratingInput.value = 0; // On remet les étoiles à zéro

        // ----------------------------------------------------------------------
        // 6. Fermeture du panneau avis
        // ----------------------------------------------------------------------
        if (avisWrapper) {
          avisWrapper.style.display = "none";
        }

        // ----------------------------------------------------------------------
        // 7. Notification premium (fade-in / fade-out)
        // ----------------------------------------------------------------------
        if (typeof showNotifAvis === "function") {
          showNotifAvis();
        }

        // ----------------------------------------------------------------------
        // 8. Réaffichage du bouton central "Laisser un avis"
        // IMPORTANT : inline-block = centrage parfait dans .text-center
        // ----------------------------------------------------------------------
        if (btnOpenAvis) {
          btnOpenAvis.style.display = "inline-block";
        }
      } catch (err) {
        // ----------------------------------------------------------------------
        // 9. Catch → erreurs réseau, JSON, CDN Cloudflare, etc.
        // ----------------------------------------------------------------------
        console.error("Erreur avis :", err);
        alert("Erreur réseau.");
      }

      // ------------------------------------------------------------------------
      // 10. Réactivation du bouton submit pour un envoi futur
      // ------------------------------------------------------------------------
      if (submitBtn) submitBtn.disabled = false;
    });
  }

  // ============================================================================
  // AFFICHAGE DES AVIS VALIDÉS DANS LE CARROUSEL (Loop propre + sans saut)
  // ============================================================================
  async function afficherAvis() {
    try {
      const res = await fetch("/api/avis.php");
      const avis = await res.json();

      const track = document.getElementById("avis-valides");
      if (!track) return;

      const avisValides = avis.filter((a) => a.statut === "valide");

      if (avisValides.length === 0) {
        track.innerHTML = "";
        return;
      }

      let html = avisValides
        .map((a) => {
          const note = Math.max(0, Math.min(5, Number(a.note) || 0));
          const messageHtml = (a.message || "").trim().replace(/\n/g, "<br>");
          const nom = (a.nom || "Client").trim() || "Client";

          return `
          <div class="avis-card">
            <div class="stars">
              ${'<i class="fa-solid fa-star"></i>'.repeat(note)}
              ${'<i class="fa-regular fa-star"></i>'.repeat(5 - note)}
            </div>
            <p class="avis-text">“${messageHtml}”</p>
            <div class="avis-author">— ${nom}</div>
          </div>
        `;
        })
        .join("");

      // On duplique pour l’effet carrousel sans saut visible
      track.innerHTML = html + html;
    } catch (err) {
      console.error("Erreur affichage avis :", err);
    }
  }

  afficherAvis();

  // ============================================================================
  // SYSTÈME D'ÉTOILES — INTERACTION UTILISATEUR
  // ============================================================================
  const stars = document.querySelectorAll(".rating .star");

  if (stars && ratingInput) {
    stars.forEach((star) => {
      // Survol temporaire
      star.addEventListener("mouseover", () => {
        const val = star.dataset.value;
        stars.forEach((s) => {
          s.classList.toggle("active", s.dataset.value <= val);
        });
      });

      // Sélection définitive
      star.addEventListener("click", () => {
        ratingInput.value = star.dataset.value;
      });

      // Retour à l’état sélectionné si on sort du bloc
      star.parentElement.addEventListener("mouseleave", () => {
        const current = ratingInput.value;
        stars.forEach((s) => {
          s.classList.toggle("active", s.dataset.value <= current);
        });
      });
    });
  }

  // ============================================================================
  // NOTIFICATION PREMIUM — Apparition / Disparition
  // ============================================================================
  function showNotifAvis() {
    if (!notifAvis) return;

    notifAvis.classList.add("show");

    setTimeout(() => {
      notifAvis.classList.remove("show");
    }, 2500);
  }

  /* ============================================================================
   OUVERTURE / FERMETURE — MODALE LÉGALE UNIQUE
   ============================================================================ */

  const openLegal = document.getElementById("open-legal"); // lien footer
  const modalLegal = document.getElementById("modal-legal-all");
  const closeLegalOverlay = document.getElementById("close-legal-all");
  const closeLegalBtn = document.getElementById("close-legal-all-btn");

  // Ouvrir
  if (openLegal) {
    openLegal.addEventListener("click", (e) => {
      e.preventDefault();
      modalLegal.classList.add("show");
    });
  }

  // Fermer avec overlay
  if (closeLegalOverlay) {
    closeLegalOverlay.addEventListener("click", () => {
      modalLegal.classList.remove("show");
    });
  }

  // Fermer avec bouton X
  if (closeLegalBtn) {
    closeLegalBtn.addEventListener("click", () => {
      modalLegal.classList.remove("show");
    });
  }

  // ============================================================================
  // FIN DU DOMContentLoaded
  // ============================================================================
});

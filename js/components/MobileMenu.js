/*
 * Menu da telefono (sotto gli 860 px): il pulsante con le due linee apre un pannello a tutto schermo
 * con tutte le sezioni, scritte grandi. Le voci salgono una dopo l'altra (css/nav.css).
 * - le due linee diventano una X; si chiude con la X, con Esc o toccando una voce (poi lo scroll porta alla sezione)
 * - mentre è aperto la pagina sotto non scorre e non si raggiunge con la tastiera (inert)
 * - aria-expanded dice ai lettori di schermo se il pannello è aperto
 * Senza JavaScript il pulsante resta nascosto e nella barra resta solo la busta dei contatti.
 * Su schermi larghi le voci stanno già nella barra: se la finestra si allarga, il menu si chiude.
 */
class MobileMenu {
  static PHONE_QUERY = "(max-width: 860px)";

  constructor(smoothScroll) {
    this.smoothScroll = smoothScroll;
    this.nav = document.querySelector(".nav");
    this.button = document.querySelector(".nav-toggle");
    this.panel = document.getElementById("nav-menu");
    this.pageParts = document.querySelectorAll("main, .site-foot");
  }

  start() {
    if (this.nav === null || this.button === null || this.panel === null) {
      return;
    }
    this.button.hidden = false;
    this.button.addEventListener("click", () => this.toggle());
    document.addEventListener("keydown", (event) => this.closeOnEscape(event));

    // Ogni link della barra chiude il menu: le voci del pannello, il logo e la busta dei contatti
    const links = this.nav.querySelectorAll("a");
    for (const link of links) {
      link.addEventListener("click", () => this.close(false));
    }

    const phone = window.matchMedia(MobileMenu.PHONE_QUERY);
    phone.addEventListener("change", () => {
      if (!phone.matches) {
        this.close(false);
      }
    });
  }

  isOpen() {
    return this.nav.classList.contains("is-open");
  }

  toggle() {
    if (this.isOpen()) {
      this.close(true);
      return;
    }
    this.open();
  }

  open() {
    this.nav.classList.add("is-open");
    document.documentElement.classList.add("menu-open");
    this.button.setAttribute("aria-expanded", "true");
    this.button.setAttribute("aria-label", "Chiudi il menu");
    this.smoothScroll.pause();
    this.setPageInert(true);
    const firstLink = this.panel.querySelector("a");
    if (firstLink !== null) {
      firstLink.focus({ preventScroll: true });
    }
  }

  // returnFocus: true quando si chiude con Esc o con il pulsante, così chi usa la tastiera non si perde.
  // Toccando una voce invece il focus resta sul link e lo scroll porta alla sezione.
  close(returnFocus) {
    if (!this.isOpen()) {
      return;
    }
    this.nav.classList.remove("is-open");
    document.documentElement.classList.remove("menu-open");
    this.button.setAttribute("aria-expanded", "false");
    this.button.setAttribute("aria-label", "Apri il menu");
    this.smoothScroll.resume();
    this.setPageInert(false);
    if (returnFocus) {
      this.button.focus();
    }
  }

  setPageInert(isInert) {
    for (const part of this.pageParts) {
      part.inert = isInert;
    }
  }

  closeOnEscape(event) {
    if (event.key === "Escape") {
      this.close(true);
    }
  }
}

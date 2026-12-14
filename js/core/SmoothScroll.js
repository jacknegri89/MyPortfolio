/*
 * Gestisce lo scroll della pagina:
 * - scroll morbido con la libreria Lenis (se le animazioni sono attive)
 * - click sui link interni (#progetti, #contatti, ...)
 */
class SmoothScroll {
  constructor(environment) {
    this.environment = environment;
    this.lenis = null;
  }

  start() {
    if (!this.environment.reduceMotion && window.Lenis) {
      this.startLenis();
    }
    this.setupAnchorLinks();
  }

  startLenis() {
    this.lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
    this.lenis.on("scroll", (event) => this.onLenisScroll(event));

    const gsap = this.environment.gsap;
    if (gsap) {
      // GSAP ha già un ciclo di animazione: Lenis si aggancia a quello.
      gsap.ticker.add((time) => {
        this.lenis.raf(time * 1000);
      });
      gsap.ticker.lagSmoothing(0);
    } else {
      this.runLenisLoop(performance.now());
    }
  }

  // Ciclo di aggiornamento di Lenis quando GSAP non è disponibile.
  runLenisLoop(time) {
    this.lenis.raf(time);
    requestAnimationFrame((nextTime) => this.runLenisLoop(nextTime));
  }

  onLenisScroll() {
    if (this.environment.scrollTrigger) {
      this.environment.scrollTrigger.update();
    }
  }

  setupAnchorLinks() {
    const links = document.querySelectorAll('a[href^="#"]');
    for (const link of links) {
      link.addEventListener("click", (event) => this.onAnchorClick(event, link));
    }
  }

  onAnchorClick(event, link) {
    // Un altro componente ha già gestito questo click (es. le righe dell'indice dei progetti,
    // che HorizontalProjects porta alla scheda giusta dentro la fila orizzontale)
    if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || event.defaultPrevented || this.environment.reduceMotion || link.matches(".skip-link")) {
      return;
    }

    const id = link.getAttribute("href");

    // "#top" significa "torna in cima" (posizione 0)
    let target = 0;
    if (id !== "#top") {
      target = document.querySelector(id);
    }
    if (target === null) {
      return;
    }

    event.preventDefault();

    if (this.lenis) {
      this.lenis.scrollTo(target, this.getLenisScrollSettings());
    } else if (target === 0) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      target.scrollIntoView({ behavior: "smooth" });
    }
  }

  // Scorre con dolcezza fino a una posizione verticale della pagina (in pixel dall'alto).
  scrollToPosition(top) {
    if (this.lenis) {
      this.lenis.scrollTo(top, this.getLenisScrollSettings());
      return;
    }
    window.scrollTo({ top: top, behavior: "smooth" });
  }

  jumpToPosition(top) {
    if (this.lenis) {
      this.lenis.scrollTo(top, { immediate: true });
    } else {
      window.scrollTo(0, top);
    }
  }

  // Durata e curva degli scorrimenti comandati da un click: partenza veloce, arrivo morbido.
  getLenisScrollSettings() {
    return {
      duration: 1.15,
      easing: (progress) => 1 - Math.pow(1 - progress, 4),
    };
  }

  // true se lo scroll morbido (Lenis) è in funzione: in quel caso pause() blocca davvero la pagina.
  isSmooth() {
    return this.lenis !== null;
  }

  // Blocca lo scroll (usato durante il caricamento iniziale e con la schermata ingrandita aperta).
  pause() {
    if (this.lenis) {
      this.lenis.stop();
    }
  }

  // Riattiva lo scroll.
  resume() {
    if (this.lenis) {
      this.lenis.start();
    }
  }
}

/*
 * Codice, griglia e pagina finita sono tre piani CSS dello stesso sito.
 * Scorrendo si uniscono, mettono in risalto il contatto, poi mostrano
 * lo stesso contenuto su telefono. Senza GSAP rimane la vista esplosa.
 */
class ServicesStage {
  constructor(environment) {
    this.gsap = environment.gsap;
    this.stage = document.getElementById("svc-stage");
  }

  start() {
    if (!this.stage) {
      return;
    }
    this.rows = this.stage.querySelectorAll(".svc");
    this.visual = this.stage.querySelector(".svc-visual");
    this.stack = this.visual.querySelector(".svc-stack");
    this.code = this.visual.querySelector(".svc-code");
    this.front = this.visual.querySelector(".svc-window");
    this.sheen = this.front.querySelector(".svc-sheen");

    const media = this.gsap.matchMedia();
    media.add("(min-width: 1000px) and (min-height: 680px) and (prefers-reduced-motion: no-preference)", () => this.desktop());
    media.add("(max-width: 999px) and (prefers-reduced-motion: no-preference), (max-height: 679px) and (prefers-reduced-motion: no-preference)", () => this.compact());
  }

  // Apertura identica alla vista statica. Usiamo funzioni per ricalcolare
  // le distanze anche dopo il ridimensionamento del contenitore.
  joinLayers(timeline, depth) {
    const distance = () => this.visual.clientWidth * depth;
    const spread = () => this.visual.clientWidth * 0.18;
    timeline.fromTo(this.code, { z: () => -spread() }, { z: () => -distance(), duration: 1 }, 0);
    timeline.fromTo(this.front, { z: spread }, { z: distance, duration: 1 }, 0);
    timeline.fromTo(this.sheen, { xPercent: -42, x: 0 }, { xPercent: 58, duration: 1 }, 0);
  }

  desktop() {
    this.stage.classList.add("is-svc");
    let active = -1;
    const highlight = (time) => {
      const current = Math.min(Math.floor(time), this.rows.length - 1);
      if (current === active) {
        return;
      }
      active = current;
      for (const [index, row] of this.rows.entries()) {
        row.classList.toggle("is-active", index === current);
      }
    };
    highlight(0);
    const timeline = this.gsap.timeline({
      defaults: { ease: "power2.inOut" },
      onUpdate: () => highlight(timeline.time()),
      scrollTrigger: {
        trigger: this.stage,
        start: "center center",
        end: () => "+=" + window.innerHeight * 1.6,
        pin: true,
        scrub: 0.55,
        // Misurare il pin prima della sezione orizzontale dei progetti.
        refreshPriority: 2,
        invalidateOnRefresh: true,
        anticipatePin: 1,
      },
    });

    const preview = this.front.querySelector(".svc-preview");
    const landing = this.front.querySelector(".svc-landing");
    const action = landing.querySelector(".svc-action");
    const pointer = action.querySelector("svg");
    const phone = this.visual.querySelector(".svc-phone");

    // Un secondo di timeline per ogni servizio, con andata e ritorno
    // governati esclusivamente dalla posizione di scorrimento.
    this.joinLayers(timeline, 0.012);
    timeline.to(this.stack, { rotationX: 8, rotationY: -10, rotation: -3, duration: 1.15 }, 0);
    timeline.to(preview, { opacity: 0, scale: 0.94, duration: 0.26 }, 0.8);
    timeline.to(landing, { opacity: 1, duration: 0.24 }, 1.03);
    timeline.fromTo(action, { yPercent: 35, scale: 0.85 }, { yPercent: 0, scale: 1, duration: 0.35 }, 1.05);
    timeline.fromTo(pointer, { xPercent: 300, yPercent: 120, opacity: 0 }, { xPercent: 0, yPercent: 0, opacity: 1, duration: 0.36 }, 1.19);
    timeline.to(action, { scale: 0.93, duration: 0.1, repeat: 1, yoyo: true }, 1.55);
    timeline.to(this.stack, { rotationX: 2, rotationY: 8, rotation: 2, duration: 0.85 }, 1.15);
    timeline.to(landing, { opacity: 0, duration: 0.24 }, 1.83);
    timeline.to(preview, { opacity: 1, scale: 1, duration: 0.28 }, 2.03);
    timeline.to(this.sheen, { xPercent: -55, duration: 0.85 }, 2);
    timeline.to(this.stack, { xPercent: -6, rotationX: 12, rotationY: 18, rotation: 5, duration: 1 }, 2);
    timeline.fromTo(phone, { opacity: 0, yPercent: 28 }, { opacity: 1, yPercent: 0, duration: 0.45 }, 2.28);

    for (const [index, row] of this.rows.entries()) {
      timeline.fromTo(row, { "--svc-progress": 0 }, { "--svc-progress": 1, ease: "none", duration: 1 }, index);
    }
    return () => {
      this.stage.classList.remove("is-svc");
      for (const row of this.rows) {
        row.classList.remove("is-active");
      }
    };
  }

  // Niente blocco dello scroll su telefono. L'assemblaggio accompagna
  // l'ingresso della scena lasciando poi spazio all'elenco completo.
  compact() {
    const timeline = this.gsap.timeline({
      defaults: { ease: "power1.inOut" },
      scrollTrigger: {
        trigger: this.visual,
        start: "top 49%",
        end: "bottom 18%",
        scrub: 0.35,
        invalidateOnRefresh: true,
      },
    });
    this.joinLayers(timeline, 0.04);
    timeline.to(this.stack, { rotationX: 11, rotationY: -6, rotation: -3, duration: 1 }, 0);
  }
}

// Nessun blocco di caricamento. Anche il primo fotogramma lascia i link utilizzabili.
class IntroAnimation {
  constructor(gsap) {
    this.gsap = gsap;
  }

  start() {
    if (!window.scrollY && !location.hash) {
      const timeline = this.gsap.timeline({ defaults: { ease: "power3.out", clearProps: "transform,opacity" } });
      timeline.from(".hero-role, .hero-name span", { y: 28, opacity: 0.45, duration: 1, stagger: 0.08 });
      timeline.from(".intro, .hero-actions", { y: 15, opacity: 0.55, duration: .85, stagger: .08 }, .15);
      timeline.from(".hero-base", { opacity: 0.4, duration: .8 }, .2);
    }
    this.gsap.to(".sculpture", {
      yPercent: 12, ease: "none",
      scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
    });
  }
}

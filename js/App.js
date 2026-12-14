// Avvio progressivo. La scena non blocca mai navigazione e contenuti.
class App {
  constructor() {
    this.environment = new Environment();
    this.smoothScroll = new SmoothScroll(this.environment);
    this.wave = new ParticleWave();
  }

  start() {
    this.startBasics();
    this.startPointerEffects();
    this.startProjectWidgets();
    this.startSmallWidgets();
    this.wave.start();

    if (this.environment.canAnimateWithGsap()) {
      this.startAnimations();
    }
  }

  startBasics() {
    new ContactDetails().start();
    new LocalClock().start();
    new NavBar().start();
    // Prima di smoothScroll.start(): così, toccando una voce, il menu si chiude (e lo scroll riparte)
    // prima che SmoothScroll porti la pagina alla sezione
    new MobileMenu(this.smoothScroll).start();
    new OffscreenPauser().start();
    this.smoothScroll.start();
  }

  startPointerEffects() {
    if (!this.environment.canUseCustomCursor()) {
      return;
    }
    new CustomCursor(this.environment).start();
    new MagneticButtons(this.environment).start();
    new WindowTilt(this.environment).start();
  }

  // Schermate dei progetti: una per progetto, ingrandibile; per Secure Notes il telefono simulato.
  startProjectWidgets() {
    new WorkIndex().start();
    new ShotLightbox(this.environment, this.smoothScroll).start();
    new SecureNotesDemo(this.environment).start();
  }

  startSmallWidgets() {
    new SerialMonitor(document.getElementById("serial-body"), this.environment).start();
    new CopyButtons().start();
    const stackFilter = new StackFilter(this.environment);
    stackFilter.start();
    new StackConstellation(this.environment, stackFilter).start();
  }

  startAnimations() {
    const headings = [];
    const splitElements = document.querySelectorAll(".split");
    for (const element of splitElements) {
      headings.push({ element: element, words: TextSplitter.splitWords(element) });
    }

    const gsap = this.environment.gsap;
    gsap.registerPlugin(...this.environment.getLoadedPlugins());
    this.skipRefreshOnLoad();

    new IntroAnimation(gsap).start();

    const scrollAnimations = new ScrollAnimations(this.environment, headings);
    const steps = scrollAnimations.getSteps();
    steps.push(() => new ServicesStage(this.environment).start());
    this.projects = new HorizontalProjects(this.environment, this.smoothScroll);
    steps.push(() => this.projects.start());
    steps.push(() => new SchematicDraw(this.environment).start());
    steps.push(() => new RuleLines(this.environment).start());
    steps.push(() => new EducationTimeline(this.environment).start());
    steps.push(() => new TextScramble(this.environment).start());
    steps.push(() => this.refreshScrollPositions());
    this.runOneAtATime(steps);
  }

  // Lascia al browser il tempo di aggiornare la pagina tra i gruppi di animazioni.
  runOneAtATime(steps) {
    const next = steps.shift();
    if (next) {
      next();
      setTimeout(() => this.runOneAtATime(steps), 0);
    }
  }

  skipRefreshOnLoad() {
    const scrollTrigger = this.environment.scrollTrigger;
    if (!scrollTrigger) {
      return;
    }
    scrollTrigger.config({ autoRefreshEvents: "visibilitychange,DOMContentLoaded,resize" });
  }

  // Ultimo passo: ora che tutte le animazioni esistono, ScrollTrigger ricalcola le posizioni.
  // (A ogni ridimensionamento lo rifà già da solo.)
  refreshScrollPositions() {
    const scrollTrigger = this.environment.scrollTrigger;
    scrollTrigger.refresh();
    this.projects.followHash();

    // Se i font non sono ancora arrivati, al loro arrivo i testi cambiano altezza: ricalcoliamo ancora
    const fontsAreStillLoading = Boolean(document.fonts) && document.fonts.status !== "loaded";
    if (fontsAreStillLoading) {
      document.fonts.ready.then(() => {
        scrollTrigger.refresh();
        this.projects.followHash();
      });
    }
  }
}

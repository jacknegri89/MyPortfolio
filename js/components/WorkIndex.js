// L'indice rimane un elenco di ancore. Per l'anteprima riutilizziamo gli
// elementi delle schede, così un link o una schermata si aggiorna in un solo punto.
class WorkIndex {
  constructor() {
    this.rows = Array.from(document.querySelectorAll(".work-row"));
    this.preview = document.getElementById("work-preview");
    this.reel = this.preview.querySelector(".work-reel");
    this.open = this.preview.querySelector(".work-open");
    this.links = this.preview.querySelector(".work-links");
    this.caption = this.preview.querySelector(".work-caption-name");
  }

  start() {
    const projects = this.rows.map((row) => document.getElementById(row.hash.slice(1)));
    if (!projects.length || projects.includes(null)) {
      return;
    }
    this.projects = projects;
    this.screens = projects.map((project) => this.buildScreen(project));
    this.rows.forEach((row, index) => {
      // Non cambiare progetto attraversando in diagonale le altre righe verso i link.
      row.addEventListener("pointermove", (event) => {
        if (this.index === index || this.previewTimer || event.pointerType !== "mouse") {
          return;
        }
        this.previewTimer = setTimeout(() => this.select(index), 110);
      });
      row.addEventListener("pointerleave", () => this.cancelPreview());
      row.addEventListener("focus", () => this.select(index));
    });
    this.select(0);
    this.preview.hidden = false;
    this.preview.parentElement.classList.add("has-preview");
  }

  buildScreen(project) {
    const frame = document.createElement("span");
    frame.className = "work-frame";
    const image = project.querySelector(".win-shot");
    if (image) {
      const bar = document.createElement("span");
      bar.className = "work-address";
      bar.textContent = project.querySelector(".win-bar").textContent;
      const shot = image.cloneNode();
      shot.alt = "";
      frame.append(bar, shot);
    } else {
      // Secure Notes è una ricostruzione. Nessun identificatore duplicato
      // e nessun collegamento tra il telefono qui e la simulazione della scheda.
      const phone = project.querySelector(".phone").cloneNode(true);
      phone.removeAttribute("style");
      for (const element of phone.querySelectorAll("[id]")) {
        element.removeAttribute("id");
      }
      frame.classList.add("work-phone");
      frame.append(phone);
    }
    this.reel.append(frame);
    return frame;
  }

  cancelPreview() {
    clearTimeout(this.previewTimer);
    this.previewTimer = 0;
  }

  select(index) {
    this.cancelPreview();
    if (this.index === index) {
      return;
    }
    this.index = index;
    const project = this.projects[index];
    const name = project.querySelector("h3").textContent;
    this.preview.dataset.active = String(index);
    this.rows.forEach((row, i) => row.classList.toggle("is-current", i === index));
    this.screens.forEach((screen, i) => {
      const offset = (i - index + this.screens.length) % this.screens.length;
      screen.dataset.layer = String(offset);
    });
    this.open.href = "#" + project.id;
    this.open.setAttribute("aria-label", "Scopri " + name);
    this.caption.textContent = name;
    this.links.replaceChildren();
    for (const link of project.querySelectorAll(".proj-links a")) {
      const external = link.cloneNode(false);
      external.removeAttribute("class");
      external.textContent = link.textContent.trim();
      external.setAttribute("aria-label", external.textContent + " · " + name);
      this.links.append(external);
    }
    if (!this.links.childElementCount) {
      this.links.textContent = "Ricostruzione dell’interfaccia";
    }
  }
}

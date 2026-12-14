// L'onda della home si chiude su se stessa in tre forme navigabili.
// Il selettore funziona anche con i soli poster, senza Three.js o WebGL.
class ParticleWave {
  constructor() {
    this.canvas = document.getElementById("bg3d");
    this.stage = this.canvas.parentElement;
    this.poster = this.stage.querySelector(".form-poster");
    this.controls = document.querySelector(".form-controls");
    this.playback = this.controls.querySelector(".form-motion");
    this.paused = false;
    this.motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    this.index = 0;
    this.visible = false;
    this.frame = 0;
    this.time = 0;
    this.drag = null;
    this.events = new AbortController();
    this.renderFrame = (now) => this.render(now);
    this.resetView();
  }

  start() {
    const signal = this.events.signal;
    this.controls.hidden = false;
    this.controls.querySelector(".form-prev").addEventListener("click", () => this.select(-1), { signal });
    this.controls.querySelector(".form-next").addEventListener("click", () => this.select(1), { signal });
    this.playback.addEventListener("click", () => {
      this.paused = !this.paused;
      let label = "Pausa animazione";
      if (this.paused) {
        label = "Riprendi animazione";
      }
      this.playback.setAttribute("aria-label", label);
      this.playback.classList.toggle("paused", this.paused);
      this.update();
    }, { signal });
    this.bindInput(signal);
    this.motion.addEventListener("change", () => {
      if (this.motion.matches) {
        this.disposeScene();
      } else {
        this.update();
      }
    }, { signal });
    this.canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      this.lost = true;
      this.disposeScene();
    }, { signal });
    this.canvas.addEventListener("webglcontextrestored", () => {
      this.lost = false;
      this.update();
    }, { signal });
    document.addEventListener("visibilitychange", () => this.update(), { signal });
    window.addEventListener("pagehide", (event) => {
      this.disposeScene();
      if (!event.persisted) {
        this.events.abort();
        this.observer?.disconnect();
        this.resizeObserver?.disconnect();
      }
    }, { signal });
    window.addEventListener("pageshow", () => this.update(), { signal });
    document.getElementById("three-script").addEventListener("load", () => this.update(), { once: true, signal });
    if (window.ResizeObserver) {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.stage);
    } else {
      window.addEventListener("resize", () => this.resize(), { signal });
    }
    if (window.IntersectionObserver) {
      this.observer = new IntersectionObserver(([entry]) => {
        this.visible = entry.isIntersecting;
        this.update();
      });
      this.observer.observe(this.stage);
    } else {
      this.visible = true;
      this.update();
    }
  }

  select(direction) {
    const count = WaveForms.models.length;
    this.index = (this.index + direction + count) % count;
    const model = WaveForms.models[this.index];
    this.poster.src = "assets/forms/" + model.file + ".webp";
    this.controls.style.setProperty("--offset", this.index * 100 + "%");
    document.getElementById("form-count").textContent = String(this.index + 1).padStart(2, "0");
    document.getElementById("form-name").textContent = model.name + ", scultura ";
    this.resetView();
    if (this.mesh) {
      this.mesh.geometry.dispose();
      this.mesh.geometry = WaveForms.geometry(this.index);
      if (!this.paused) {
        this.turn = direction * 0.94;
      }
      this.update();
    }
  }

  resetView() {
    this.x = 0;
    this.y = 0;
    this.targetX = 0;
    this.targetY = 0;
    this.tiltX = 0;
    this.tiltY = 0;
    this.turn = 0;
    this.time = 0;
  }

  bindInput(signal) {
    const element = this.canvas;
    element.addEventListener("pointerdown", (event) => {
      if (!event.isPrimary || event.button !== 0) {
        return;
      }
      element.setPointerCapture(event.pointerId);
      this.drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
      this.targetX += this.tiltX;
      this.targetY += this.tiltY;
      this.tiltX = 0;
      this.tiltY = 0;
    }, { signal });
    element.addEventListener("pointermove", (event) => {
      if (this.drag && this.drag.id === event.pointerId) {
        const factor = Math.PI * 1.65 / this.size;
        this.targetY += (event.clientX - this.drag.x) * factor;
        this.targetX += (event.clientY - this.drag.y) * factor;
        this.drag.x = event.clientX;
        this.drag.y = event.clientY;
        if (this.paused) {
          this.update();
        }
      } else if (!this.paused && event.pointerType === "mouse") {
        this.tiltX = (event.offsetY / this.size - 0.5) * 0.56;
        this.tiltY = (event.offsetX / this.size - 0.5) * 0.68;
      }
    }, { passive: true, signal });
    const release = () => {
      this.drag = null;
      this.tiltX = 0;
      this.tiltY = 0;
    };
    element.addEventListener("lostpointercapture", release, { signal });
    element.addEventListener("pointerleave", release, { signal });
    window.addEventListener("blur", release, { signal });
    element.addEventListener("keydown", (event) => {
      switch (event.key) {
        case "ArrowUp": this.targetX -= 0.24; break;
        case "ArrowDown": this.targetX += 0.24; break;
        case "ArrowLeft": this.targetY -= 0.24; break;
        case "ArrowRight": this.targetY += 0.24; break;
        case "Enter":
        case "Home": this.resetView(); break;
        default: return;
      }
      event.preventDefault();
      if (this.paused) {
        this.update();
      }
    }, { signal });
  }

  update() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    if (!window.THREE || !this.visible || this.motion.matches || this.lost || document.hidden) {
      return;
    }
    this.last = 0;
    this.frame = requestAnimationFrame(this.renderFrame);
  }

  build() {
    const options = { alpha: true, antialias: true, powerPreference: "low-power" };
    const gl = this.canvas.getContext("webgl2", options) || this.canvas.getContext("webgl", options);
    if (!gl) {
      this.lost = true;
      return;
    }
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, context: gl, ...options });
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    this.camera.position.z = 7;
    this.mesh = new THREE.Mesh(WaveForms.geometry(this.index), WaveForms.material());
    this.dust = WaveForms.particles();
    this.scene.add(this.mesh, this.dust);
    this.resize();
  }

  resize() {
    if (!this.renderer) {
      return;
    }
    this.size = Math.max(1, this.stage.offsetWidth);
    const resolution = Math.min(1152, Math.round(this.size * Math.min(1.85, window.devicePixelRatio)));
    this.renderer.setSize(resolution, resolution, false);
    if (this.paused) {
      this.update();
    }
  }

  render(now) {
    if (!this.renderer) {
      try {
        this.build();
      } catch {
        this.lost = true;
        this.disposeScene();
        return;
      }
      if (!this.renderer) {
        return;
      }
    }
    if (!this.paused) {
      this.frame = requestAnimationFrame(this.renderFrame);
    }
    // Meno fotogrammi durante l'oscillazione lenta, piena fluidità al trascinamento.
    let wait = 1000 / 32;
    if (this.drag || Math.abs(this.turn) > 0.01 || Math.abs(this.targetY + this.tiltY - this.y) > 0.01 ||
        Math.abs(this.targetX + this.tiltX - this.x) > 0.01) {
      wait = 1000 / 65;
    }
    if (this.last && now - this.last < wait) {
      return;
    }
    const dt = Math.min((now - (this.last || now)) / 1000, 0.08);
    this.last = now;
    let ease = 1;
    if (!this.paused) {
      this.time += dt;
      ease = 1 - Math.exp(-dt * 9);
    }
    this.x += (this.targetX + this.tiltX - this.x) * ease;
    this.y += (this.targetY + this.tiltY - this.y) * ease;
    this.turn *= Math.exp(-dt * 5.3);
    const model = WaveForms.models[this.index];
    const pose = model.angle;
    this.mesh.rotation.set(
      pose[0] + this.x + 0.135 * Math.sin(this.time * 0.53),
      pose[1] + this.y + this.turn + 0.24 * Math.sin(this.time * 0.37),
      pose[2] + 0.09 * Math.sin(this.time * 0.32)
    );
    this.mesh.scale.setScalar(model.scale * (1 - 0.16 * Math.abs(this.turn)));
    this.mesh.material.uniforms.phase.value = this.time * 0.57;
    this.mesh.material.uniforms.fan.value = this.turn * 0.94;
    this.dust.rotation.z = this.time * 0.035 + this.y * 0.25;
    this.renderer.render(this.scene, this.camera);
    if (this.canvas.hidden && !this.lost) {
      this.playback.hidden = false;
      this.canvas.hidden = false;
      this.poster.hidden = true;
    }
  }

  disposeScene() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.playback.hidden = true;
    this.canvas.hidden = true;
    this.poster.hidden = false;
    this.mesh?.geometry.dispose();
    this.mesh?.material.dispose();
    this.dust?.material.dispose();
    this.dust?.geometry.dispose();
    this.dust = null;
    this.renderer?.dispose();
    this.mesh = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
  }
}

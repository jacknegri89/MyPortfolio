// Sculture procedurali. Ogni lamella segue la stessa curva chiusa e ruota
// con il suo piano normale. Tutti i nastri di una forma usano un'unica mesh.
class WaveForms {
  static models = [
    { name: "Flusso", file: "flusso", turns: 1, width: 0.72, depth: 0.32, blades: 26, angle: [0.16, -0.37, 3.62], scale: 1 },
    { name: "Orbita", file: "orbita", turns: 0, width: 1.55, depth: 0.12, blades: 35, angle: [0.52, -0.28, 0.47], scale: 1.02 },
    { name: "Nodo", file: "nodo", turns: 1, width: 0.40, depth: 0.29, blades: 19, angle: [-0.42, 0.12, -0.35], scale: 0.95 }
  ];

  static center(index, t) {
    if (index === 2) {
      return new THREE.Vector3(
        (Math.sin(t) + 2 * Math.sin(2 * t)) * 0.5,
        (Math.cos(t) - 2 * Math.cos(2 * t)) * 0.5,
        -0.66 * Math.sin(3 * t)
      );
    }
    const r = 1.08 + 0.1 * Math.sin(3 * t + 0.3);
    return new THREE.Vector3(r * Math.cos(t), r * Math.sin(t), 0.52 * Math.sin(2 * t + 0.8));
  }

  static geometry(index) {
    const form = WaveForms.models[index];
    const geometry = new THREE.BufferGeometry();
    const positions = [];
    const normals = [];
    const finish = [];
    const indices = [];
    const ring = 12;
    // Anche i browser WebGL 1 senza indici a 32 bit possono disegnare la mesh.
    const segments = Math.min(192, Math.floor(65535 / (ring * form.blades)) - 1);
    const tau = Math.PI * 2;
    const point = new THREE.Vector3();
    const normal = new THREE.Vector3();
    const axis = new THREE.Vector3(0, 0, 1);
    const across = new THREE.Vector3();
    const up = new THREE.Vector3();
    const widthStep = 2 * form.width / form.blades;
    const bevel = widthStep * 0.445;

    for (let s = 0; s <= segments; s++) {
      const t = tau * s / segments;
      const center = WaveForms.center(index, t);
      const tangent = WaveForms.center(index, t + 0.001).sub(WaveForms.center(index, t - 0.001)).normalize();
      across.crossVectors(tangent, axis).normalize();
      across.applyAxisAngle(tangent, t * form.turns + 0.48);
      up.crossVectors(across, tangent).normalize();

      for (let blade = 0; blade < form.blades; blade++) {
        const u = (blade + 0.5) * 2 / form.blades - 1;
        const arc = Math.sqrt(1 - u * u);
        let half = form.depth * arc - bevel;
        let offset = u * form.width;
        if (index === 1) {
          center.set(0.13 * Math.sin(u * 3.14), u * form.width, 0);
          up.set(Math.cos(t), 0, Math.sin(t));
          across.set(0, 1, 0);
          offset = 0;
          half = form.width * arc * (0.95 + 0.08 * Math.cos(3 * t + u * 5));
        }
        const start = positions.length / 3;
        for (let k = 0; k < ring; k++) {
          // Due semicerchi uniti dai fianchi piatti della lamella.
          const side = Math.floor(k / (ring / 2));
          const angle = Math.PI * (side + (k % (ring / 2)) / (ring / 2 - 1));
          const x = Math.cos(angle);
          const y = Math.sin(angle);
          point.copy(center).addScaledVector(across, offset + bevel * x)
            .addScaledVector(up, half * (1 - 2 * side) + bevel * y);
          normal.copy(across).multiplyScalar(x).addScaledVector(up, y).normalize();
          positions.push(point.x, point.y, point.z);
          normals.push(normal.x, normal.y, normal.z);
          finish.push(u, y, (blade % 9) / 9);
          if (s < segments) {
            const a = start + k;
            const b = start + (k + 1) % ring;
            const step = ring * form.blades;
            indices.push(a, b + step, b, a, a + step, b + step);
          }
        }
      }
    }
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute("finish", new THREE.Float32BufferAttribute(finish, 3));
    geometry.setIndex(indices);
    return geometry;
  }

  // Particelle dell'onda originale, distribuite su una fascia inclinata
  // dietro il metallo. La profondità della scena determina le occlusioni.
  static particles() {
    const field = new THREE.BufferGeometry();
    const points = [];
    for (let i = 0; i < 1450; i++) {
      const t = Math.random() * Math.PI * 2;
      const r = 1.65 + Math.random() * 0.6;
      points.push(r * Math.cos(t), r * Math.sin(t), (Math.random() - 0.5) * 0.68);
    }
    field.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    const light = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying float brightness;
        void main() {
          vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          float fade = 1.0 - smoothstep(0.82, 0.99, length(clip.xy / clip.w));
          brightness = fade * (0.32 + position.z * 0.8);
          gl_Position = clip;
          gl_PointSize = 1.6 + position.z * 2.8;
        }
      `,
      fragmentShader: `
        varying float brightness;
        void main() {
          float falloff = 1.0 - smoothstep(0.1, 0.5, length(gl_PointCoord - 0.5));
          gl_FragColor = vec4(0.32, 0.66, 1.0, brightness * falloff);
        }
      `
    });
    const dust = new THREE.Points(field, light);
    dust.rotation.set(0.5, 0.28, 0);
    dust.position.z = -0.75;
    return dust;
  }

  static material() {
    return new THREE.ShaderMaterial({
      uniforms: { phase: { value: 0 }, fan: { value: 0 } },
      vertexShader: `
        attribute vec3 finish;
        uniform float fan;
        varying vec3 vFinish;
        varying vec3 vPosition;
        varying vec3 vNormal;
        void main() {
          vFinish = finish;
          // In ingresso le lamelle ruotano a ventaglio e si ricompongono in ordine.
          float angle = fan * finish.x;
          mat2 turn = mat2(cos(angle), sin(angle), -sin(angle), cos(angle));
          vec4 pos = modelViewMatrix * vec4(turn * position.xy, position.z, 1.0);
          vPosition = pos.xyz;
          vNormal = normalMatrix * vec3(turn * normal.xy, normal.z);
          gl_Position = projectionMatrix * pos;
        }
      `,
      fragmentShader: `
        uniform float phase;
        varying vec3 vFinish;
        varying vec3 vPosition;
        varying vec3 vNormal;
        // I riflessi dei pannelli luminosi sono calcolati nello spazio della camera.
        float panel(float x, float size, float feather) {
          return 1.0 - smoothstep(size, size + feather, abs(x));
        }
        void main() {
          vec3 n = normalize(vNormal);
          vec3 eye = normalize(-vPosition);
          vec3 r = reflect(-eye,n);
          vec3 p = vPosition + vec3(0.,0.,7.);
          float rim = pow(1.0-abs(dot(n,eye)), 3.0);
          float edge = smoothstep(0.0,0.65,abs(vFinish.y));
          float face = smoothstep(0.88,1.0,abs(vFinish.x));
          float ao = max(0.82 * edge,face);
          float glow = sin(p.x*2.7 + p.y*1.6 + p.z*1.4 + phase);
          float light = dot(r,vec3(-0.49,0.82,0.29)) + p.y*0.095;
          float strip = dot(r,vec3(0.87,0.42,0.24)) + p.x*0.16;
          float back = dot(r,vec3(-0.12,0.73,-0.65));
          vec3 ice = vec3(0.78,0.89,1.0);
          vec3 blue = vec3(0.016,0.4,1.);
          vec3 metal = vec3(.018,.04,.083);
          metal += vec3(.06,.17,.36) * (0.6+0.4*glow);
          metal += ice * panel(light-0.69,0.04,0.18) * 1.15;
          metal += ice * panel(strip+0.72,0.018,0.09) * 0.88;
          metal += blue * panel(strip-0.51,0.09,0.31) * 1.15;
          metal += blue * panel(back+0.76,0.11,0.12);
          metal += ice * panel(back-0.88,0.04,0.05);
          metal += 0.36 * ice * rim;
          metal *= 0.08 + 0.92 * ao;
          metal += blue * (0.68 + 0.44 * glow) * (1.0-edge) * (1.0-face) * smoothstep(0.71,0.99,vFinish.z);
          metal *= smoothstep(-1.35,0.85,p.z)*0.76+0.24;
          metal += blue * 0.28 * edge * smoothstep(0.1,0.92,glow);
          gl_FragColor = vec4(metal,1.);
        }
      `
    });
  }
}

/* ============================================================
   CORTEX — particles.js
   1. Galaxy sphere (Three.js) — Hero canvas
   2. Ambient star field — CTA canvas
   ============================================================ */

(function () {
  'use strict';

  /* ── Helpers ── */
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function rand(min, max) { return Math.random() * (max - min) + min; }

  /* ══════════════════════════════════════════════════════════
     1. HERO GALAXY — Three.js
  ══════════════════════════════════════════════════════════ */

  const heroCanvas = document.getElementById('galaxyCanvas');
  if (!heroCanvas || typeof THREE === 'undefined') {
    initFallbackCanvas();
  } else {
    initGalaxy(heroCanvas);
  }

  function initGalaxy(canvas) {
    /* Scene */
    const scene    = new THREE.Scene();
    const W        = canvas.clientWidth  || window.innerWidth;
    const H        = canvas.clientHeight || window.innerHeight;
    const camera   = new THREE.PerspectiveCamera(60, W / H, 0.1, 1000);
    camera.position.set(0, 0, 4.5);

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setSize(W, H);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1));
    renderer.setClearColor(0x000000, 0);

    /* ── Galaxy geometry ── */
    const TOTAL      = Math.min(2600, Math.max(1200, Math.floor(window.innerWidth * 1.2)));
    const ARMS       = 5;
    const ARM_SPIN   = 2.8;    // how tightly arms wind
    const ARM_WIDTH  = 0.38;   // spread perpendicular to arm
    const RADIUS     = 2.2;
    const CORE_RATIO = 0.18;   // fraction of particles in dense core

    const positions = new Float32Array(TOTAL * 3);
    const colors    = new Float32Array(TOTAL * 3);
    const sizes     = new Float32Array(TOTAL);

    /* Color palette: deep purple → violet → pale lavender → white core */
    const cPurple  = new THREE.Color('#5B21B6');
    const cViolet  = new THREE.Color('#7C3AED');
    const cLavend  = new THREE.Color('#A78BFA');
    const cPale    = new THREE.Color('#C4B5FD');
    const cWhite   = new THREE.Color('#F0EEFF');
    const cBlue    = new THREE.Color('#3B82F6');
    const cPink    = new THREE.Color('#EC4899');

    for (let i = 0; i < TOTAL; i++) {
      const i3 = i * 3;

      /* ---- position ---- */
      let x, y, z;

      if (i < TOTAL * CORE_RATIO) {
        /* Dense bright core */
        const r   = Math.pow(Math.random(), 2) * RADIUS * 0.25;
        const phi = Math.random() * Math.PI * 2;
        const tht = Math.acos(2 * Math.random() - 1);
        x = r * Math.sin(tht) * Math.cos(phi);
        y = r * Math.sin(tht) * Math.sin(phi) * 0.3;
        z = r * Math.cos(tht);
      } else {
        /* Spiral arms */
        const arm    = Math.floor(Math.random() * ARMS);
        const dist   = Math.pow(Math.random(), 0.6) * RADIUS;
        const angle  = (arm / ARMS) * Math.PI * 2
                       + dist * ARM_SPIN
                       + rand(-ARM_WIDTH, ARM_WIDTH);
        const spread = rand(-1, 1) * ARM_WIDTH * (1 - dist / RADIUS) * 0.6;
        x = Math.cos(angle) * dist + spread * rand(-0.4, 0.4);
        y = rand(-1, 1) * 0.06 * (RADIUS - dist + 0.5);
        z = Math.sin(angle) * dist + spread * rand(-0.4, 0.4);
      }

      positions[i3]     = x;
      positions[i3 + 1] = y;
      positions[i3 + 2] = z;

      /* ---- color ---- */
      const dist  = Math.sqrt(x * x + z * z);
      const ratio = clamp(dist / RADIUS, 0, 1);
      let col;

      /* Occasional blue/pink accent stars */
      const rng = Math.random();
      if (rng < 0.03) {
        col = cBlue.clone();
      } else if (rng < 0.05) {
        col = cPink.clone();
      } else if (ratio < 0.1) {
        col = cWhite.clone().lerp(cPale, rand(0, 0.4));
      } else if (ratio < 0.3) {
        col = cPale.clone().lerp(cLavend, rand(0, 1));
      } else if (ratio < 0.6) {
        col = cLavend.clone().lerp(cViolet, rand(0, 1));
      } else {
        col = cViolet.clone().lerp(cPurple, rand(0, 1));
      }

      colors[i3]     = col.r;
      colors[i3 + 1] = col.g;
      colors[i3 + 2] = col.b;

      /* ---- size ---- */
      sizes[i] = ratio < 0.15
        ? rand(1.1, 2.0)
        : rand(0.35, 1.2);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color',    new THREE.BufferAttribute(colors,    3));
    geo.setAttribute('size',     new THREE.BufferAttribute(sizes,     1));

    /* ── Custom shader material ── */
    const mat = new THREE.ShaderMaterial({
      vertexShader: `
        attribute float size;
        varying vec3 vColor;
        varying float vDist;
        void main() {
          vColor = color;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vDist = length(mvPos.xyz);
          gl_PointSize = size * (120.0 / -mvPos.z);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vDist;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float alpha = 1.0 - smoothstep(0.0, 0.5, d);
          alpha *= 0.85;
          gl_FragColor = vec4(vColor, alpha);
        }
      `,
      transparent: true,
      vertexColors: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const points = new THREE.Points(geo, mat);
    scene.add(points);

    /* ── Mouse interaction ── */
    const mouse   = { x: 0, y: 0 };
    const target  = { rx: 0.12, ry: 0.0 };
    const current = { rx: 0.12, ry: 0.0 };

    window.addEventListener('mousemove', (e) => {
      mouse.x = (e.clientX / window.innerWidth  - 0.5) * 2;
      mouse.y = (e.clientY / window.innerHeight - 0.5) * 2;
      target.rx = mouse.y * 0.25 + 0.12;
      target.ry = mouse.x * 0.35;
    }, { passive: true });

    /* Touch support */
    window.addEventListener('touchmove', (e) => {
      const t = e.touches[0];
      mouse.x = (t.clientX / window.innerWidth  - 0.5) * 2;
      mouse.y = (t.clientY / window.innerHeight - 0.5) * 2;
      target.rx = mouse.y * 0.25 + 0.12;
      target.ry = mouse.x * 0.35;
    }, { passive: true });

    /* ── Scroll-based zoom ── */
    let scrollProgress = 0;
    window.addEventListener('scroll', () => {
      const hero = document.getElementById('hero');
      if (!hero) return;
      const rect  = hero.getBoundingClientRect();
      const total = hero.offsetHeight;
      scrollProgress = clamp(-rect.top / total, 0, 1);
    }, { passive: true });

    /* ── Resize ── */
    const onResize = () => {
      const w = canvas.clientWidth  || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    /* ── Animate ── */
    let frame = 0;
    let rafId;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      frame++;

      /* Smooth rotation follow */
      current.rx = lerp(current.rx, target.rx, 0.04);
      current.ry = lerp(current.ry, target.ry, 0.04);

      /* Gentle auto-spin + scroll drift */
      points.rotation.x = current.rx;
      points.rotation.y = current.ry + frame * 0.0008;
      points.rotation.z = frame * 0.0002;

      /* Slight camera pull-back on scroll */
      camera.position.z = lerp(camera.position.z, 4.5 + scrollProgress * 1.5, 0.05);

      /* Gentle breathing scale */
      const breath = 1 + Math.sin(frame * 0.012) * 0.012;
      points.scale.setScalar(breath);

      renderer.render(scene, camera);
    };
    animate();

    /* Pause when tab hidden */
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        cancelAnimationFrame(rafId);
      } else {
        animate();
      }
    });
  }

  /* ══════════════════════════════════════════════════════════
     2. CTA SECTION — Lightweight canvas star field
  ══════════════════════════════════════════════════════════ */

  const ctaCanvas = document.getElementById('ctaCanvas');
  if (ctaCanvas) initCtaCanvas(ctaCanvas);

  function initCtaCanvas(canvas) {
    const ctx = canvas.getContext('2d');
    let W, H, stars = [];

    const STAR_COUNT = 40;

    function resize() {
      W = canvas.width  = canvas.offsetWidth;
      H = canvas.height = canvas.offsetHeight;
      buildStars();
    }

    function buildStars() {
      stars = [];
      for (let i = 0; i < STAR_COUNT; i++) {
        stars.push({
          x:     Math.random() * W,
          y:     Math.random() * H,
          r:     rand(0.4, 1.8),
          speed: rand(0.08, 0.35),
          phase: Math.random() * Math.PI * 2,
          freq:  rand(0.008, 0.025),
          color: Math.random() < 0.12
            ? `rgba(167,139,250,`   /* purple accent */
            : `rgba(240,238,255,`,  /* white */
        });
      }
    }

    let frame = 0;
    function draw() {
      requestAnimationFrame(draw);
      ctx.clearRect(0, 0, W, H);
      frame++;

      for (const s of stars) {
        const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(frame * s.freq + s.phase));
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = s.color + alpha + ')';
        ctx.fill();

        /* Slow vertical drift */
        s.y -= s.speed * 0.3;
        if (s.y < -2) s.y = H + 2;
      }

      /* Nebula glow blobs */
      const t = frame * 0.006;
      const blobs = [
        { x: W * 0.3 + Math.sin(t) * 30,       y: H * 0.4 + Math.cos(t * 0.7) * 20,       r: 140, a: 0.07 },
        { x: W * 0.7 + Math.cos(t * 0.8) * 25, y: H * 0.6 + Math.sin(t * 1.1) * 18,       r: 110, a: 0.06 },
        { x: W * 0.5 + Math.sin(t * 1.3) * 40, y: H * 0.5 + Math.cos(t * 0.5) * 30,       r: 180, a: 0.05 },
      ];
      for (const b of blobs) {
        const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
        g.addColorStop(0,   `rgba(124,58,237,${b.a})`);
        g.addColorStop(0.5, `rgba(124,58,237,${b.a * 0.4})`);
        g.addColorStop(1,   'rgba(124,58,237,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
    }

    resize();
    draw();
    window.addEventListener('resize', resize, { passive: true });
  }

  /* ══════════════════════════════════════════════════════════
     3. FALLBACK — Pure canvas galaxy (no Three.js)
  ══════════════════════════════════════════════════════════ */

  function initFallbackCanvas() {
    const canvas = document.getElementById('galaxyCanvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    let W, H, particles = [];
    const COUNT = 800;

    function resize() {
      W = canvas.width  = canvas.offsetWidth  || window.innerWidth;
      H = canvas.height = canvas.offsetHeight || window.innerHeight;
      buildParticles();
    }

    function buildParticles() {
      particles = [];
      const cx = W / 2, cy = H / 2;
      for (let i = 0; i < COUNT; i++) {
        const angle  = Math.random() * Math.PI * 2;
        const dist   = Math.pow(Math.random(), 0.55) * Math.min(W, H) * 0.44;
        const spiral = angle + dist * 0.004;
        particles.push({
          x:     cx + Math.cos(spiral) * dist,
          y:     cy + Math.sin(spiral) * dist * 0.38,
          r:     rand(0.5, 2),
          angle: spiral,
          dist,
          speed: rand(0.0002, 0.0006),
          alpha: rand(0.3, 0.9),
          hue:   260 + Math.random() * 60,
        });
      }
    }

    let frame = 0;
    function draw() {
      requestAnimationFrame(draw);
      ctx.clearRect(0, 0, W, H);
      frame++;

      for (const p of particles) {
        p.angle += p.speed;
        const cx = W / 2, cy = H / 2;
        p.x = cx + Math.cos(p.angle) * p.dist;
        p.y = cy + Math.sin(p.angle) * p.dist * 0.38;
        const twinkle = 0.5 + 0.5 * Math.sin(frame * 0.04 + p.dist);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${p.hue}, 80%, 75%, ${p.alpha * twinkle})`;
        ctx.fill();
      }
    }

    resize();
    draw();
    window.addEventListener('resize', resize, { passive: true });
  }

  /* ══════════════════════════════════════════════════════════
     4. AMBIENT BACKGROUND STARS (DOM-based, CSS animated)
  ══════════════════════════════════════════════════════════ */

  function spawnDomStars() {
    const COUNT = 18;
    const frag  = document.createDocumentFragment();

    for (let i = 0; i < COUNT; i++) {
      const s = document.createElement('div');
      s.className = 'star';
      const size = rand(1, 3);
      Object.assign(s.style, {
        left:   rand(0, 100) + 'vw',
        top:    rand(0, 100) + 'vh',
        width:  size + 'px',
        height: size + 'px',
        '--d':       rand(3, 8) + 's',
        '--delay':   rand(0, 6) + 's',
        '--min-op':  rand(0.04, 0.15),
        '--max-op':  rand(0.4, 0.9),
      });
      frag.appendChild(s);
    }
    document.body.appendChild(frag);
  }

  /* Wait for DOM */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', spawnDomStars);
  } else {
    spawnDomStars();
  }

})();

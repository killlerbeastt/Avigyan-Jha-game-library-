'use strict';
/* ================================================================
   ARCADE HUB — script.js  (Main Page Only)
   ================================================================
   Contents:
   1. CursorParticleSystem  — enhanced glowing trail with warm palette
   2. Controller3D          — detailed Three.js model (Web Fallback)
                              NOTE: The core 3D Controller is strictly
                              developed in C++ (see controller.cpp).
                              This JS implementation serves as the
                              high-fidelity web fallback engine.
   3. GameLauncher          — opens Tetris / Flappy in separate windows
   4. Misc animations       — credit counter, ambient effects
   ================================================================ */

/* ── Shorthand selector ─────────────────────────────────────── */
const $ = (s) => document.querySelector(s);


/* ================================================================
   1. CURSOR PARTICLE SYSTEM  — Enhanced Warm Palette Edition
   ─────────────────────────────────────────
   WHAT IT DOES:
   • We keep the custom SVG cursor from CSS (cursor.svg) as the
     visible pointer. This is the "image" cursor the user asked for.
   • On top of that, we draw a particle TRAIL: when the mouse moves,
     we spawn glowing sparks that drift upward and fade out.
   • Three layers of particles:
       A. Primary sparks  — bright, short-lived specks
       B. Comet tail      — elongated streaks along the direction
       C. Burst on click  — a radial explosion of 20 particles

   PHYSICS (same as before but with new math improvements):
   • velocity (vx, vy) determined by random angle + speed
   • Each frame: position += velocity
   • A micro-gravity lifts sparks upward (vy -= 0.05/frame)
   • life starts at 1.0, decreases by `decay` per frame
   • When life ≤ 0: particle removed
   • Alpha = life² (quadratic fade looks more natural than linear)
   ================================================================ */
const CursorParticleSystem = (() => {

  const CANVAS  = $('#particle-canvas');
  let   CTX;

  /* Warm palette — three signature colors + blends */
  const COLORS = [
    '#FFB6A6', // peach
    '#FFEBD3', // cream
    '#67A2C5', // steel blue
    '#E8906E', // deep peach
    '#FFD0BC', // light peach
    '#A8D4EE', // light blue
  ];

  let particles = [];
  let mx = window.innerWidth  / 2;
  let my = window.innerHeight / 2;
  let prevMx = mx, prevMy = my;

  /* Resize canvas to fill window */
  function resize() {
    CANVAS.width  = window.innerWidth;
    CANVAS.height = window.innerHeight;
  }

  /**
   * Spawns particles at the mouse position.
   * @param {number} mx - Mouse X
   * @param {number} my - Mouse Y
   * @param {number} count - How many to spawn
   * @param {number} extraSpeed - Extra multiplier for click bursts
   */
  function spawn(mouseX, mouseY, count, extraSpeed = 1) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (0.4 + Math.random() * 2.2) * extraSpeed;

      particles.push({
        x:      mouseX,
        y:      mouseY,
        vx:     Math.cos(angle) * speed,
        vy:     Math.sin(angle) * speed - 0.5, // slight upward bias
        life:   1.0,
        decay:  0.018 + Math.random() * 0.025,
        size:   1.8 + Math.random() * 3.0,
        color:  COLORS[Math.floor(Math.random() * COLORS.length)],
        type:   Math.random() < 0.3 ? 'star' : 'circle', // some star shapes
      });
    }
  }

  /**
   * Spawns comet-tail particles: positioned along the vector from
   * the previous mouse position to the current one, giving a
   * "motion blur" effect when the mouse moves fast.
   */
  function spawnTail() {
    const dx = mx - prevMx;
    const dy = my - prevMy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 2) return;

    // Spawn along the movement vector
    const steps = Math.min(Math.floor(dist / 6), 5);
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      particles.push({
        x:      prevMx + dx * t + (Math.random() - 0.5) * 4,
        y:      prevMy + dy * t + (Math.random() - 0.5) * 4,
        vx:     (Math.random() - 0.5) * 1.2,
        vy:     (Math.random() - 0.5) * 1.2 - 0.4,
        life:   0.7,
        decay:  0.035 + Math.random() * 0.02,
        size:   1.0 + Math.random() * 2.0,
        color:  Math.random() < 0.6 ? '#FFB6A6' : '#FFEBD3',
        type:   'circle',
      });
    }
  }

  /**
   * Draws a 5-pointed star shape on the canvas context.
   * Used for the 'star' type particles (30% of spawns).
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} cx - Center X
   * @param {number} cy - Center Y
   * @param {number} r  - Outer radius
   */
  function drawStar(ctx, cx, cy, r) {
    const inner = r * 0.4;
    const pts   = 5;
    ctx.beginPath();
    for (let i = 0; i < pts * 2; i++) {
      const angle  = (i * Math.PI) / pts - Math.PI / 2;
      const radius = i % 2 === 0 ? r : inner;
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  /* Main animation loop */
  function animate() {
    CTX.clearRect(0, 0, CANVAS.width, CANVAS.height);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];

      /* ── Physics ──────────────────────────────────────────── */
      p.x   += p.vx;
      p.y   += p.vy;
      p.vy  -= 0.05;           // upward drift (anti-gravity effect)
      p.vx  *= 0.98;           // air friction — horizontal damping
      p.life -= p.decay;

      if (p.life <= 0) { particles.splice(i, 1); continue; }

      /* ── Draw ─────────────────────────────────────────────── */
      /* Alpha = life² for a more natural fade-out curve */
      const alpha = p.life * p.life;

      /* Radial gradient for the glow */
      const grad = CTX.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 3);
      grad.addColorStop(0,   p.color);
      grad.addColorStop(0.3, p.color + 'bb');
      grad.addColorStop(1,   p.color + '00');

      CTX.save();
      CTX.globalAlpha  = alpha;
      CTX.shadowBlur   = 14;
      CTX.shadowColor  = p.color;
      CTX.fillStyle    = grad;

      if (p.type === 'star') {
        drawStar(CTX, p.x, p.y, p.size * 1.5);
        CTX.fill();
      } else {
        CTX.beginPath();
        CTX.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        CTX.fill();
      }
      CTX.restore();
    }

    /* ── Cursor aura ring ─────────────────────────────────── */
    /* A soft ring that appears at the cursor position */
    CTX.save();
    CTX.strokeStyle = 'rgba(255,182,166,0.35)';
    CTX.lineWidth   = 1.5;
    CTX.shadowBlur  = 10;
    CTX.shadowColor = '#FFB6A6';
    CTX.beginPath();
    CTX.arc(mx, my, 18, 0, Math.PI * 2);
    CTX.stroke();
    CTX.restore();

    requestAnimationFrame(animate);
  }

  return {
    init() {
      CTX = CANVAS.getContext('2d');
      Object.assign(CANVAS.style, {
        position: 'fixed', inset: '0',
        width: '100%', height: '100%',
        pointerEvents: 'none',
        zIndex: '99998',
      });
      resize();
      window.addEventListener('resize', resize);

      document.addEventListener('mousemove', (e) => {
        prevMx = mx; prevMy = my;
        mx = e.clientX; my = e.clientY;

        /* Normal move: 4 sparks + tail */
        spawn(mx, my, 4);
        spawnTail();
      });

      /* Click: burst of 20 particles */
      document.addEventListener('click', (e) => {
        spawn(e.clientX, e.clientY, 20, 1.6);
      });

      /* Double-click: ring burst (50 particles in a circle) */
      document.addEventListener('dblclick', (e) => {
        for (let i = 0; i < 50; i++) {
          const angle = (i / 50) * Math.PI * 2;
          const speed = 3 + Math.random() * 3;
          particles.push({
            x: e.clientX, y: e.clientY,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 1.0, decay: 0.025,
            size: 2 + Math.random() * 2,
            color: COLORS[i % COLORS.length],
            type: i % 4 === 0 ? 'star' : 'circle',
          });
        }
      });

      animate();
    }
  };
})();


/* ================================================================
   2. CONTROLLER3D — Detailed Three.js Model
   ─────────────────────────────────────────
   WHAT'S NEW vs. the original version:
   • Main body built with THREE.ExtrudeGeometry from a bezier-curved
     shape — this creates a proper controller silhouette in 3D.
   • THREE.MeshPhysicalMaterial with clearcoat: 1.0 for a glossy
     plastic / lacquer look (PBR rendering).
   • LED ring (torus) around the touchpad that animates color.
   • Six point lights in a ring for a studio-quality reflective look.
   • Model is 2× larger; camera positioned further back.
   • Mouse hover → smooth lerp rotation (same system, better angles).
   ================================================================ */
const Controller3D = (() => {

  let scene, camera, renderer, group;
  let ledRingMat;             // Material reference for LED animation
  let animFrameId;

  /* Rotation tracking */
  let targetRX = 0, targetRY = 0;
  let currentRX = 0, currentRY = 0;

  /* Time counter for LED color animation */
  let clock = 0;

  /* ── Material factories ─────────────────────────────────── */

  /**
   * Creates a MeshPhysicalMaterial — Three.js's most realistic material.
   * clearcoat adds a glossy lacquer layer on top (like car paint).
   * @param {number} color - Hex color
   * @param {object} opts  - Extra material options
   */
  function physMat(color, opts = {}) {
    return new THREE.MeshPhysicalMaterial({
      color,
      emissive:          color,
      emissiveIntensity: opts.emit || 0.15,
      metalness:         opts.metal  ?? 0.3,
      roughness:         opts.rough  ?? 0.35,
      clearcoat:         opts.coat   ?? 1.0,
      clearcoatRoughness: opts.coatRough ?? 0.2,
      ...opts.extra
    });
  }

  /**
   * Quick mesh helper: geometry + material → mesh at optional position.
   */
  function mesh(geo, mat, { x=0, y=0, z=0, rx=0, ry=0, rz=0 } = {}) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    return m;
  }

  /* ── Build the controller model ─────────────────────────── */
  function buildController() {
    group = new THREE.Group();

    /* ── COLORS ──────────────────────────────────────────── */
    const C_BODY    = 0x1A100C;  // Dark warm body
    const C_GRIP    = 0x150C08;  // Slightly darker grip
    const C_PEACH   = 0xFFB6A6; // #FFB6A6 Peach accent
    const C_CREAM   = 0xFFEBD3; // #FFEBD3 Cream
    const C_BLUE    = 0x67A2C5; // #67A2C5 Steel blue
    const C_LED     = 0x67A2C5; // Start as blue, animated

    /* ── BODY SHAPE (ExtrudeGeometry) ────────────────────── */
    /*
       We draw the 2D top-view silhouette of a game controller
       as a THREE.Shape with bezier curves, then extrude it 0.7
       units deep. This creates a proper 3D controller body.

       Coordinate notes:
       - Shape drawn in XY plane
       - Extrude = depth along Z
       - Scale: ~1 unit ≈ 100px (controller ~5 units wide)
    */
    const s = new THREE.Shape();

    // Start at bottom of left grip
    s.moveTo(-1.45, -1.85);
    // Left grip outer (rounded bottom-left)
    s.bezierCurveTo(-2.0, -1.85, -2.55, -1.4,  -2.6,  -0.8);
    // Left grip upper curve
    s.bezierCurveTo(-2.65, -0.1,  -2.5,   0.5,  -2.1,   0.95);
    // Left shoulder top
    s.bezierCurveTo(-1.7,   1.35, -1.1,   1.45, -0.5,   1.4);
    // Top center arch
    s.bezierCurveTo(-0.1,   1.4,   0.1,   1.4,   0.5,   1.4);
    // Right shoulder top
    s.bezierCurveTo( 1.1,   1.45,  1.7,   1.35,  2.1,   0.95);
    // Right grip upper
    s.bezierCurveTo( 2.5,   0.5,   2.65, -0.1,   2.6,  -0.8);
    // Right grip outer
    s.bezierCurveTo( 2.55, -1.4,   2.0,  -1.85,  1.45, -1.85);
    // Bottom right side of bridge
    s.bezierCurveTo( 1.0,  -1.75,  0.55, -1.2,   0.0,  -1.2);
    // Bottom left side of bridge
    s.bezierCurveTo(-0.55, -1.2,  -1.0,  -1.75, -1.45, -1.85);

    const extrudeSettings = {
      depth:           0.7,
      bevelEnabled:    true,
      bevelThickness:  0.1,
      bevelSize:       0.1,
      bevelSegments:   8,      // More segments = smoother bevel
    };

    const bodyGeo = new THREE.ExtrudeGeometry(s, extrudeSettings);

    // Center the geometry so it rotates around its visual center
    bodyGeo.center();

    const bodyMat = physMat(C_BODY, { emit: 0.08, rough: 0.4, coat: 1.0 });
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    // ExtrudeGeometry creates along Z by default; rotate so face points at camera
    bodyMesh.rotation.x = Math.PI;
    group.add(bodyMesh);

    /* ── GRIP TEXTURED PANELS ────────────────────────────── */
    // Slightly darker overlay panels on the grip areas to add visual depth
    const gripMat = physMat(C_GRIP, { emit: 0.05, rough: 0.6 });

    const lGripPanel = mesh(
      new THREE.CylinderGeometry(0.45, 0.65, 1.6, 20),
      gripMat, { x: -1.85, y: -0.75, rx: Math.PI * 0.05 }
    );
    group.add(lGripPanel);

    const rGripPanel = mesh(
      new THREE.CylinderGeometry(0.45, 0.65, 1.6, 20),
      gripMat, { x: 1.85, y: -0.75, rx: -Math.PI * 0.05 }
    );
    group.add(rGripPanel);

    /* ── SHOULDER BUTTONS (L1 / R1) ──────────────────────── */
    const shoulderMat = physMat(0x2A1A14, { rough: 0.5, coat: 0.8 });

    const btnGeo = new THREE.BoxGeometry(1.0, 0.18, 0.6);
    // L1 trigger
    const l1 = mesh(btnGeo, shoulderMat, { x: -1.8, y: 1.3, z: 0.1, rx: 0.35 });
    group.add(l1);
    // R1 trigger
    const r1 = mesh(btnGeo, shoulderMat, { x: 1.8, y: 1.3, z: 0.1, rx: -0.35 });
    group.add(r1);

    /* ── L2 / R2 TRIGGERS (angled wedge) ─────────────────── */
    const triggerGeo  = new THREE.BoxGeometry(0.9, 0.22, 0.55);
    const triggerMat  = physMat(0x1E1008, { rough: 0.55, coat: 0.7 });

    const l2 = mesh(triggerGeo, triggerMat, { x: -1.8, y: 1.58, z: -0.08, rx: 0.6 });
    group.add(l2);
    const r2 = mesh(triggerGeo, triggerMat, { x: 1.8, y: 1.58, z: -0.08, rx: -0.6 });
    group.add(r2);

    /* ── FACE PLATE (front surface slightly raised) ──────── */
    const faceGeo = new THREE.BoxGeometry(4.4, 2.5, 0.08);
    const faceMat = physMat(0x110B08, { emit: 0.04, rough: 0.5, coat: 1.2 });
    const face = mesh(faceGeo, faceMat, { z: 0.38 });
    group.add(face);

    /* ── D-PAD ────────────────────────────────────────────── */
    const dpadMat = physMat(C_CREAM, { emit: 0.5, rough: 0.3, coat: 0.8 });
    // Horizontal bar
    group.add(mesh(new THREE.BoxGeometry(0.75, 0.22, 0.12), dpadMat, { x:-1.2, y:0.2, z:0.5 }));
    // Vertical bar
    group.add(mesh(new THREE.BoxGeometry(0.22, 0.75, 0.12), dpadMat, { x:-1.2, y:0.2, z:0.5 }));
    // D-pad center cap
    group.add(mesh(new THREE.BoxGeometry(0.22, 0.22, 0.16), dpadMat, { x:-1.2, y:0.2, z:0.5 }));

    /* ── ABXY FACE BUTTONS ────────────────────────────────── */
    const BTN_COLORS = [
      { color: 0xFFB6A6, pos: { x:0, y:0.28 } },   // Top (Y/Triangle)   peach
      { color: 0x67A2C5, pos: { x:0.28, y:0 } },   // Right (B/Circle)   blue
      { color: 0xFFEBD3, pos: { x:0, y:-0.28 } },  // Bottom (A/Cross)   cream
      { color: 0x8BCBA8, pos: { x:-0.28, y:0 } },  // Left (X/Square)    green
    ];
    BTN_COLORS.forEach(({ color, pos }) => {
      const bMat = physMat(color, { emit: 0.7, rough: 0.2, coat: 1.0 });
      const b = mesh(
        new THREE.SphereGeometry(0.13, 20, 20),
        bMat,
        { x: 1.2 + pos.x, y: 0.2 + pos.y, z: 0.5 }
      );
      group.add(b);
    });

    /* ── TOUCHPAD / CENTER SCREEN ─────────────────────────── */
    const touchpadMat = physMat(0x222028, {
      emit: 0.1, rough: 0.15, coat: 1.5,
      extra: { transparent: true, opacity: 0.92 }
    });
    group.add(mesh(
      new THREE.BoxGeometry(0.9, 0.6, 0.06),
      touchpadMat, { z: 0.45 }
    ));

    /* ── LED RING around touchpad (animated) ─────────────── */
    ledRingMat = new THREE.MeshBasicMaterial({ color: C_LED, transparent: true, opacity: 0.9 });
    const ledRing = mesh(
      new THREE.TorusGeometry(0.55, 0.025, 12, 64),
      ledRingMat, { z: 0.46 }
    );
    group.add(ledRing);

    /* ── HOME / OPTIONS BUTTONS ───────────────────────────── */
    const miniMat = physMat(0x333040, { emit: 0.3, rough: 0.4 });
    group.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 18), miniMat, { x: -0.45, y: 0.62, z: 0.46, rx: Math.PI/2 }));
    group.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 18), miniMat, { x:  0.45, y: 0.62, z: 0.46, rx: Math.PI/2 }));

    /* ── THUMBSTICKS ──────────────────────────────────────── */
    // Stick base (flat disc)
    const stickBaseMat = physMat(0x2A2030, { emit: 0.15, rough: 0.5 });
    const stickTopMat  = physMat(0x3A3050, { emit: 0.2,  rough: 0.6 });

    function addStick(x, y) {
      group.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 24), stickBaseMat, { x, y, z: 0.44, rx: Math.PI/2 }));
      group.add(mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.04, 24), stickTopMat, { x, y, z: 0.47, rx: Math.PI/2 }));
      // Stick shaft (thin cylinder below)
      group.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.15, 12), stickBaseMat, { x, y, z: 0.36, rx: Math.PI/2 }));
    }
    addStick(-0.65, -0.22);  // Left thumbstick
    addStick( 0.62, -0.50);  // Right thumbstick

    /* ── ACCENT EDGE STRIPS (glowing lines along the rim) ── */
    const peachStripMat = new THREE.MeshBasicMaterial({
      color: C_PEACH,
      transparent: true, opacity: 0.8,
    });
    const blueStripMat = new THREE.MeshBasicMaterial({
      color: C_BLUE,
      transparent: true, opacity: 0.75,
    });
    // Top peach edge strip
    group.add(mesh(new THREE.BoxGeometry(4.2, 0.04, 0.04), peachStripMat, { y: 1.35, z: 0.0 }));
    // Bottom blue edge strip
    group.add(mesh(new THREE.BoxGeometry(2.8, 0.04, 0.04), blueStripMat, { y: -1.18, z: 0.0 }));

    /* Scale the entire controller slightly down for better proportion */
    group.scale.set(1.35, 1.35, 1.35);
    scene.add(group);
  }

  /* ── Main render loop ───────────────────────────────────── */
  function animate() {
    animFrameId = requestAnimationFrame(animate);
    clock++;

    /* Smooth lerp: 5% of remaining distance per frame */
    currentRX += (targetRX - currentRX) * 0.05;
    currentRY += (targetRY - currentRY) * 0.05;

    // 1. Continuous slow idle rotation on the Y axis
    const idleRotY = clock * 0.004;

    // 2. Gentle up-and-down floating motion using a sine wave
    group.position.y = Math.sin(clock * 0.015) * 0.22;

    // 3. Combine initial forward face tilt (PI/10) with mouse movement tilts
    group.rotation.x = (Math.PI / 10) + currentRX;
    group.rotation.y = idleRotY + currentRY;
    
    /* Gentle wobble on Z axis for floating realism */
    group.rotation.z = Math.sin(clock * 0.008) * 0.03;

    /* ── LED ring color animation ─────────────────────────── */
    if (ledRingMat) {
      const t  = clock * 0.025;
      const r  = Math.floor(128 + 100 * Math.sin(t));
      const g  = Math.floor(128 + 100 * Math.sin(t + 2.09));
      const b  = Math.floor(180 + 70  * Math.sin(t + 4.19));
      ledRingMat.color.setRGB(r/255, g/255, b/255);
      ledRingMat.opacity = 0.6 + 0.4 * Math.sin(t * 1.5);
    }

    renderer.render(scene, camera);
  }

  return {
    init() {
      const canvas = $('#controller-canvas');

      /* ── Scene ──────────────────────────────────────────── */
      scene = new THREE.Scene();
      // No background color — CSS shows through via alpha:true

      /* ── Camera ─────────────────────────────────────────── */
      camera = new THREE.PerspectiveCamera(
        42,                            // Narrower FOV = less distortion
        canvas.clientWidth / canvas.clientHeight,
        0.1, 200
      );
      camera.position.set(0, 0, 8.5); // Pulled back to show bigger model

      /* ── Renderer ───────────────────────────────────────── */
      renderer = new THREE.WebGLRenderer({
        canvas, alpha: true, antialias: true
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
      renderer.shadowMap.enabled = true;

      /* ── Lighting ───────────────────────────────────────── */
      scene.add(new THREE.AmbientLight(0x1A100C, 5));

      /* 6 point lights in a ring around the controller for
         studio-quality reflections on the clearcoat material */
      const LightData = [
        { hex: 0xFFB6A6, i: 4,  x: -5,  y: 3,  z: 6  }, // peach front-left
        { hex: 0x67A2C5, i: 3,  x:  5,  y: 2,  z: 6  }, // blue front-right
        { hex: 0xFFEBD3, i: 2,  x:  0,  y: 6,  z: 3  }, // cream top
        { hex: 0xE8906E, i: 1.5, x: -4, y: -3, z: 4  }, // deep peach bottom
        { hex: 0x3D7A9C, i: 1.5, x:  4, y: -2, z: 4  }, // deep blue bottom
        { hex: 0xFFEBD3, i: 1,   x:  0, y:  0, z: -6 }, // back rim light
      ];
      LightData.forEach(({ hex, i, x, y, z }) => {
        const pl = new THREE.PointLight(hex, i, 30);
        pl.position.set(x, y, z);
        scene.add(pl);
      });

      buildController();

      /* ── Mouse interaction ─────────────────────────────── */
      document.addEventListener('mousemove', (e) => {
        // Normalize mouse to -1…+1
        const nx = (e.clientX / window.innerWidth)  * 2 - 1;
        const ny = (e.clientY / window.innerHeight) * 2 - 1;
        targetRY =  nx * 0.55;          // max ~31° horizontal tilt
        targetRX = -ny * 0.28;          // max ~16° vertical tilt
      });

      /* ── Resize handler ────────────────────────────────── */
      window.addEventListener('resize', () => {
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      });

      animate();
    }
  };
})();


/* ================================================================
   3. GAME LAUNCHER — opens games in separate browser windows
   ─────────────────────────────────────────
   window.open(url, name, features) is a native browser API that
   creates a new browser window with specified dimensions.
   The games (tetris.html / flappy.html) are standalone pages.
   ================================================================ */
const GameLauncher = (() => {
  const WINDOWS = {};

  return {
    /**
     * Opens a game in a styled popup window.
     * If the window is already open and not closed, it brings it
     * to focus instead of opening a duplicate.
     * @param {'pacman'|'flappy'} game
     */
    open(game) {
      const existing = WINDOWS[game];
      if (existing && !existing.closed) {
        existing.focus();
        return;
      }

      const configs = {
        pacman: {
          url:    'pacman.html',
          title:  'ANTI-GRAVITY PAC-MAN — Arcade Hub',
          w: 740, h: 680,
        },
        flappy: {
          url:    'flappy.html',
          title:  'FLAPPY BIRD — Arcade Hub',
          w: 620, h: 760,
        },
      };

      const { url, w, h } = configs[game];

      // Center the popup on the screen
      const left = Math.round((screen.width  - w) / 2);
      const top  = Math.round((screen.height - h) / 2);

      const win = window.open(
        url,
        game + 'GameWindow',
        `width=${w},height=${h},left=${left},top=${top},` +
        `resizable=yes,scrollbars=no,status=no,toolbar=no,menubar=no`
      );

      if (!win) {
        alert('Popup was blocked! Please allow popups for this page to launch games.');
        return;
      }
      WINDOWS[game] = win;

      /* Consume a credit when a game is launched */
      const counter = $('#credit-counter');
      if (counter) {
        const current = parseInt(counter.textContent);
        if (current > 0) counter.textContent = current - 1;
      }
    }
  };
})();

window.GameLauncher = GameLauncher;


/* ================================================================
   4. MISC PAGE EFFECTS
   ================================================================ */

/** Animated credit counter — counts down and loops for fun */
function animateCreditCounter() {
  const el = $('#credit-counter');
  if (!el) return;
  /* Every 5 seconds, increment the credit by 1 (simulates inserting coins) */
  setInterval(() => {
    const n = parseInt(el.textContent) || 0;
    el.textContent = Math.min(n + 1, 99);
  }, 5000);
}


/* ── INITIALIZATION ─────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {

  /* 1. Custom particle cursor trail (layered over CSS cursor) */
  CursorParticleSystem.init();

  /* 2. Three.js 3D controller */
  Controller3D.init();

  /* 3. Misc effects */
  animateCreditCounter();

  /* ESC key hint shown in console for help */
  console.log('%c🎮 ARCADE HUB Ready! Click LAUNCH GAME to open games in new windows.',
    'background:#1A100C; color:#FFB6A6; font-size:13px; padding:4px 8px; border-radius:4px;');
  console.log('%c📖 Games use #FFB6A6 (Peach) | #FFEBD3 (Cream) | #67A2C5 (Steel Blue)',
    'color:#FFEBD3; font-size:11px;');
});

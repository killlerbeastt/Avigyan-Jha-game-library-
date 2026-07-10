# ⚡ Anti-Gravity Neon Arcade Hub & WebAssembly Controller

A state-of-the-art, highly interactive single-page arcade website built with modern web technologies and customized gaming experiences. Featuring a **3D Interactive WebAssembly Gaming Controller** powered by C++ and Three.js, alongside classic arcade titles with mind-bending physics twists.

---

## 🌟 Key Features

### 🎮 1. 3D WebAssembly Interactive Controller (Centerpiece)
- **C++ Physics Engine:** Controller logic and real-time state management written in C++ (`controller.cpp`), compiled to WebAssembly for zero-latency execution.
- **Dynamic Three.js Rendering:** Studio-grade volumetric lighting, neon particle halos, and smooth quaternion-based rotation/sine-wave floating.
- **Real-Time Cursor Reactivity:** The 3D controller tracks your mouse movements across the viewport, tilting with natural momentum and physics dampening.
- **Interactive Buttons:** Click directly on the 3D controller buttons to trigger neon particle bursts and haptic visual feedback.

### 🟡 2. Anti-Gravity Pac-Man
- **Classic Arcade Feel:** Authentic neon-blue maze layout, score tracking, dots (pellets), Power Pellets, and 4 distinct Ghost AIs (**Blinky, Pinky, Inky, Clyde**) with chase and scatter behaviors.
- **🚀 The Anti-Gravity Twist:** Press `Spacebar` to activate **Anti-Gravity Mode**!
  - **Wall Phasing:** Float right through solid maze walls to pull off daring escapes from cornered ghosts!
  - **Slippery Momentum Physics:** Pac-Man's movement transitions from rigid grid-based turning to force-driven acceleration with inertia (`drag = 0.94`).
  - **Energy Management:** Watch your Anti-Gravity energy meter; phase wisely before gravity reasserts itself!
- **Procedural Web Audio API Sound Synthesizer:** Zero external audio file dependencies! All classic sound effects ("Waka-waka", siren loop, power pellet pulsing, ghost devouring, and death sequence) are mathematically synthesized on-the-fly using JavaScript `AudioContext` Oscillators and GainNodes.

### 🐦 3. Flappy Bird (Neon Cyberpunk Edition)
- High-octane arcade physics with neon glow obstacles, custom score counters, and responsive space/click controls.

---

## 🛠️ Technology Stack

- **Frontend Core:** Pure Vanilla HTML5, CSS3 (Custom Properties & Animations), and ES6+ JavaScript.
- **3D Graphics & Rendering:** Three.js via CDN + GLSL Shader support.
- **High-Performance Logic:** C++ (`controller.cpp`) compiled to WebAssembly (Wasm).
- **Audio Engineering:** Web Audio API (`AudioContext`, `OscillatorNode`, `GainNode`).
- **Deployment & Hosting:** Zero-config static site architecture, ready for **GitHub** and **Vercel** instant deployment.

---

## 🕹️ Controls & Navigation

| Game / Component | Action | Control |
| :--- | :--- | :--- |
| **Arcade Hub** | Hover & Click | Mouse / Touch to interact with 3D Controller & Game Cards |
| **Pac-Man** | Move | `Arrow Keys` or `W`, `A`, `S`, `D` |
| **Pac-Man** | Toggle Anti-Gravity | `Spacebar` (Allows phasing through walls!) |
| **Flappy Bird** | Flap / Jump | `Spacebar` or Left Mouse Click |

---

## 🚀 Running Locally

Because this project uses vanilla HTML, CSS, and JS with clean CDN integrations, you can run it instantly:

1. Clone or download the repository.
2. Open `index.html` directly in any modern web browser (or serve it using a local server like Live Server or `python -m http.server 8080`).
3. Click any game card on the Arcade Hub to launch the game in a dedicated, distraction-free arcade window!

---

*Designed & Developed with precision aesthetics, high-performance WebGL/WebAssembly, and pure retro-futuristic arcade energy.*

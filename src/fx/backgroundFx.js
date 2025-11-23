
// Ultra-futuristic background FX: parallax grid + nodes + glow.
// No external libs: pure Canvas + requestAnimationFrame.

let canvas, ctx;
let particles = [];
let mouse = { x: 0, y: 0, active: false };
let running = false;

const PARTICLE_COUNT = 80;
const MAX_CONN_DIST = 200;

export function initBackgroundFx() {
  if (typeof window === "undefined") return;
  if (running) return;

  canvas = document.createElement("canvas");
  canvas.id = "bg-fx-canvas";
  canvas.setAttribute("aria-hidden", "true");

  document.body.appendChild(canvas);
  ctx = canvas.getContext("2d");

  window.addEventListener("resize", handleResize);
  window.addEventListener("pointermove", handlePointerMove);
  window.addEventListener("pointerenter", () => (mouse.active = true));
  window.addEventListener("pointerleave", () => (mouse.active = false));

  handleResize();
  createParticles();
  running = true;
  requestAnimationFrame(loop);
}

function handleResize() {
  if (!canvas) return;
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function handlePointerMove(e) {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
}

function createParticles() {
  particles = [];
  const { innerWidth: w, innerHeight: h } = window;

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    particles.push({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      radius: 1.5 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
    });
  }
}

function loop() {
  if (!ctx || !canvas) return;

  const { innerWidth: w, innerHeight: h } = window;

  ctx.clearRect(0, 0, w, h);

  // subtle vignette
  const g = ctx.createRadialGradient(
    w / 2,
    h / 2,
    0,
    w / 2,
    h / 2,
    Math.max(w, h)
  );
  g.addColorStop(0, "rgba(15,23,42,0)");
  g.addColorStop(1, "rgba(15,23,42,0.7)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // parallax grid
  drawParallaxGrid(w, h);

  // nodes
  drawParticles(w, h);

  requestAnimationFrame(loop);
}

function drawParallaxGrid(w, h) {
  const step = 48;
  const offsetX = ((mouse.x / w) - 0.5) * 16;
  const offsetY = ((mouse.y / h) - 0.5) * 16;

  ctx.save();
  ctx.strokeStyle = "rgba(148,163,184,0.12)";
  ctx.lineWidth = 1;

  for (let x = -step * 2; x < w + step * 2; x += step) {
    ctx.beginPath();
    ctx.moveTo(x + offsetX, 0);
    ctx.lineTo(x + offsetX, h);
    ctx.stroke();
  }

  for (let y = -step * 2; y < h + step * 2; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y + offsetY);
    ctx.lineTo(w, y + offsetY);
    ctx.stroke();
  }
  ctx.restore();
}

function drawParticles(w, h) {
  // update
  for (const p of particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.phase += 0.02;

    if (p.x < -50) p.x = w + 50;
    if (p.x > w + 50) p.x = -50;
    if (p.y < -50) p.y = h + 50;
    if (p.y > h + 50) p.y = -50;
  }

  // connections
  for (let i = 0; i < particles.length; i++) {
    for (let j = i + 1; j < particles.length; j++) {
      const a = particles[i];
      const b = particles[j];
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < MAX_CONN_DIST) {
        const alpha = 1 - dist / MAX_CONN_DIST;
        ctx.strokeStyle = `rgba(56,189,248,${alpha * 0.6})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
  }

  // glow around mouse
  if (mouse.active) {
    const radius = 140;
    const grad = ctx.createRadialGradient(
      mouse.x,
      mouse.y,
      0,
      mouse.x,
      mouse.y,
      radius
    );
    grad.addColorStop(0, "rgba(56,189,248,0.35)");
    grad.addColorStop(1, "rgba(56,189,248,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(mouse.x, mouse.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // draw particles
  for (const p of particles) {
    const pulse = 0.5 + Math.sin(p.phase) * 0.5;
    const r = p.radius + pulse * 0.4;

    ctx.fillStyle = "rgba(226,232,240,0.9)";
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();

    const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 4);
    glow.addColorStop(0, "rgba(56,189,248,0.4)");
    glow.addColorStop(1, "rgba(56,189,248,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

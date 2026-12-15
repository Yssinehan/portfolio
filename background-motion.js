const SETTINGS = {
  ratio: "16:9",
  bg: {
    type: "linear",
    c1: "#01070f",
    c2: "#062038",
    angle: 0,
    glow: 0,
    vignette: 0.4,
    grain: 0.04,
  },
  mode: "background",
  back: {
    style: "waves",
    c1: "#2ad1ff",
    c2: "#ffffff",
    c3: "#1b3dff",
    c4: "#ffffff",
    density: 0.75,
    size: 0.8,
    blend: "glow",
  },
  duration: 10,
};

const canvas = document.querySelector(".hero-background-motion");
if (canvas) mountBackground(canvas);

async function mountBackground(canvas) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const start = performance.now();
  let studio;
  let project;
  let units = 1;
  let frame = 0;
  let lastDraw = 0;
  let inView = true;
  let contextLost = false;

  function draw(now) {
    const time = reducedMotion.matches ? 0 : ((now - start) / 1000) % project.duration;
    studio.renderTo(canvas, units * 16, units * 9, time);
    lastDraw = now;
  }

  function resize() {
    // Keep a 16:9 frame and let CSS crop it to the hero at each viewport size.
    const coverSize = Math.max(canvas.clientWidth / 16, canvas.clientHeight / 9);
    const pixelRatio = Math.min(window.devicePixelRatio, 2);
    units = Math.max(1, Math.min(100, Math.ceil(coverSize * pixelRatio)));
    if (!contextLost) draw(performance.now());
  }

  function animate(now) {
    if (now - lastDraw >= 1000 / 30 - 1) draw(now);
    frame = requestAnimationFrame(animate);
  }

  function updatePlayback() {
    cancelAnimationFrame(frame);
    if (!inView || document.hidden || contextLost) return;
    if (reducedMotion.matches) draw(performance.now());
    else frame = requestAnimationFrame(animate);
  }

  try {
    const { createStudio, defaultProject } = await import("./studio.js");
    const defaults = defaultProject();
    project = {
      ...defaults,
      ...SETTINGS,
      bg: { ...defaults.bg, ...SETTINGS.bg },
      back: { ...defaults.back, ...SETTINGS.back },
    };
    studio = createStudio();
    studio.apply(project, []);
    resize();
    canvas.dataset.ready = "";
  } catch {
    studio?.dispose();
    return; // The hero's CSS background remains visible without WebGL.
  }

  const rendererCanvas = studio.renderer.domElement;
  rendererCanvas.addEventListener("webglcontextlost", () => {
    contextLost = true;
    delete canvas.dataset.ready;
    updatePlayback();
  });
  rendererCanvas.addEventListener("webglcontextrestored", () => {
    contextLost = false;
    resize();
    canvas.dataset.ready = "";
    updatePlayback();
  });

  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    updatePlayback();
  }).observe(canvas);
  reducedMotion.addEventListener("change", updatePlayback);
  document.addEventListener("visibilitychange", updatePlayback);
}

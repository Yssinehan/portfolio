const motionQuery = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
const halo = document.createElement("div");
halo.className = "cursor-halo";
halo.setAttribute("aria-hidden", "true");
document.body.appendChild(halo);

let currentPoint = null;
let targetPoint = null;
let reactiveElement = null;
let updateElement = false;
let frame = 0;

function clearElement() {
  if (!reactiveElement) return;
  for (const property of ["--pointer-x", "--pointer-y", "--pointer-tilt-x", "--pointer-tilt-y"]) {
    reactiveElement.style.removeProperty(property);
  }
  delete reactiveElement.dataset.pointerActive;
  reactiveElement = null;
}

function stopHalo() {
  if (frame) window.cancelAnimationFrame(frame);
  frame = 0;
  currentPoint = null;
  targetPoint = null;
  delete halo.dataset.visible;
  clearElement();
  updateElement = false;
}

function paintElement() {
  if (!reactiveElement || !updateElement) return;
  updateElement = false;

  const { left, top, width, height } = reactiveElement.getBoundingClientRect();
  if (!width || !height) return;

  const x = Math.min(1, Math.max(0, (targetPoint.x - left) / width));
  const y = Math.min(1, Math.max(0, (targetPoint.y - top) / height));

  reactiveElement.style.setProperty("--pointer-x", (x * 100).toFixed(1) + "%");
  reactiveElement.style.setProperty("--pointer-y", (y * 100).toFixed(1) + "%");
  reactiveElement.style.setProperty("--pointer-tilt-x", ((0.5 - y) * 12).toFixed(2) + "deg");
  reactiveElement.style.setProperty("--pointer-tilt-y", ((x - 0.5) * 12).toFixed(2) + "deg");
  reactiveElement.dataset.pointerActive = "";
}

function paintHalo() {
  frame = 0;
  if (!targetPoint) return;

  const dx = targetPoint.x - currentPoint.x;
  const dy = targetPoint.y - currentPoint.y;
  const moving = Math.abs(dx) > 0.3 || Math.abs(dy) > 0.3;

  // Ease toward the latest input and stop drawing when the spotlight settles.
  currentPoint.x = moving ? currentPoint.x + dx * 0.25 : targetPoint.x;
  currentPoint.y = moving ? currentPoint.y + dy * 0.25 : targetPoint.y;

  halo.style.setProperty("--cursor-x", currentPoint.x.toFixed(1) + "px");
  halo.style.setProperty("--cursor-y", currentPoint.y.toFixed(1) + "px");
  halo.dataset.visible = "";
  paintElement();

  if (moving) frame = window.requestAnimationFrame(paintHalo);
}

function followPointer(event) {
  if (!motionQuery.matches || (event.pointerType !== "mouse" && event.pointerType !== "pen")) return;

  targetPoint = { x: event.clientX, y: event.clientY };
  if (!currentPoint) currentPoint = { ...targetPoint };

  const pointerTarget = event.target instanceof Element ? event.target.closest("[data-pointer-reactive]") : null;
  if (pointerTarget !== reactiveElement) {
    clearElement();
    reactiveElement = pointerTarget;
  }

  updateElement = Boolean(reactiveElement);
  if (!frame) frame = window.requestAnimationFrame(paintHalo);
}

window.addEventListener("pointermove", followPointer, { passive: true });
window.addEventListener("pointerout", (event) => {
  if (!event.relatedTarget) {
    stopHalo();
    return;
  }
  if (reactiveElement && !reactiveElement.contains(event.relatedTarget)) clearElement();
}, { passive: true });
window.addEventListener("pointercancel", stopHalo, { passive: true });
window.addEventListener("blur", stopHalo);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopHalo();
});
motionQuery.addEventListener("change", () => {
  if (!motionQuery.matches) stopHalo();
});

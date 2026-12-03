(() => {
  const panel = document.querySelector("[data-radar]");
  const canvas = panel?.querySelector("canvas[data-radar-canvas]");
  if (!canvas) return;

  const context = canvas.getContext("2d");
  if (!context) {
    canvas.hidden = true;
    return;
  }

  const controls = panel.querySelector("[data-radar-controls]");
  const fullTurn = 2 * Math.PI;
  const restingYaw = -0.46;
  const pitch = 0.27;
  const cameraDistance = 4;
  const teal = "89, 243, 227";
  const violet = "167, 155, 255";

  const spherePoint = (latitude, longitude) => [
    Math.cos(latitude) * Math.sin(longitude),
    Math.sin(latitude),
    Math.cos(latitude) * Math.cos(longitude),
  ];

  function samplePath(segments, pointAt) {
    return Array.from({ length: segments + 1 }, (_, index) => pointAt(index / segments));
  }

  const parallels = Array.from({ length: 9 }, (_, index) => (index - 4) * Math.PI / 14);
  const meridians = Array.from({ length: 12 }, (_, index) => index * Math.PI / 12);
  const wireframe = [
    ...parallels.map((latitude) => samplePath(48, (t) => spherePoint(latitude, t * fullTurn))),
    ...meridians.map((longitude) => samplePath(40, (t) => spherePoint(t * fullTurn, longitude))),
  ];

  function orbitPath(radius, tilt, roll) {
    const cosRoll = Math.cos(roll);
    const sinRoll = Math.sin(roll);
    const cosTilt = Math.cos(tilt);
    const sinTilt = Math.sin(tilt);

    return samplePath(90, (t) => {
      const x = radius * Math.cos(t * fullTurn);
      const y = radius * Math.sin(t * fullTurn);
      return [
        x * cosRoll - y * cosTilt * sinRoll,
        x * sinRoll + y * cosTilt * cosRoll,
        y * sinTilt,
      ];
    });
  }

  const orbits = [
    orbitPath(1.23, 1.25, 0.29),
    orbitPath(1.33, 0.96, -0.48),
  ];

  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const nodes = Array.from({ length: 205 }, (_, index) => {
    const y = 1 - 2 * (index + 0.5) / 205;
    return spherePoint(Math.asin(y), index * goldenAngle);
  });

  const focuses = [
    { point: spherePoint(0.56, 1.13), color: teal, altitude: 1.17 },
    { point: spherePoint(-0.24, -0.12), color: violet, altitude: 1.14 },
    { point: spherePoint(-0.36, 1.65), color: teal, altitude: 1.11 },
  ];

  const rgba = (color, alpha) => "rgba(" + color + ", " + alpha + ")";
  let yaw = restingYaw;
  let frame = 0;
  let drag = null;

  function createProjector(centerX, centerY, radius) {
    const cosYaw = Math.cos(yaw);
    const sinYaw = Math.sin(yaw);
    const cosPitch = Math.cos(pitch);
    const sinPitch = Math.sin(pitch);

    return ([x, y, z]) => {
      const rotatedX = x * cosYaw + z * sinYaw;
      const rotatedZ = z * cosYaw - x * sinYaw;
      const projectedY = y * cosPitch - rotatedZ * sinPitch;
      const depth = rotatedZ * cosPitch + y * sinPitch;
      const scale = radius * cameraDistance / (cameraDistance - depth);
      return [centerX + rotatedX * scale, centerY - projectedY * scale, depth];
    };
  }

  function strokeGeometry(geometry, project, colors, width) {
    const bands = colors.map(() => new Path2D());
    for (const line of geometry) {
      let previous = project(line[0]);
      for (const point of line.slice(1)) {
        const current = project(point);
        const depth = (previous[2] + current[2]) * 0.5;
        const band = depth > 0.55 ? bands[2] : depth > -0.12 ? bands[1] : bands[0];
        band.moveTo(previous[0], previous[1]);
        band.lineTo(current[0], current[1]);
        previous = current;
      }
    }
    context.lineWidth = width;
    bands.forEach((band, index) => {
      context.strokeStyle = colors[index];
      context.stroke(band);
    });
  }

  function ring(x, y, radius, color) {
    context.beginPath();
    context.arc(x, y, radius, 0, fullTurn);
    context.strokeStyle = color;
    context.lineWidth = 1;
    context.stroke();
  }

  function dot(x, y, radius, color) {
    context.beginPath();
    context.arc(x, y, radius, 0, fullTurn);
    context.fillStyle = color;
    context.fill();
  }

  function drawFocus({ point, color, altitude }, project) {
    const [x, y, depth] = project(point);
    if (depth < 0.12) return;

    const [tipX, tipY] = project(point.map((axis) => axis * altitude));
    const intensity = Math.min(1, (depth - 0.12) * 2.3);
    const light = context.createRadialGradient(tipX, tipY, 0, tipX, tipY, 16);
    light.addColorStop(0, rgba(color, intensity * 0.33));
    light.addColorStop(1, rgba(color, 0));

    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(tipX, tipY);
    context.strokeStyle = rgba(color, intensity * 0.66);
    context.lineWidth = 1;
    context.stroke();
    ring(x, y, 5, rgba(color, intensity * 0.76));
    dot(tipX, tipY, 16, light);
    ring(tipX, tipY, 8, rgba(color, intensity * 0.48));
    dot(tipX, tipY, 2.15, rgba(color, intensity));
  }

  function draw() {
    frame = 0;
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;

    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(width * pixelRatio);
    const pixelHeight = Math.round(height * pixelRatio);
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;

    context.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
    context.clearRect(0, 0, width, height);

    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(width, height) * 0.324;
    const project = createProjector(centerX, centerY, radius);
    const light = context.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius * 1.35);
    light.addColorStop(0, rgba(teal, 0.09));
    light.addColorStop(0.66, rgba(violet, 0.04));
    light.addColorStop(1, rgba(violet, 0));
    dot(centerX, centerY, radius * 1.35, light);

    ring(centerX, centerY, radius * 1.42, rgba(teal, 0.15));
    context.setLineDash([2, 6]);
    ring(centerX, centerY, radius * 1.51, rgba(violet, 0.26));
    context.setLineDash([]);

    strokeGeometry(orbits, project, [rgba(violet, 0.14), rgba(violet, 0.34), rgba(teal, 0.57)], 0.9);
    strokeGeometry(wireframe, project, [rgba(violet, 0.13), rgba(teal, 0.22), rgba(teal, 0.55)], 0.72);
    for (const point of nodes) {
      const [x, y, depth] = project(point);
      const color = point[1] > -0.1 ? teal : violet;
      const intensity = Math.max(0, depth);
      dot(x, y, 0.62 + intensity * 0.82, rgba(color, 0.24 + intensity * 0.64));
    }

    focuses.forEach((focus) => drawFocus(focus, project));
  }

  function queueDraw() {
    if (!frame) frame = window.requestAnimationFrame(draw);
  }

  const rotations = { left: -Math.PI / 9, right: Math.PI / 9 };

  function endDrag(event) {
    if (drag?.id !== event.pointerId) return;
    drag = null;
    delete canvas.dataset.dragging;
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  }

  canvas.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, yaw, active: false };
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener("pointermove", (event) => {
    if (drag?.id !== event.pointerId) return;
    const horizontal = event.clientX - drag.startX;
    const vertical = event.clientY - drag.startY;

    if (!drag.active) {
      if (Math.abs(vertical) > 6 && Math.abs(vertical) > Math.abs(horizontal)) {
        endDrag(event);
        return;
      }
      if (Math.abs(horizontal) < 6) return;
      drag.active = true;
      canvas.dataset.dragging = "";
    }

    yaw = (drag.yaw + horizontal * 0.009) % fullTurn;
    queueDraw();
  });

  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    canvas.addEventListener(type, endDrag);
  }

  if (controls) {
    for (const button of controls.querySelectorAll("[data-radar-turn]")) {
      button.addEventListener("click", () => {
        const turn = button.dataset.radarTurn;
        yaw = turn === "reset" ? restingYaw : (yaw + rotations[turn]) % fullTurn;
        queueDraw();
      });
    }
    controls.hidden = false;
  }

  panel.dataset.radarReady = "";
  if (typeof ResizeObserver === "function") new ResizeObserver(queueDraw).observe(canvas);
  window.addEventListener("resize", queueDraw, { passive: true });
  queueDraw();
})();

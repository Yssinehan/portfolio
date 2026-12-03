const frameDelay = 100;
const visionDirectory = new URL("./assets/vision/", import.meta.url);

function initFaceDemo(demo) {
  const stage = demo.querySelector("[data-face-stage]");
  const photo = demo.querySelector("img[data-face-photo]");
  const video = demo.querySelector("video[data-face-video]");
  const overlay = demo.querySelector("canvas[data-face-overlay]");
  const actions = demo.querySelector("[data-face-actions]");
  const cameraButton = demo.querySelector('[data-face-action="camera"]');
  const photoButton = demo.querySelector('[data-face-action="photo"]');
  const stopButton = demo.querySelector('[data-face-action="stop"]');
  const status = demo.querySelector("[data-face-status]");
  const count = demo.querySelector("[data-face-count]");
  if (![stage, photo, video, overlay, cameraButton, photoButton, stopButton, status, count].every(Boolean)) return;

  const context = overlay.getContext("2d");
  let activeRequest = null;
  let stream = null;
  let videoTimer = null;
  let resizeTimer = null;
  let photoDetections = null;
  let detector = null;
  let detectorMode = "IMAGE";
  let detectorQueue = Promise.resolve();

  function setState(state, message) {
    demo.dataset.state = state;
    status.textContent = message;
    cameraButton.disabled = !context || activeRequest?.action === "camera";
    photoButton.disabled = !context || (activeRequest?.action === "photo" && state === "loading");
    stopButton.disabled = !activeRequest;
  }

  function setStageMode(mode) {
    stage.dataset.mode = mode;
    photo.hidden = mode === "video";
    video.hidden = mode === "photo";
    overlay.hidden = true;
    context?.resetTransform();
    context?.clearRect(0, 0, overlay.width, overlay.height);
  }

  function releaseStream(mediaStream) {
    mediaStream?.getTracks().forEach(track => track.stop());
  }

  function clearActivity() {
    activeRequest = null;
    clearTimeout(videoTimer);
    clearTimeout(resizeTimer);
    videoTimer = null;
    resizeTimer = null;
    releaseStream(stream);
    stream = null;
    if (video.srcObject) {
      video.pause();
      video.srcObject = null;
    }
    photoDetections = null;
    count.textContent = "—";
    setStageMode("photo");
  }

  function startRequest(action, message) {
    clearActivity();
    activeRequest = { action };
    setState("loading", message);
    return activeRequest;
  }

  function failRequest(request, message) {
    if (request !== activeRequest) return;
    clearActivity();
    setState("error", message);
  }

  function prepareDetector(mode, request) {
    // The SDK switches graphs asynchronously. Finish each switch before the next request can use the detector.
    const ready = detectorQueue.then(async () => {
      if (request !== activeRequest) return null;
      if (!detector) {
        const { FaceDetector, FilesetResolver } = await import(new URL("vision_bundle.mjs", visionDirectory).href);
        if (request !== activeRequest) return null;
        const fileset = await FilesetResolver.forVisionTasks(new URL("wasm", visionDirectory).href);
        detector = await FaceDetector.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath: new URL("blaze_face_short_range.tflite", visionDirectory).href,
            delegate: "CPU",
          },
          runningMode: mode,
          minDetectionConfidence: 0.5,
        });
        detectorMode = mode;
      } else if (mode !== detectorMode) {
        try {
          await detector.setOptions({ runningMode: mode });
          detectorMode = mode;
        } catch (error) {
          detector.close();
          detector = null;
          throw error;
        }
      }
      return request === activeRequest ? detector : null;
    });
    detectorQueue = ready.catch(() => {});
    return ready;
  }

  function drawDetections(detections, sourceWidth, sourceHeight) {
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (!width || !height || !sourceWidth || !sourceHeight) return;

    const density = Math.min(window.devicePixelRatio || 1, 2);
    const rasterWidth = Math.round(width * density);
    const rasterHeight = Math.round(height * density);
    if (overlay.width !== rasterWidth || overlay.height !== rasterHeight) {
      overlay.width = rasterWidth;
      overlay.height = rasterHeight;
    }

    // Match the stage's centered object-fit: contain for both portrait and video.
    const scale = Math.min(width / sourceWidth, height / sourceHeight);
    const offsetX = (width - sourceWidth * scale) / 2;
    const offsetY = (height - sourceHeight * scale) / 2;
    context.setTransform(rasterWidth / width, 0, 0, rasterHeight / height, 0, 0);
    context.clearRect(0, 0, width, height);
    context.strokeStyle = "#64f5db";
    context.lineWidth = 2;
    context.lineJoin = "round";
    context.shadowColor = "#64f5db";
    context.shadowBlur = 7;
    context.beginPath();

    for (const { boundingBox } of detections) {
      if (!boundingBox) continue;
      const left = offsetX + Math.max(0, boundingBox.originX) * scale;
      const top = offsetY + Math.max(0, boundingBox.originY) * scale;
      const right = offsetX + Math.min(sourceWidth, boundingBox.originX + boundingBox.width) * scale;
      const bottom = offsetY + Math.min(sourceHeight, boundingBox.originY + boundingBox.height) * scale;
      const corner = Math.min(22, (right - left) / 4, (bottom - top) / 4);
      if (corner <= 0) continue;

      context.moveTo(left, top + corner);
      context.lineTo(left, top);
      context.lineTo(left + corner, top);
      context.moveTo(right - corner, top);
      context.lineTo(right, top);
      context.lineTo(right, top + corner);
      context.moveTo(right, bottom - corner);
      context.lineTo(right, bottom);
      context.lineTo(right - corner, bottom);
      context.moveTo(left + corner, bottom);
      context.lineTo(left, bottom);
      context.lineTo(left, bottom - corner);
    }

    context.stroke();
    overlay.hidden = false;
  }

  function showCount(detections) {
    const value = String(detections.length);
    if (count.textContent !== value) count.textContent = value;
  }

  async function analyzePhoto() {
    const request = startRequest("photo", "Chargement de l’analyse du portrait…");
    try {
      await photo.decode();
      const photoDetector = await prepareDetector("IMAGE", request);
      if (!photoDetector || request !== activeRequest) return;
      const { detections } = photoDetector.detect(photo);
      photoDetections = detections;
      drawDetections(detections, photo.naturalWidth, photo.naturalHeight);
      showCount(detections);
      const statusText = detections.length === 1 ? "1 visage détecté sur le portrait." : `${detections.length} visages détectés sur le portrait.`;
      setState("photo", statusText);
    } catch {
      failRequest(request, "Impossible d’analyser le portrait. Réessayez dans un instant.");
    }
  }

  function scanVideo(videoDetector, request) {
    let lastVideoTime = -1;

    function scan() {
      if (request !== activeRequest) return;
      try {
        if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && video.currentTime !== lastVideoTime) {
          lastVideoTime = video.currentTime;
          const { detections } = videoDetector.detectForVideo(video, performance.now());
          drawDetections(detections, video.videoWidth, video.videoHeight);
          showCount(detections);
        }
        videoTimer = setTimeout(scan, frameDelay);
      } catch {
        failRequest(request, "L’analyse vidéo s’est interrompue. L’analyse du portrait reste disponible.");
      }
    }

    scan();
  }

  async function activateCamera() {
    const request = startRequest("camera", "En attente de l’autorisation de la caméra…");
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      failRequest(request, "Caméra indisponible dans ce navigateur. L’analyse du portrait reste disponible.");
      return;
    }

    let cameraStream;
    try {
      cameraStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "user" }, width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
    } catch (error) {
      let message = "Impossible d’ouvrir la caméra. L’analyse du portrait reste disponible.";
      if (error.name === "NotAllowedError") message = "Accès à la caméra refusé. L’analyse du portrait reste disponible.";
      if (error.name === "NotFoundError") message = "Aucune caméra disponible. Essayez l’analyse du portrait.";
      failRequest(request, message);
      return;
    }

    if (request !== activeRequest) {
      releaseStream(cameraStream);
      return;
    }

    stream = cameraStream;
    for (const track of stream.getVideoTracks()) {
      track.addEventListener("ended", () => {
        failRequest(request, "La caméra s’est arrêtée. L’analyse du portrait reste disponible.");
      }, { once: true });
    }

    try {
      setStageMode("video");
      setState("loading", "Chargement de la détection en direct…");
      video.srcObject = stream;
      const [videoDetector] = await Promise.all([prepareDetector("VIDEO", request), video.play()]);
      if (!videoDetector || request !== activeRequest) return;
      setState("video", "Caméra active. Les images sont analysées sur cet appareil.");
      scanVideo(videoDetector, request);
    } catch {
      failRequest(request, "Impossible de démarrer l’analyse vidéo. L’analyse du portrait reste disponible.");
    }
  }

  if (actions) actions.hidden = false;
  status.hidden = false;
  if (!context) {
    setState("error", "L’affichage de la détection est indisponible dans ce navigateur.");
    return;
  }

  cameraButton.addEventListener("click", activateCamera);
  photoButton.addEventListener("click", analyzePhoto);
  stopButton.addEventListener("click", () => {
    const action = activeRequest?.action;
    clearActivity();
    setState("idle", action === "camera" ? "Caméra arrêtée." : "Analyse arrêtée.");
    (action === "camera" ? cameraButton : photoButton).focus();
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden || activeRequest?.action !== "camera") return;
    clearActivity();
    setState("idle", "Caméra arrêtée.");
  });
  window.addEventListener("pagehide", () => {
    if (!activeRequest) return;
    clearActivity();
    setState("idle", "Analyse arrêtée.");
  });

  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(() => {
      if (!photoDetections || resizeTimer) return;
      resizeTimer = setTimeout(() => {
        resizeTimer = null;
        if (photoDetections) drawDetections(photoDetections, photo.naturalWidth, photo.naturalHeight);
      }, frameDelay);
    });
    observer.observe(stage);
  }

  setState("idle", "Prêt à analyser le portrait ou à activer la caméra.");
}

const faceDemo = document.querySelector("[data-face-demo]");
if (faceDemo) initFaceDemo(faceDemo);

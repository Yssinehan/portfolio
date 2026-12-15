/**
 * Monde 3D low-poly en fond de page, inspiré du modèle AETHER.
 *
 * Une seule courbe traverse le paysage : la vallée est creusée le long
 * de cette courbe, une rivière de lumière la suit, des particules y
 * coulent, et la caméra la parcourt au fil du défilement de la page,
 * du crépuscule à la nuit, jusqu'à un portail.
 */
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

/* ---------- bruit ---------- */
function hash2(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
const smooth = (t) => t * t * (3 - 2 * t);
function noise2(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = smooth(x - ix);
  const fz = smooth(z - iz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
}
function ridged(x, z) {
  let v = 0;
  let amp = 0.5;
  let f = 1;
  for (let o = 0; o < 4; o++) {
    const n = noise2(x * f, z * f);
    v += amp * Math.pow(1 - Math.abs(2 * n - 1), 1.6);
    amp *= 0.5;
    f *= 2.1;
  }
  return v;
}

/* ---------- ambiance du parcours (0 = crépuscule, 1 = nuit) ---------- */
function colorGradient(stops) {
  const cols = stops.map(([p, c]) => ({ p, c: new THREE.Color(c) }));
  const out = new THREE.Color();
  return (p) => {
    if (p <= cols[0].p) return out.copy(cols[0].c);
    for (let i = 0; i < cols.length - 1; i++) {
      if (p < cols[i + 1].p) {
        const f = (p - cols[i].p) / (cols[i + 1].p - cols[i].p);
        return out.copy(cols[i].c).lerp(cols[i + 1].c, f);
      }
    }
    return out.copy(cols[cols.length - 1].c);
  };
}
function numberGradient(stops) {
  return (p) => {
    if (p <= stops[0][0]) return stops[0][1];
    for (let i = 0; i < stops.length - 1; i++) {
      if (p < stops[i + 1][0]) {
        const f = (p - stops[i][0]) / (stops[i + 1][0] - stops[i][0]);
        return stops[i][1] + (stops[i + 1][1] - stops[i][1]) * f;
      }
    }
    return stops[stops.length - 1][1];
  };
}

const skyTopG = colorGradient([[0, "#3b2a6e"], [0.35, "#241d5c"], [0.65, "#0e1030"], [1, "#070818"]]);
const skyMidG = colorGradient([[0, "#b85f8a"], [0.35, "#7c4a96"], [0.65, "#28245e"], [1, "#141838"]]);
const skyBotG = colorGradient([[0, "#ffb37a"], [0.35, "#e2789a"], [0.65, "#3b2a6e"], [1, "#1c1a44"]]);
const fogG = colorGradient([[0, "#8f5a86"], [0.35, "#6a4489"], [0.65, "#221f4e"], [1, "#15132f"]]);
const sunColG = colorGradient([[0, "#ffc9a0"], [0.4, "#e8a0c8"], [0.7, "#8b90d8"], [1, "#7a80c8"]]);
const sunIntG = numberGradient([[0, 1.9], [0.4, 1.2], [0.7, 0.45], [1, 0.3]]);
const starG = numberGradient([[0, 0], [0.45, 0.15], [0.7, 0.8], [1, 1]]);
const auroraG = numberGradient([[0, 0], [0.5, 0], [0.7, 0.8], [0.88, 0.5], [1, 0.65]]);
const exposureG = numberGradient([[0, 0.95], [0.5, 0.85], [0.75, 0.78], [1, 0.8]]);

function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.3, "rgba(255,255,255,0.45)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Fin commune des shaders : tone mapping et espace colorimétrique quand
// on dessine directement à l'écran (sans effet de halo).
const SHADER_OUTPUT = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;

const UV_VERTEX = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const AURORA_FRAG = `
uniform float uTime;
uniform float uOpacity;
uniform vec3 cA;
uniform vec3 cB;
varying vec2 vUv;
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float n2(vec2 p){
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  float a=h21(i), b=h21(i+vec2(1.,0.)), c=h21(i+vec2(0.,1.)), d=h21(i+vec2(1.,1.));
  return mix(mix(a,b,f.x), mix(c,d,f.x), f.y);
}
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<4;i++){ v+=a*n2(p); p*=2.03; a*=.5; } return v; }
void main(){
  float curtain = fbm(vec2(vUv.x*4.5 + uTime*0.045, vUv.y*1.2 - uTime*0.02));
  float rays = fbm(vec2(vUv.x*14.0 - uTime*0.02, vUv.y*0.5));
  float band = smoothstep(0.34, 0.85, curtain) * (0.65 + 0.35*rays);
  float vert = pow(1.0 - abs(vUv.y - 0.45) * 2.0, 1.7);
  vec3 col = mix(cA, cB, clamp(vUv.x + 0.2*sin(uTime*0.08), 0.0, 1.0));
  float a = clamp(band * vert, 0.0, 1.0) * uOpacity;
  gl_FragColor = vec4(col * (0.7 + 0.9*band), a);
  ${SHADER_OUTPUT}
}
`;

const RIVER_FRAG = `
uniform float uTime;
varying vec2 vUv;
void main(){
  vec3 teal = vec3(0.37, 0.89, 0.80);
  vec3 iris = vec3(0.55, 0.49, 0.96);
  float core = pow(1.0 - abs(vUv.x - 0.5) * 2.0, 1.6);
  float pulse = 0.55 + 0.45 * sin(vUv.y * 90.0 - uTime * 2.6);
  float drift = 0.7 + 0.3 * sin(vUv.y * 22.0 - uTime * 1.1);
  vec3 col = mix(iris, teal, vUv.x) * (0.55 + 0.8 * core) * pulse * drift;
  gl_FragColor = vec4(col, core * 0.9);
  ${SHADER_OUTPUT}
}
`;

function createWorld(mount) {
  const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const lite = window.matchMedia("(max-width: 760px), (pointer: coarse)").matches;
  let reduced = reducedQuery.matches;

  const renderer = new THREE.WebGLRenderer({
    antialias: lite,
    stencil: false,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, lite ? 1.25 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  mount.appendChild(renderer.domElement);

  const size = () => ({ w: mount.clientWidth || window.innerWidth, h: mount.clientHeight || window.innerHeight });
  let { w: width, h: height } = size();
  renderer.setSize(width, height);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog("#8f5a86", 30, 240);
  const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 1200);

  /* ---------- la courbe : tout s'écoule le long d'elle ---------- */
  const path = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0, 0, 70),
      new THREE.Vector3(-24, 0, 20),
      new THREE.Vector3(14, 0, -40),
      new THREE.Vector3(-20, 0, -105),
      new THREE.Vector3(26, 0, -165),
      new THREE.Vector3(-6, 0, -225),
      new THREE.Vector3(4, 0, -290),
    ],
    false,
    "catmullrom",
    0.6
  );
  const PATH_SAMPLES = 400;
  const samples = [];
  for (let i = 0; i <= PATH_SAMPLES; i++) samples.push(path.getPointAt(i / PATH_SAMPLES));
  const distToPath = (x, z) => {
    let d2 = Infinity;
    for (let i = 0; i <= PATH_SAMPLES; i += 2) {
      const dx = x - samples[i].x;
      const dz = z - samples[i].z;
      const dd = dx * dx + dz * dz;
      if (dd < d2) d2 = dd;
    }
    return Math.sqrt(d2);
  };

  /* ---------- ciel ---------- */
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      cTop: { value: new THREE.Color("#3b2a6e") },
      cMid: { value: new THREE.Color("#b85f8a") },
      cBot: { value: new THREE.Color("#ffb37a") },
    },
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 cTop; uniform vec3 cMid; uniform vec3 cBot; varying vec3 vP;
      void main(){
        float h = clamp(vP.y / 320.0 + 0.18, 0.0, 1.0);
        vec3 col = h < 0.35 ? mix(cBot, cMid, h / 0.35) : mix(cMid, cTop, (h - 0.35) / 0.65);
        gl_FragColor = vec4(col, 1.0);
        ${SHADER_OUTPUT}
      }`,
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(700, 24, 16), skyMat));

  /* ---------- lumières ---------- */
  const sun = new THREE.DirectionalLight("#ffc9a0", 1.9);
  sun.position.set(-140, 60, 60);
  scene.add(sun);
  const hemi = new THREE.HemisphereLight("#c9b8f0", "#241b4e", 0.55);
  scene.add(hemi);

  /* ---------- relief low-poly creusé le long de la courbe ---------- */
  let terrainGeo = lite
    ? new THREE.PlaneGeometry(560, 460, 84, 68)
    : new THREE.PlaneGeometry(560, 460, 120, 96);
  terrainGeo.rotateX(-Math.PI / 2);
  {
    const pos = terrainGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i) - 110;
      const d = distToPath(x, z);
      const valley = smooth(Math.min(1, Math.max(0, (d - 9) / 42)));
      const h = ridged(x * 0.016, z * 0.016) * (7 + Math.min(1, d / 120) * 26) * valley;
      pos.setY(i, h);
    }
  }
  terrainGeo = terrainGeo.toNonIndexed();
  {
    const pos = terrainGeo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const low = new THREE.Color("#2c2258");
    const mid = new THREE.Color("#6e4b9e");
    const peak = new THREE.Color("#d98bb0");
    const snow = new THREE.Color("#ffe9d6");
    const col = new THREE.Color();
    for (let face = 0; face < pos.count / 3; face++) {
      const y = (pos.getY(face * 3) + pos.getY(face * 3 + 1) + pos.getY(face * 3 + 2)) / 3;
      const t = Math.min(1, y / 22) + (hash2(face, 3) - 0.5) * 0.07;
      if (t < 0.3) col.copy(low).lerp(mid, Math.max(0, t) / 0.3);
      else if (t < 0.72) col.copy(mid).lerp(peak, (t - 0.3) / 0.42);
      else col.copy(peak).lerp(snow, Math.min(1, (t - 0.72) / 0.28));
      for (let v = 0; v < 3; v++) colors.set([col.r, col.g, col.b], (face * 3 + v) * 3);
    }
    terrainGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    terrainGeo.computeVertexNormals();
  }
  const terrain = new THREE.Mesh(
    terrainGeo,
    new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1, metalness: 0 })
  );
  terrain.position.z = -110;
  scene.add(terrain);

  /* ---------- rivière de lumière ---------- */
  const RIB_SEG = 320;
  const ribGeo = new THREE.BufferGeometry();
  {
    const verts = new Float32Array((RIB_SEG + 1) * 2 * 3);
    const uvs = new Float32Array((RIB_SEG + 1) * 2 * 2);
    const idx = [];
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i <= RIB_SEG; i++) {
      const t = i / RIB_SEG;
      const p = path.getPointAt(t);
      const tan = path.getTangentAt(t);
      const side = new THREE.Vector3().crossVectors(tan, up).normalize().multiplyScalar(3.6);
      verts.set([p.x - side.x, 0.25, p.z - side.z], i * 6);
      verts.set([p.x + side.x, 0.25, p.z + side.z], i * 6 + 3);
      uvs.set([0, t, 1, t], i * 4);
      if (i < RIB_SEG) {
        const a = i * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    ribGeo.setAttribute("position", new THREE.BufferAttribute(verts, 3));
    ribGeo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    ribGeo.setIndex(idx);
  }
  const riverMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: UV_VERTEX,
    fragmentShader: RIVER_FRAG,
  });
  scene.add(new THREE.Mesh(ribGeo, riverMat));

  const glow = glowTexture();
  const upV = new THREE.Vector3(0, 1, 0);
  const sideV = new THREE.Vector3();

  /* ---------- particules qui descendent la rivière ---------- */
  const FLOW_N = lite ? 600 : 1400;
  const flowS = new Float32Array(FLOW_N);
  const flowOff = new Float32Array(FLOW_N * 2);
  const flowSpeed = new Float32Array(FLOW_N);
  const flowPos = new Float32Array(FLOW_N * 3);
  for (let i = 0; i < FLOW_N; i++) {
    flowS[i] = Math.random();
    flowOff[i * 2] = (Math.random() - 0.5) * 5.4;
    flowOff[i * 2 + 1] = 0.3 + Math.random() * 0.9;
    flowSpeed[i] = 0.008 + Math.random() * 0.02;
  }
  const flowGeo = new THREE.BufferGeometry();
  flowGeo.setAttribute("position", new THREE.BufferAttribute(flowPos, 3));
  scene.add(
    new THREE.Points(
      flowGeo,
      new THREE.PointsMaterial({
        map: glow,
        color: "#9ff2e4",
        size: 0.42,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      })
    )
  );
  const flowPoint = new THREE.Vector3();
  const flowTangent = new THREE.Vector3();
  const updateFlow = (dt) => {
    for (let i = 0; i < FLOW_N; i++) {
      flowS[i] += flowSpeed[i] * dt * 12;
      if (flowS[i] > 1) flowS[i] -= 1;
      path.getPointAt(flowS[i], flowPoint);
      path.getTangentAt(flowS[i], flowTangent);
      sideV.crossVectors(flowTangent, upV).normalize();
      flowPos[i * 3] = flowPoint.x + sideV.x * flowOff[i * 2];
      flowPos[i * 3 + 1] = flowOff[i * 2 + 1];
      flowPos[i * 3 + 2] = flowPoint.z + sideV.z * flowOff[i * 2];
    }
    flowGeo.attributes.position.needsUpdate = true;
  };
  updateFlow(0.016);

  /* ---------- cristaux balises ---------- */
  const crystals = [];
  const CRYSTAL_TINTS = ["#5fe3cd", "#ff8fb8", "#8b7cf6", "#5fe3cd"];
  [0.18, 0.4, 0.62, 0.84].forEach((tp, k) => {
    const p = path.getPointAt(tp);
    const tan = path.getTangentAt(tp);
    sideV.crossVectors(tan, upV).normalize().multiplyScalar(k % 2 ? -11 : 11);
    const base = new THREE.Vector3(p.x + sideV.x, 7.5, p.z + sideV.z);
    const m = new THREE.Mesh(
      new THREE.OctahedronGeometry(3.4, 0),
      new THREE.MeshStandardMaterial({
        color: "#241b4e",
        emissive: CRYSTAL_TINTS[k],
        emissiveIntensity: 1.4,
        flatShading: true,
        roughness: 0.4,
      })
    );
    m.position.copy(base);
    scene.add(m);
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glow,
        color: CRYSTAL_TINTS[k],
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.scale.setScalar(16);
    halo.position.copy(base);
    scene.add(halo);
    crystals.push({ m, halo, base, ph: k * 1.7 });
  });

  /* ---------- portail au bout du chemin ---------- */
  const endP = path.getPointAt(1);
  const portal = new THREE.Group();
  portal.position.set(endP.x, 9, endP.z - 30);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(8.5, 0.55, 12, 48),
    new THREE.MeshStandardMaterial({
      color: "#1a1638",
      emissive: "#5fe3cd",
      emissiveIntensity: 2.2,
      roughness: 0.3,
    })
  );
  portal.add(ring);
  const portalGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glow,
      color: "#7ceede",
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  portalGlow.scale.setScalar(40);
  portal.add(portalGlow);
  scene.add(portal);

  /* ---------- lucioles ---------- */
  const FLY_N = lite ? 100 : 180;
  const flyPos = new Float32Array(FLY_N * 3);
  const flyBaseY = new Float32Array(FLY_N);
  const flyPhase = new Float32Array(FLY_N);
  for (let i = 0; i < FLY_N; i++) {
    const p = path.getPointAt(Math.random());
    flyPos[i * 3] = p.x + (Math.random() - 0.5) * 60;
    flyBaseY[i] = 3 + Math.random() * 22;
    flyPos[i * 3 + 1] = flyBaseY[i];
    flyPos[i * 3 + 2] = p.z + (Math.random() - 0.5) * 30;
    flyPhase[i] = Math.random() * Math.PI * 2;
  }
  const flyGeo = new THREE.BufferGeometry();
  flyGeo.setAttribute("position", new THREE.BufferAttribute(flyPos, 3));
  scene.add(
    new THREE.Points(
      flyGeo,
      new THREE.PointsMaterial({
        map: glow,
        color: "#ffd9a8",
        size: 1.6,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      })
    )
  );

  /* ---------- soleil, étoiles, aurore ---------- */
  const sunDisc = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glow,
      color: "#ffd9b0",
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  sunDisc.scale.setScalar(120);
  sunDisc.position.set(-260, 60, -160);
  scene.add(sunDisc);

  const STAR_N = lite ? 500 : 900;
  const starPos = new Float32Array(STAR_N * 3);
  for (let i = 0; i < STAR_N; i++) {
    const a = Math.random() * Math.PI * 2;
    const el = Math.random() * Math.PI * 0.46 + 0.06;
    const r = 640;
    starPos[i * 3] = Math.cos(a) * Math.cos(el) * r;
    starPos[i * 3 + 1] = Math.sin(el) * r;
    starPos[i * 3 + 2] = Math.sin(a) * Math.cos(el) * r - 110;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    map: glow,
    color: "#cdd6ff",
    size: 2.2,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: false,
    fog: false,
  });
  scene.add(new THREE.Points(starGeo, starMat));

  const auroraMats = [];
  [
    { y: 105, z: -320, w: 520, h: 120, tint: ["#3ee6c2", "#7c6cf0"], rz: 0.05, x: -20 },
    { y: 86, z: -270, w: 400, h: 85, tint: ["#7c6cf0", "#ff8fb8"], rz: -0.07, x: 60 },
  ].forEach((cfg) => {
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      fog: false,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        cA: { value: new THREE.Color(cfg.tint[0]) },
        cB: { value: new THREE.Color(cfg.tint[1]) },
      },
      vertexShader: UV_VERTEX,
      fragmentShader: AURORA_FRAG,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(cfg.w, cfg.h), mat);
    mesh.position.set(cfg.x, cfg.y, cfg.z);
    mesh.rotation.z = cfg.rz;
    scene.add(mesh);
    auroraMats.push(mat);
  });

  /* ---------- halo lumineux (ordinateur seulement) ---------- */
  let composer = null;
  let bloom = null;
  if (!lite) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new THREE.Vector2(width, height), 0.75, 0.55, 0.72);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }

  /* ---------- défilement → position sur la courbe ---------- */
  let docMax = 1;
  const measure = () => {
    docMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  };
  measure();
  new ResizeObserver(measure).observe(document.body);

  const mouse = { x: 0, y: 0 };
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  if (finePointer) {
    window.addEventListener(
      "mousemove",
      (e) => {
        mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
        mouse.y = (e.clientY / window.innerHeight - 0.5) * 2;
      },
      { passive: true }
    );
  }

  const onResize = () => {
    const next = size();
    // Sur mobile, la barre d'adresse change la hauteur à chaque geste :
    // on ignore ces petites variations pour éviter de tout redimensionner.
    if (next.w === width && Math.abs(next.h - height) < 120) {
      measure();
      return;
    }
    width = next.w;
    height = next.h;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    composer?.setSize(width, height);
    measure();
  };
  window.addEventListener("resize", onResize);

  const camP = new THREE.Vector3();
  const lookP = new THREE.Vector3();
  const pathPoint = new THREE.Vector3();
  const aheadPoint = new THREE.Vector3();
  let prog = Math.min(1, Math.max(0, window.scrollY / docMax));
  let t = 0;
  let raf = 0;
  let running = false;
  const timer = new THREE.Timer();

  const render = (dt) => {
    const target = Math.min(1, Math.max(0, window.scrollY / docMax));
    prog += (target - prog) * (reduced ? 1 : 0.05);
    const pT = Math.min(0.985, Math.max(0, prog) * 0.985);

    path.getPointAt(pT, pathPoint);
    path.getPointAt(Math.min(1, pT + 0.045), aheadPoint);
    camP.set(
      pathPoint.x + mouse.x * 2 + Math.sin(t * 0.5) * 0.5,
      5.4 + Math.sin(t * 0.8) * 0.25 - mouse.y * 1.2 + prog * 3,
      pathPoint.z
    );
    lookP.set(aheadPoint.x, 3.4 + prog * 5, aheadPoint.z);
    camera.position.copy(camP);
    camera.lookAt(lookP);

    skyMat.uniforms.cTop.value.copy(skyTopG(prog));
    skyMat.uniforms.cMid.value.copy(skyMidG(prog));
    skyMat.uniforms.cBot.value.copy(skyBotG(prog));
    scene.fog.color.copy(fogG(prog));
    sun.color.copy(sunColG(prog));
    sun.intensity = sunIntG(prog);
    hemi.intensity = 0.55 - prog * 0.3;
    renderer.toneMappingExposure = exposureG(prog);
    starMat.opacity = starG(prog);
    sunDisc.material.opacity = 0.95 * (1 - prog * 0.85);
    const aur = auroraG(prog);
    auroraMats.forEach((m, k) => {
      m.uniforms.uOpacity.value = aur * (k === 0 ? 1 : 0.7);
      m.uniforms.uTime.value = t;
    });

    riverMat.uniforms.uTime.value = t;
    if (!reduced) updateFlow(dt);

    crystals.forEach((c) => {
      c.m.rotation.y = t * 0.4 + c.ph;
      c.m.position.y = c.base.y + Math.sin(t * 0.9 + c.ph) * 0.8;
      c.halo.position.copy(c.m.position);
      c.halo.material.opacity = 0.4 + Math.sin(t * 1.3 + c.ph) * 0.15;
    });
    ring.rotation.z = t * 0.5;
    portalGlow.material.opacity = 0.6 + Math.sin(t * 1.8) * 0.18;

    if (!reduced) {
      const fp = flyGeo.attributes.position;
      for (let k = 0; k < FLY_N; k++) fp.setY(k, flyBaseY[k] + Math.sin(t * 0.7 + flyPhase[k]) * 1.8);
      fp.needsUpdate = true;
    }

    if (composer) composer.render(dt);
    else renderer.render(scene, camera);
  };

  const tick = () => {
    raf = requestAnimationFrame(tick);
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.05);
    if (!reduced) t += dt;
    render(dt);
  };

  // Mouvement réduit : pas d'animation continue, une image par défilement.
  const onReducedScroll = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => render(0));
  };

  const start = () => {
    if (running || document.hidden) return;
    running = true;
    if (reduced) {
      window.addEventListener("scroll", onReducedScroll, { passive: true });
      render(0);
    } else {
      timer.reset();
      timer.update();
      tick();
    }
  };
  const stop = () => {
    running = false;
    cancelAnimationFrame(raf);
    window.removeEventListener("scroll", onReducedScroll);
  };

  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
  reducedQuery.addEventListener("change", () => {
    stop();
    reduced = reducedQuery.matches;
    start();
  });
  renderer.domElement.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    stop();
    delete mount.dataset.ready;
  });
  renderer.domElement.addEventListener("webglcontextrestored", () => {
    mount.dataset.ready = "";
    start();
  });

  start();
  mount.dataset.ready = "";
}

const mount = document.querySelector("[data-aether-world]");
if (mount) {
  try {
    createWorld(mount);
  } catch (error) {
    // Sans WebGL, le dégradé CSS du fond reste visible.
    mount.replaceChildren();
    console.warn("Monde 3D indisponible :", error);
  }
}

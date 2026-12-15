// src/lib/motion/studio.js
import * as THREE2 from "three";

// src/lib/motion/motions.js
var MOTIONS = [];
var MOTION = {};
var defaultsFor = () => ({});

// src/lib/motion/card.js
var makeCard = () => null;
var restyle = () => {
};
var setPicture = () => {
};

// src/lib/motion/interact.js
var INTERACT_DEFAULTS = { autoplay: true, drag: true, scroll: true, tilt: 0.5, hoverPause: false, lightbox: true, scatter: true, scrollPlay: false, scatterStyle: "scatter", scatterSize: 0.5, stir: 1, cardHover: "none" };

// src/lib/motion/particles.js
var PARTICLE_DEFAULTS = { "text": "MAKE IT\nMOVE", "font": "display", "behaviour": "nebula", "count": 11e4, "size": 1, "c1": "#5ce1ff", "c2": "#a35bff", "glow": 0.9, "shape": "dot", "dust": 0, "scale": 1, "blend": "glow" };
var createParticles = () => {
  throw new Error("Particle text is not part of this build");
};

// src/lib/motion/letters.js
var LETTER_DEFAULTS = { "motion": "float", "material": "chrome", "color": "#f4f6fa", "depth": 0.45, "bevel": 0.6, "spacing": 0.03 };
var createLetters = () => {
  throw new Error("3D letters is not part of this build");
};

// src/lib/motion/kinetic.js
var KINETIC_DEFAULTS = { "motion": "tunnel", "c1": "#ffffff", "c2": "#8fa2ff", "density": 1, "type": "flat", "material": "chrome", "depth": 0.4, "bevel": 0.5 };
var createKinetic = () => {
  throw new Error("Kinetic type is not part of this build");
};

// src/lib/motion/backgrounds.js
import * as THREE from "three";
var STYLE = { mesh: 0, aurora: 1, field: 2, lines: 3, waves: 4, blobs: 5 };
var BG_STYLE_DEFAULTS = {
  mesh: { c1: "#ff8a5b", c2: "#ff3d7f", c3: "#7b5cff", c4: "#ffd27a", speed: 1, scale: 1, intensity: 1, detail: 0.5, density: 0.5, size: 1, blend: "solid", shape: "dots" },
  aurora: { c1: "#3dffb0", c2: "#4b8bff", c3: "#b45cff", c4: "#ffffff", speed: 1, scale: 1, intensity: 1, detail: 0.55, density: 0.5, size: 1, blend: "glow", shape: "dots" },
  field: { c1: "#7cc8ff", c2: "#b58cff", c3: "#8fa2ff", c4: "#ffffff", speed: 1, scale: 1, intensity: 1, detail: 0.5, density: 0.5, size: 1, blend: "glow", shape: "dots" },
  lines: { c1: "#5ce1ff", c2: "#a35bff", c3: "#ff6bd6", c4: "#ffffff", speed: 1, scale: 1, intensity: 1, detail: 0.55, density: 0.5, size: 1, blend: "glow", shape: "dots" },
  waves: { c1: "#5ce1ff", c2: "#ff5cc8", c3: "#7b5cff", c4: "#ffffff", speed: 1, scale: 1, intensity: 1, detail: 0.5, density: 0.55, size: 1, blend: "glow", shape: "dots" },
  blobs: { c1: "#ff5c8a", c2: "#ffb36b", c3: "#7b5cff", c4: "#ffffff", speed: 1, scale: 1, intensity: 1, detail: 0.5, density: 0.5, size: 1, blend: "solid", shape: "dots" }
};
var BG_DEFAULTS = { style: "mesh", ...BG_STYLE_DEFAULTS.mesh };
var NOISE = (
  /* glsl */
  `
vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
float mod289(float x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);}
float permute(float x){return mod289(((x*34.)+1.)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-.85373472095314*r;}
float taylorInvSqrt(float r){return 1.79284291400159-.85373472095314*r;}
vec4 grad4(float j,vec4 ip){
  const vec4 ones=vec4(1.,1.,1.,-1.); vec4 p,s;
  p.xyz=floor(fract(vec3(j)*ip.xyz)*7.)*ip.z-1.;
  p.w=1.5-dot(abs(p.xyz),ones.xyz);
  s=vec4(lessThan(p,vec4(0.)));
  p.xyz=p.xyz+(s.xyz*2.-1.)*s.www;
  return p;
}
float snoise(vec4 v){
  const vec4 C=vec4(.138196601125011,.276393202250021,.414589803375032,-.447213595499958);
  vec4 i=floor(v+dot(v,vec4(.309016994374947451)));
  vec4 x0=v-i+dot(i,C.xxxx);
  vec4 i0; vec3 isX=step(x0.yzw,x0.xxx); vec3 isYZ=step(x0.zww,x0.yyz);
  i0.x=isX.x+isX.y+isX.z; i0.yzw=1.-isX;
  i0.y+=isYZ.x+isYZ.y; i0.zw+=1.-isYZ.xy;
  i0.z+=isYZ.z; i0.w+=1.-isYZ.z;
  vec4 i3=clamp(i0,0.,1.), i2=clamp(i0-1.,0.,1.), i1=clamp(i0-2.,0.,1.);
  vec4 x1=x0-i1+C.xxxx, x2=x0-i2+C.yyyy, x3=x0-i3+C.zzzz, x4=x0+C.wwww;
  i=mod289(i);
  float j0=permute(permute(permute(permute(i.w)+i.z)+i.y)+i.x);
  vec4 j1=permute(permute(permute(permute(i.w+vec4(i1.w,i2.w,i3.w,1.))+i.z+vec4(i1.z,i2.z,i3.z,1.))+i.y+vec4(i1.y,i2.y,i3.y,1.))+i.x+vec4(i1.x,i2.x,i3.x,1.));
  vec4 ip=vec4(1./294.,1./49.,1./7.,0.);
  vec4 p0=grad4(j0,ip), p1=grad4(j1.x,ip), p2=grad4(j1.y,ip), p3=grad4(j1.z,ip), p4=grad4(j1.w,ip);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w; p4*=taylorInvSqrt(dot(p4,p4));
  vec3 m0=max(.6-vec3(dot(x0,x0),dot(x1,x1),dot(x2,x2)),0.);
  vec2 m1=max(.6-vec2(dot(x3,x3),dot(x4,x4)),0.);
  m0=m0*m0; m1=m1*m1;
  return 49.*(dot(m0*m0,vec3(dot(p0,x0),dot(p1,x1),dot(p2,x2)))+dot(m1*m1,vec2(dot(p3,x3),dot(p4,x4))));
}
// noise that loops: time goes round a circle (uLoop) in the 3rd and 4th dimensions
float L(vec2 p, float z){ return snoise(vec4(p, uLoop.x + z, uLoop.y)); }
float fbm(vec2 p, float z){ return .55*L(p,z) + .3*L(p*2.03+7.1,z+3.) + .15*L(p*4.1-3.7,z+6.); }
`
);
var UNIFORMS = `
uniform vec2 uRes, uLoop, uLean, uMouse; uniform float uTheta, uSpeed, uScale, uIntensity, uDetail, uDensity, uSize, uSolid, uMouseF, uAspect;
uniform vec3 uC1, uC2, uC3, uC4;
`;
var fragment = (
  /* glsl */
  `
precision highp float;
${UNIFORMS}
uniform int uStyle; uniform vec4 uPts[6]; uniform vec3 uPtC[6]; uniform int uN;
varying vec2 vUv;
${NOISE}
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 hash2(vec2 p){ float n=hash(p); return vec2(n, hash(p+n)); }
vec3 pal(float k){ k=clamp(k,0.,1.)*3.; return k<1. ? mix(uC1,uC2,k) : k<2. ? mix(uC2,uC3,k-1.) : mix(uC3,uC4,k-2.); }

/* ---- particle field: points in a jittered grid, joined to their neighbours when close ---- */
vec2 fpt(vec2 cell, float m){
  vec2 h = hash2(cell), h2 = hash2(cell+17.3);
  float s = h2.x < .5 ? -1. : 1.;
  return .5 + .36*vec2(sin(m*uTheta*s + h.x*6.283), cos(m*uTheta + h.y*6.283)*(.6+.4*h2.y));
}
float seg(vec2 p, vec2 a, vec2 b){ vec2 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h); }
vec4 field(vec2 uv, float layer){
  float k = mix(4., 11., uDensity) * (layer > .5 ? 1.7 : 1.) / uScale;
  vec2 p = uv*k + layer*31.7 + uLean*(layer>.5 ? .5 : 1.2);
  vec2 id = floor(p), f = fract(p);
  float m = floor(uSpeed + .5) * (1. + layer);
  vec2 mo = uMouse*k + layer*31.7 + uLean*(layer>.5 ? .5 : 1.2);
  vec2 pts[9]; int n = 0;
  for (int y=-1;y<=1;y++) for (int x=-1;x<=1;x++){
    vec2 c = vec2(x,y), q = c + fpt(id+c, m);
    // the cursor pushes the points aside
    vec2 d = id + q - mo; float dl = length(d);
    q += uMouseF * normalize(d + 1e-4) * .9 * exp(-dl*dl*.9);
    pts[n++] = q;
  }
  float px = k / uRes.y; // one pixel, in grid units
  float lines = 0., dots = 0.;
  for (int i=0;i<9;i++){
    vec2 a = pts[i];
    float d = length(f - a);
    float tw = .65 + .35*sin(uTheta*floor(uSpeed+.5)*2. + hash(id+a)*20.);
    dots += tw * (smoothstep(px*(2.6*uSize+1.), px*.8*uSize, d) + .35*exp(-d*d/(px*px*60.*uSize)));
    if (i != 4) {
      float len = length(pts[4]-a);
      float l = seg(f, pts[4], a);
      lines += smoothstep(px*1.4*uSize, 0., l) * smoothstep(1.35, .7, len) * .55;
    }
  }
  // the four links between edge neighbours, so lines don't stop at cell borders
  float e1 = seg(f,pts[1],pts[3]), e2 = seg(f,pts[1],pts[5]), e3 = seg(f,pts[7],pts[3]), e4 = seg(f,pts[7],pts[5]);
  lines += .55*(smoothstep(px*1.4*uSize,0.,e1)*smoothstep(1.35,.7,length(pts[1]-pts[3])) + smoothstep(px*1.4*uSize,0.,e2)*smoothstep(1.35,.7,length(pts[1]-pts[5]))
              + smoothstep(px*1.4*uSize,0.,e3)*smoothstep(1.35,.7,length(pts[7]-pts[3])) + smoothstep(px*1.4*uSize,0.,e4)*smoothstep(1.35,.7,length(pts[7]-pts[5])));
  float tint = .5 + .5*L(uv*.8 + layer, 2.);
  vec3 dc = mix(uC1, uC2, tint), lc = uC3;
  float near = uMouseF * exp(-dot(uv-uMouse,uv-uMouse)*14.);
  float d1 = min(dots,1.6), l1 = min(lines,1.)*(.35 + .65*uDetail + near);
  return vec4((dc*d1 + lc*l1)/max(d1+l1,1e-4), d1+l1);
}

void main(){
  vec2 frag = vUv*uRes;
  vec2 uv = (frag - .5*uRes) / uRes.y;           // y from -.5 to .5, x by the frame's shape
  vec2 p = uv / uScale + uLean*.06;
  vec3 col = vec3(0.); float a = 1.;
  vec3 tint = vec3(0.); float cov = 0.; bool glowy = false; // light-like styles: a colour and how much of it
  float dither = (hash(frag + uTheta) - .5) / 255.;
  float md = length(uv - uMouse);

  if (uStyle == 0) {
    // gradient mesh: colour pools placed on the CPU, a warp from looping noise
    vec2 q = p + uDetail*.45*vec2(fbm(p*.9, 0.), fbm(p*.9+5.2, 1.7));
    vec3 acc = vec3(0.); float ws = 0.;
    for (int i=0;i<6;i++){ if (i>=uN) break;
      vec2 c = uPts[i].xy; float r = uPts[i].z;
      float d = length(q - c);
      float w = 1. / pow(d*d/(r*r) + .08, 1.6);
      acc += uPtC[i]*w; ws += w;
    }
    // the cursor draws the last colour toward it
    float wm = uMouseF * 2.5 / pow(md*md*18. + .12, 1.6);
    acc += uC4*wm; ws += wm;
    col = acc/ws;
    col *= uIntensity;
  } else if (uStyle == 1) {
    // aurora: three folded curtains, a sharp lower edge, a long soft fade upward, soft rays
    vec3 acc = vec3(0.);
    for (int k=0;k<3;k++){
      float fk = float(k);
      float x = p.x*.8 + fk*2.3;
      float fold = fbm(vec2(x*.6, fk*1.7), fk*2.)*(.6+uDetail*.9);
      float yc = -.12 + fk*.1 + .3*fold + .06*L(vec2(x*2.2, fk), fk+9.);
      float d = p.y - yc;
      float w = (.16 + .08*fk) * uSize;
      float band = d > 0. ? exp(-d/w)*(1. - smoothstep(.0, .55, d)*.4) : exp(-d*d/(.0012*uSize));
      float rays = .5 + .5*L(vec2(x*mix(5.,16.,uDensity), d*.35 + fk*.3), 4.+fk); rays = .3 + rays*rays*1.3;
      float glow = .75 + .25*L(vec2(x*1.4, fk*2.), 8.);
      float b = band*rays*glow*(1. - fk*.2)*1.7*(1. + .6*smoothstep(.12,0.,abs(d)));
      vec3 c = k==0 ? mix(uC1, uC2, clamp(d*3.5,0.,1.)) : k==1 ? mix(uC2, uC3, clamp(d*3.,0.,1.)) : mix(uC3, uC1, clamp(d*2.,0.,1.));
      acc += c*b; cov += b;
    }
    cov *= uIntensity * (1. + uMouseF*.9*exp(-md*md*9.));
    tint = acc/max(cov/uIntensity,1e-4); glowy = true;
  } else if (uStyle == 2) {
    vec4 f0 = field(uv, 0.), f1 = field(uv, 1.); f1.a *= .45;
    cov = (f0.a + f1.a) * uIntensity;
    tint = (f0.rgb*f0.a + f1.rgb*f1.a)/max(f0.a+f1.a,1e-4); glowy = true;
  } else if (uStyle == 3) {
    // flowing lines: contours of a slowly warping field
    float n = mix(10., 46., uDensity);
    float warp = fbm(vec2(p.x*.7, p.y*.9), 0.)*(.6 + 2.2*uDetail) + .35*L(p*2.2, 3.);
    float bump = uMouseF * 1.6 * exp(-md*md*20.);
    float f = (p.y + warp*.22 + bump*.12) * n;
    float g = abs(fract(f+.5)-.5);
    float wpx = fwidth(f);
    float line = 1. - smoothstep(wpx*.5*uSize, wpx*(.5*uSize+1.), g);
    float id = floor(f+.5);
    float tone = fract(id*.137 + .5 + .25*L(vec2(id*.21, 0.), 5.));
    float fade = .3 + .7*smoothstep(-.4, .55, L(p*1.3, 7.)) ;
    float edge = smoothstep(.75, .25, abs(uv.y)*1.1);
    tint = pal(tone); cov = line * fade * mix(.55, 1., edge) * uIntensity * (1. + bump*.6); glowy = true;
  } else {
    // liquid blobs: a metaball field, lit like glossy resin
    float F = 0.; vec2 G = vec2(0.); vec3 tint = vec3(0.); float tw = 0.;
    for (int i=0;i<6;i++){ if (i>=uN) break;
      vec2 d = p - uPts[i].xy; float r2 = uPts[i].z*uPts[i].z; float dd = dot(d,d) + 1e-4;
      float c = r2/dd; F += c; G += -2.*r2*d/(dd*dd); tint += uPtC[i]*c*c; tw += c*c;
    }
    { vec2 d = p - (uMouse/uScale + uLean*.06); float r2 = .012*uMouseF; float dd = dot(d,d)+1e-4; float c = r2/dd; F += c; G += -2.*r2*d/(dd*dd); tint += uC4*c*c*.5; tw += c*c*.5; }
    vec3 base = tint / max(tw, 1e-4);
    float th = mix(1.25, .7, uDetail);              // how readily the blobs join
    float edge = fwidth(F);
    float mask = smoothstep(th - edge, th + edge, F);
    // a smooth dome over the merged shape: flat-ish on top, curving away at the rim
    float hgt = sqrt(max(1. - th/max(F, 1e-4), 1e-4));
    vec2 gh = (th/(2.*hgt*F*F)) * G;
    vec3 N = normalize(vec3(-gh*.09, 1.));
    vec3 Lg = normalize(vec3(-.5, .65, .75));
    float diff = max(dot(N, Lg), 0.);
    vec3 H = normalize(Lg + vec3(0,0,1));
    float spec = pow(max(dot(N, H), 0.), 70.);
    float rim = pow(1. - N.z, 1.6);
    vec3 env = mix(base*.5, uC4, smoothstep(-.2, .9, N.y)*.35);   // a soft studio reflection
    col = base*(.28 + .72*diff) + env*rim*.9 + spec*uC4*1.1;
    col *= uIntensity;
    a = mask;
    col *= a;
  }
  if (glowy) {
    // glow adds light onto the background; solid lays the colour on like ink, so dark colours work on light pages
    if (uSolid > .5) { a = clamp(cov*1.3, 0., 1.); col = tint*a; }
    else { col = tint*cov; a = clamp(cov, 0., 1.); }
  }
  col = max(col + dither, 0.);
  gl_FragColor = vec4(col, a);
}`
);
var waveVertex = (
  /* glsl */
  `
precision highp float;
${UNIFORMS}
attribute vec2 aGrid;
varying float vH; varying float vFog; varying float vNear;
${NOISE}
void main(){
  vec2 g = aGrid;                                  // -1 \u2026 1 across, 0 \u2026 1 into the distance
  vec2 w = vec2(g.x*3.2, g.y*4.5) / uScale;
  float h = fbm(w*.55, 0.)*(.5 + uDetail) + .25*L(w*1.6, 4.);
  vec3 pos = vec3(g.x*5.5, h*.55*uSize, -g.y*9.);
  // a ripple under the cursor, measured on screen
  vec4 fl = projectionMatrix * modelViewMatrix * vec4(pos.x, 0., pos.z, 1.);
  vec2 s = fl.xy/fl.w;
  float near = uMouseF * exp(-dot(s - uMouse*vec2(2./uAspect, 2.), s - uMouse*vec2(2./uAspect, 2.)) * 6.);
  pos.y += near*.6;
  vH = h; vNear = near;
  vec4 mv = modelViewMatrix * vec4(pos, 1.);
  vFog = smoothstep(14., 3., -mv.z);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * (uRes.y/900.) * 3.4 * (6./-mv.z);
}`
);
var waveFragment = (
  /* glsl */
  `
precision highp float;
${UNIFORMS}
uniform float uPoints;
varying float vH; varying float vFog; varying float vNear;
void main(){
  float a = 1.;
  if (uPoints > .5) { vec2 c = gl_PointCoord - .5; float d = length(c); a = smoothstep(.5, .2, d); }
  vec3 col = mix(uC1, uC2, smoothstep(-.6, .6, vH));
  col = mix(col, uC3, smoothstep(.75, 0., vFog)*.6);
  col += uC4*vNear*.8;
  a *= vFog * uIntensity;
  if (uSolid > .5) gl_FragColor = vec4(col*a, a);
  else gl_FragColor = vec4(col*a, a);
}`
);
var tmp = new THREE.Color();
var srgb = (hex) => {
  const n = parseInt(String(hex).replace("#", "").padEnd(6, "0").slice(0, 6), 16) || 0;
  tmp.r = (n >> 16 & 255) / 255;
  tmp.g = (n >> 8 & 255) / 255;
  tmp.b = (n & 255) / 255;
  return tmp;
};
var hashf = (i, k) => {
  const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function createBackgrounds(renderer) {
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const shared = {
    uRes: { value: new THREE.Vector2(1, 1) },
    uLoop: { value: new THREE.Vector2() },
    uLean: { value: new THREE.Vector2() },
    uMouse: { value: new THREE.Vector2(9, 9) },
    uTheta: { value: 0 },
    uSpeed: { value: 1 },
    uScale: { value: 1 },
    uIntensity: { value: 1 },
    uDetail: { value: 0.5 },
    uDensity: { value: 0.5 },
    uSize: { value: 1 },
    uSolid: { value: 0 },
    uMouseF: { value: 0 },
    uAspect: { value: 1 },
    uC1: { value: new THREE.Color() },
    uC2: { value: new THREE.Color() },
    uC3: { value: new THREE.Color() },
    uC4: { value: new THREE.Color() }
  };
  const quadMat = new THREE.ShaderMaterial({
    uniforms: { ...shared, uStyle: { value: 0 }, uPts: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, uPtC: { value: Array.from({ length: 6 }, () => new THREE.Color()) }, uN: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: fragment,
    blending: THREE.NoBlending,
    depthTest: false,
    depthWrite: false
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), quadMat);
  quad.frustumCulled = false;
  scene.add(quad);
  const wScene = new THREE.Scene(), wCam = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
  const waveMat = new THREE.ShaderMaterial({ uniforms: { ...shared, uPoints: { value: 1 } }, vertexShader: waveVertex, fragmentShader: waveFragment, transparent: true, depthWrite: false, depthTest: false, premultipliedAlpha: true });
  let wave = null, waveKey = "";
  function buildWaves(n, shape) {
    const key = `${n}|${shape}`;
    if (key === waveKey) return;
    waveKey = key;
    if (wave) {
      wScene.remove(wave);
      wave.geometry.dispose();
    }
    const cols = Math.round(n * 1.6), rows = n, g = new Float32Array(cols * rows * 2);
    for (let r = 0, i = 0; r < rows; r++) for (let c = 0; c < cols; c++, i += 2) {
      g[i] = c / (cols - 1) * 2 - 1;
      g[i + 1] = r / (rows - 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("aGrid", new THREE.BufferAttribute(g, 2));
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(cols * rows * 3), 3));
    if (shape === "lines") {
      const idx = [];
      for (let r = 0; r < rows; r += 2) for (let c = 0; c < cols - 1; c++) idx.push(r * cols + c, r * cols + c + 1);
      geo.setIndex(idx);
      wave = new THREE.LineSegments(geo, waveMat);
    } else wave = new THREE.Points(geo, waveMat);
    wave.frustumCulled = false;
    wScene.add(wave);
  }
  let P = null, B = { ...BG_DEFAULTS };
  function apply(project, aspect) {
    P = project;
    B = { ...BG_DEFAULTS, ...project.back || {} };
    shared.uAspect.value = aspect;
    if (B.style === "waves") buildWaves(Math.round(60 + B.density * 120), B.shape === "lines" ? "lines" : "dots");
  }
  function placePoints(theta) {
    const U = quadMat.uniforms, m = Math.round(B.speed), cs = [B.c1, B.c2, B.c3, B.c4];
    if (B.style === "mesh") {
      const n = 5;
      U.uN.value = n;
      for (let i = 0; i < n; i++) {
        const a = hashf(i, 1) * 6.283, b = hashf(i, 2) * 6.283, sx = hashf(i, 3) > 0.5 ? 1 : -1;
        const base = [Math.cos(i * 2.4) * 0.42 * shared.uAspect.value, Math.sin(i * 2.4) * 0.3];
        U.uPts.value[i].set(base[0] + Math.sin(m * theta * sx + a) * 0.28, base[1] + Math.cos(m * theta + b) * 0.22, 0.34 + hashf(i, 4) * 0.18, 0);
        U.uPtC.value[i].copy(srgb(cs[i % 4]));
      }
    } else if (B.style === "blobs") {
      const n = Math.round(4 + B.density * 2);
      U.uN.value = n;
      for (let i = 0; i < n; i++) {
        const a = hashf(i, 5) * 6.283, b = hashf(i, 6) * 6.283, k = 1 + i % 2, sx = hashf(i, 7) > 0.5 ? 1 : -1;
        const ax = 0.5 * Math.min(shared.uAspect.value, 1.8), ay = 0.36;
        const home = [Math.cos(i * 2.39 + 0.6) * ax * 0.5, Math.sin(i * 2.39 + 0.6) * ay * 0.5];
        U.uPts.value[i].set(home[0] + Math.sin(m * k * theta * sx + a) * ax * 0.32, home[1] + Math.cos(m * theta + b) * ay * 0.32, (0.12 + hashf(i, 8) * 0.07) * B.size, 0);
        U.uPtC.value[i].copy(srgb(cs[i % 3]));
      }
      let cx = 0, cy = 0;
      for (let i = 0; i < n; i++) {
        cx += U.uPts.value[i].x / n;
        cy += U.uPts.value[i].y / n;
      }
      for (let i = 0; i < n; i++) {
        U.uPts.value[i].x -= cx;
        U.uPts.value[i].y -= cy;
      }
    }
  }
  function render(w, h, t, lean) {
    const D = P?.duration || 10, phase = (t % D + D) % D / D, theta = phase * Math.PI * 2;
    const R = B.speed * 0.42;
    shared.uRes.value.set(w, h);
    shared.uTheta.value = theta;
    shared.uLoop.value.set(Math.cos(theta) * R, Math.sin(theta) * R);
    shared.uSpeed.value = B.speed;
    shared.uScale.value = B.scale;
    shared.uIntensity.value = B.intensity;
    shared.uDetail.value = B.detail;
    shared.uDensity.value = B.density;
    shared.uSize.value = B.size;
    shared.uSolid.value = B.blend === "solid" ? 1 : 0;
    shared.uLean.value.set(lean?.x || 0, -(lean?.y || 0));
    if (lean?.pf > 1e-3) {
      shared.uMouse.value.set((lean.px || 0) * 0.5 * (w / h), (lean.py || 0) * 0.5);
      shared.uMouseF.value = lean.pf * (lean.stir ?? 1);
    } else {
      shared.uMouse.value.set(9, 9);
      shared.uMouseF.value = 0;
    }
    ["c1", "c2", "c3", "c4"].forEach((k, i) => shared[`uC${i + 1}`].value.copy(srgb(B[k] || "#ffffff")));
    renderer.setClearColor(0, 0);
    renderer.clear();
    if (B.style === "waves") {
      waveMat.uniforms.uPoints.value = B.shape === "lines" ? 0 : 1;
      waveMat.blending = B.blend === "solid" ? THREE.NormalBlending : THREE.AdditiveBlending;
      wCam.aspect = w / h;
      wCam.fov = w / h < 1 ? 58 : 42;
      wCam.position.set((lean?.x || 0) * 0.6, 2.1 + (lean?.y || 0) * 0.3, 2.6);
      wCam.lookAt(0, -0.2, -3.2);
      wCam.updateProjectionMatrix();
      renderer.render(wScene, wCam);
      return;
    }
    quadMat.uniforms.uStyle.value = STYLE[B.style] ?? 0;
    placePoints(theta);
    renderer.render(scene, cam);
  }
  return {
    apply,
    render,
    /** soft styles look the same at a lower resolution, and phones keep up */
    scale: () => B.style === "mesh" ? 0.5 : B.style === "aurora" ? 0.6 : B.style === "blobs" ? 0.75 : 1,
    additive: () => B.style !== "mesh" && B.style !== "blobs" && B.blend !== "solid",
    dispose: () => {
      quad.geometry.dispose();
      quadMat.dispose();
      waveMat.dispose();
      wave?.geometry.dispose();
    }
  };
}

// src/lib/motion/anim.js
var ANIM_DEFAULTS = { inLen: 0.45, outLen: 0.28, feel: "smooth", order: "left", stagger: 0.5, enter: "none", exit: "none", pexit: "auto", camera: "drift", camAmt: 0.5 };
var TAU = Math.PI * 2;
var clamp01 = (v) => Math.min(1, Math.max(0, v));
function feel(name) {
  switch (name) {
    case "snappy":
      return (t) => t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
    case "bouncy":
      return (t) => {
        const c1 = 1.70158, c3 = c1 + 1;
        return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
      };
    case "elastic":
      return (t) => t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (TAU / 3)) + 1;
    case "linear":
      return (t) => t;
    default:
      return (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
}
function orderOf(order, x, r) {
  switch (order) {
    case "right":
      return 1 - x;
    case "centre":
      return Math.abs(x - 0.5) * 2;
    case "edges":
      return 1 - Math.abs(x - 0.5) * 2;
    case "random":
      return r;
    default:
      return x;
  }
}
function inOut(p, d, A, ease = feel(A.feel)) {
  const s = clamp01(A.stagger) * 0.7, inLen = Math.max(0.05, A.inLen), outLen = Math.max(0.05, A.outLen);
  const a = ease(clamp01((p - d * s * inLen) / (inLen * (1 - s))));
  const b = ease(clamp01((p - (1 - outLen) - d * s * outLen) / (outLen * (1 - s))));
  return [a, b];
}
function effectPose(effect, u, r = 0.5, outgoing = false) {
  const v = 1 - u, dir = outgoing ? -1 : 1;
  const o = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1, a: 1 };
  switch (effect) {
    case "fade":
      o.a = u;
      o.z = -v * 0.6;
      break;
    case "rise":
      o.y = -v * 1.4 * dir;
      o.a = clamp01(u * 1.6);
      o.rx = v * 0.6 * dir;
      break;
    case "drop":
      o.y = v * 2.2 * dir;
      o.a = clamp01(u * 1.6);
      o.rx = -v * 0.9 * dir;
      break;
    case "zoom":
      o.s = 1e-4 + u;
      o.z = v * 2.5;
      o.a = clamp01(u * 2);
      break;
    case "flip":
      o.rx = v * Math.PI * dir;
      o.a = clamp01(u * 3);
      break;
    case "spin":
      o.ry = v * Math.PI * 1.5 * dir;
      o.s = 0.3 + 0.7 * u;
      o.a = clamp01(u * 2);
      break;
    case "scatter":
      o.x = (r - 0.5) * v * 6;
      o.y = Math.sin(r * 91) * 0.5 * v * 4;
      o.z = v * (2 + r * 3);
      o.rz = (r - 0.5) * v * 3;
      o.a = clamp01(u * 1.5);
      break;
    default:
      break;
  }
  return o;
}

// src/lib/motion/studio.js
var TAU2 = Math.PI * 2;
var RATIOS = { "16:9": 16 / 9, "4:3": 4 / 3, "1:1": 1, "4:5": 4 / 5, "3:4": 3 / 4, "9:16": 9 / 16 };
var CARD_SHAPES = { "16:10": 1.6, "3:2": 1.5, "4:3": 4 / 3, "1:1": 1, "4:5": 0.8, "9:16": 9 / 16 };
function defaultProject() {
  return {
    name: "Untitled showcase",
    motion: "orbit",
    params: Object.fromEntries(MOTIONS.map((m) => [m.id, defaultsFor(m)])),
    ratio: "9:16",
    duration: 10,
    bg: { type: "radial", c1: "#17181d", c2: "#050506", angle: 160, glow: 0.22, glowColor: "#8fa2ff", vignette: 0.5, grain: 0.05 },
    card: { shape: "16:10", size: 1, radius: 0.05, border: 6e-3, borderColor: "#ffffff", borderOpacity: 0.18, brightness: 1, backShade: 0.45, light: 0.6, sheen: 0.4 },
    camera: { zoom: 1, drift: 0.4, fade: 0.45, focus: 0.35, rhythm: 0, autoFrame: true, offset: 0 },
    text: { title: "", subtitle: "", font: "sans", color: "#ffffff", size: 1, position: "top", align: "center" },
    interact: { ...INTERACT_DEFAULTS },
    // what viewers of an HTML export can do (and what the preview does)
    mode: "cards",
    // "cards": your pictures on moving cards · "text": your words, in one of TEXT_STYLES · "background": a moving backdrop
    textStyle: "particles",
    particles: { ...PARTICLE_DEFAULTS },
    // also holds the words and font every text style uses
    letters: { ...LETTER_DEFAULTS },
    kinetic: { ...KINETIC_DEFAULTS },
    back: { ...BG_DEFAULTS },
    // background mode: style, colours, speed and the rest (backgrounds.js)
    anim: { ...ANIM_DEFAULTS }
    // timing, feel, stagger, entrance/exit and camera move for text styles
  };
}
var fetchFont = (key) => fetch(`fonts/${key}.json`).then((r) => r.json());
function createStudio({ fonts = {}, loadFont3d = fetchFont } = {}) {
  const gl = document.createElement("canvas");
  const renderer = new THREE2.WebGLRenderer({ canvas: gl, antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = THREE2.SRGBColorSpace;
  const scene = new THREE2.Scene();
  const camera = new THREE2.PerspectiveCamera(32, 1, 0.1, 600);
  let root = null, motion = null, built = "", P = defaultProject(), media = [], cards = [];
  let tilt = { x: 0, y: 0 };
  const grain = document.createElement("canvas");
  grain.width = grain.height = 256;
  {
    const x = grain.getContext("2d"), d = x.createImageData(256, 256);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = Math.random() * 255;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
      d.data[i + 3] = 255;
    }
    x.putImageData(d, 0, 0);
  }
  const patterns = /* @__PURE__ */ new WeakMap();
  function style() {
    const shape = P.card.shape === "auto" && media[0] ? media[0].aspect : CARD_SHAPES[P.card.shape] || 1.6;
    return { ...P.card, aspect: shape };
  }
  function rebuild() {
    if (root) {
      scene.remove(root);
      root.traverse((o) => o.isMesh && o.material.dispose());
    }
    root = new THREE2.Group();
    scene.add(root);
    cards = [];
    const def = MOTION[P.motion], M = P.params[P.motion], st = style();
    if (!media.length) return motion = null;
    const card = (i) => {
      const c = makeCard(media[i % media.length], st);
      cards.push(c);
      return c;
    };
    card.aspect = st.aspect;
    const pictures = { count: media.length, set: (mesh, k) => setPicture(mesh, media[(k % media.length + media.length) % media.length]) };
    motion = def.build({ group: root, card, M, n: media.length, pictures });
  }
  const engines = {}, backdrop = document.createElement("canvas");
  const MAKE = { particles: () => createParticles(renderer, fonts), letters: () => createLetters(renderer, { loadFont: loadFont3d }), kinetic: () => createKinetic(renderer, fonts, { loadFont: loadFont3d }) };
  const textEngine = () => {
    const id = MAKE[P.textStyle] ? P.textStyle : "particles";
    return engines[id] ||= MAKE[id]();
  };
  const backEngine = () => engines.back ||= createBackgrounds(renderer);
  let layerGL = null, layerRenderer = null, layerEngine = null, nowT = 0;
  function animatedLayer() {
    if (!layerEngine) {
      layerGL = document.createElement("canvas");
      layerRenderer = new THREE2.WebGLRenderer({ canvas: layerGL, antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
      layerRenderer.setClearColor(0, 0);
      layerRenderer.outputColorSpace = THREE2.SRGBColorSpace;
      layerEngine = createBackgrounds(layerRenderer);
    }
    return layerEngine;
  }
  function apply(project, list = media) {
    P = project;
    media = list;
    if (P.mode === "background") {
      backEngine().apply(P, RATIOS[P.ratio] || 1);
      return;
    }
    if (P.mode === "text") {
      textEngine().apply(P, RATIOS[P.ratio] || 1);
      return;
    }
    const def = MOTION[P.motion];
    const key = JSON.stringify([P.motion, def.params.filter((p) => p.rebuild).map((p) => P.params[P.motion][p.key]), P.card.shape, media.map((m) => m.id)]);
    if (key !== built) {
      built = key;
      rebuild();
    }
  }
  let fitKey = "", fitZ = 1;
  const corner = new THREE2.Vector3(), view = new THREE2.Vector3();
  function frameFactor(aspect, M) {
    if (P.camera.autoFrame === false) return 1;
    const key = JSON.stringify([built, M, P.card.size, P.camera.rhythm, aspect.toFixed(3)]);
    if (key === fitKey) return fitZ;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < 8; i++) {
      motion.update(i / 8, M);
      const cam = motion.camera(aspect, M);
      camera.position.set(...cam.pos);
      camera.lookAt(...cam.at);
      camera.fov = cam.fov;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      root.updateMatrixWorld(true);
      for (const c of cards) {
        let shown = c.visible;
        for (let o = c.parent; shown && o; o = o.parent) shown = o.visible;
        if (!shown || c.material.uniforms.opacity.value < 0.2) continue;
        if (!c.geometry.boundingBox) c.geometry.computeBoundingBox();
        const b = c.geometry.boundingBox;
        for (const [cx, cy] of [[b.min.x, b.min.y], [b.max.x, b.min.y], [b.min.x, b.max.y], [b.max.x, b.max.y]]) {
          corner.set(cx, cy, 0).applyMatrix4(c.matrixWorld);
          view.copy(corner).applyMatrix4(camera.matrixWorldInverse);
          if (view.z > -camera.near * 4) continue;
          corner.project(camera);
          x0 = Math.min(x0, corner.x);
          x1 = Math.max(x1, corner.x);
          y0 = Math.min(y0, corner.y);
          y1 = Math.max(y1, corner.y);
        }
      }
    }
    let z = 1;
    if (x1 > x0 && y1 > y0) {
      const fw = Math.min(1, Math.max(Math.abs(x0), Math.abs(x1))), fh = Math.min(1, Math.max(Math.abs(y0), Math.abs(y1)));
      const long = Math.max(fw, fh), short = Math.min(fw, fh);
      const wideInTall = aspect < 0.95 && fw > fh;
      const spill = wideInTall ? 1 + 1.3 * Math.min(1, Math.log(fw / fh) / Math.log(4)) : 0.96;
      z = Math.max(1, Math.min(MOTION[P.motion].maxFrame ?? 2.6, spill / long, 0.94 / short));
    }
    fitKey = key;
    fitZ = z;
    return z;
  }
  function place(t, aspect) {
    if (!motion) return;
    const M = P.params[P.motion];
    let p = (t % P.duration + P.duration) % P.duration / P.duration;
    const steps = P.camera.rhythm | 0;
    if (steps > 0) {
      const f = p * steps, k2 = Math.floor(f), u = Math.min(1, (f - k2) / 0.62);
      p = (k2 + (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2)) / steps;
    }
    const fit = frameFactor(aspect, M);
    motion.update(p, M);
    const cam = motion.camera(aspect, M);
    const at = new THREE2.Vector3(...cam.at), pos = new THREE2.Vector3(...cam.pos).sub(at).multiplyScalar(1 / (P.camera.zoom * fit));
    const yaw = Math.sin(p * TAU2) * P.camera.drift * 0.22 - tilt.x * 0.16, pitch = Math.cos(p * TAU2) * P.camera.drift * 0.07 + tilt.y * 0.09;
    pos.applyAxisAngle(new THREE2.Vector3(0, 1, 0), yaw);
    pos.applyAxisAngle(new THREE2.Vector3(1, 0, 0), pitch);
    camera.position.copy(at).add(pos);
    camera.lookAt(at);
    camera.fov = cam.fov;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    const shift = P.camera.offset || 0;
    if (shift) {
      camera.projectionMatrix.elements[9] += shift * 2;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
    const k = P.camera.fade, far = cam.fade[1] / fit, fade = [THREE2.MathUtils.lerp(far * 1.25, cam.fade[0] / fit, k), THREE2.MathUtils.lerp(far * 1.6, far, k)];
    const focus = camera.position.distanceTo(at);
    const look = { fade, focus, focusRange: focus * 0.55, blur: P.camera.focus };
    const st = style();
    for (const c of cards) restyle(c, st, look);
    cardEffects(p);
    cardHover();
  }
  const hoverW = /* @__PURE__ */ new WeakMap(), hoverRay = new THREE2.Raycaster(), hoverAt = new THREE2.Vector2();
  function cardHover() {
    const mode = tilt.cardHover || "none", live = tilt.hov !== void 0;
    let hot = null;
    if (live && tilt.hov && mode !== "none") {
      root.updateMatrixWorld(true);
      camera.updateMatrixWorld();
      hoverAt.set(tilt.px || 0, tilt.py || 0);
      hoverRay.setFromCamera(hoverAt, camera);
      for (const hit of hoverRay.intersectObjects(root.children, true)) {
        const o = hit.object;
        if (o.visible && cards.includes(o) && !(o.material.uniforms.opacity?.value < 0.2)) {
          hot = o;
          break;
        }
      }
    }
    let any = 0;
    for (const c of cards) {
      const w = live ? (hoverW.get(c) || 0) + ((c === hot ? 1 : 0) - (hoverW.get(c) || 0)) * 0.18 : 0;
      hoverW.set(c, w < 2e-3 ? 0 : w);
      any = Math.max(any, w);
    }
    if (any < 2e-3) return;
    for (const c of cards) {
      const w = hoverW.get(c) || 0, u = c.material.uniforms;
      if (mode !== "spotlight") u.fxScale.value *= 1 + 0.16 * w;
      if (mode !== "grow") u.fxAlpha.value *= 1 - 0.6 * any * (1 - w);
    }
  }
  const spot = new THREE2.Vector3();
  function cardEffects(p) {
    const A = { ...ANIM_DEFAULTS, ...P.anim || {} }, on = A.enter !== "none" || A.exit !== "none";
    if (!on) {
      for (const c of cards) {
        const u = c.material.uniforms;
        if (u.fxAlpha.value !== 1 || u.fxScale.value !== 1) {
          u.fxMove.value.set(0, 0, 0);
          u.fxTurn.value.set(0, 0, 0);
          u.fxScale.value = 1;
          u.fxAlpha.value = 1;
        }
      }
      return;
    }
    const E = feel(A.feel);
    root.updateMatrixWorld(true);
    camera.updateMatrixWorld();
    const xs = cards.map((c) => c.getWorldPosition(spot).project(camera).x), spread = Math.max(...xs) - Math.min(...xs);
    cards.forEach((c, i) => {
      const r = Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1);
      const across = spread < 0.25 ? cards.length > 1 ? i / (cards.length - 1) : 0 : Math.min(1, Math.max(0, xs[i] * 0.5 + 0.5));
      const [a, b] = inOut(p, orderOf(A.order, across, r), A, E);
      const u = c.material.uniforms;
      u.fxMove.value.set(0, 0, 0);
      u.fxTurn.value.set(0, 0, 0);
      u.fxScale.value = 1;
      u.fxAlpha.value = 1;
      for (const [eff, k, out] of [[A.enter, a, false], [A.exit, 1 - b, true]]) {
        if (eff === "none") continue;
        const o = effectPose(eff, k, r, out);
        u.fxMove.value.x += o.x;
        u.fxMove.value.y += o.y;
        u.fxMove.value.z += o.z;
        u.fxTurn.value.x += o.rx;
        u.fxTurn.value.y += o.ry;
        u.fxTurn.value.z += o.rz;
        u.fxScale.value *= o.s;
        u.fxAlpha.value *= o.a;
      }
    });
  }
  function background(x, w, h) {
    const b = P.bg;
    if (b.type === "none") {
      x.clearRect(0, 0, w, h);
      return;
    }
    if (b.type === "solid" || b.type === "animated") x.fillStyle = b.c1;
    else if (b.type === "linear") {
      const a = b.angle * Math.PI / 180, r = Math.hypot(w, h) / 2;
      const g = x.createLinearGradient(w / 2 - Math.sin(a) * r, h / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r, h / 2 - Math.cos(a) * r);
      g.addColorStop(0, b.c1);
      g.addColorStop(1, b.c2);
      x.fillStyle = g;
    } else {
      const g = x.createRadialGradient(w / 2, h * 0.45, 0, w / 2, h * 0.45, Math.hypot(w, h) * 0.6);
      g.addColorStop(0, b.c1);
      g.addColorStop(1, b.c2);
      x.fillStyle = g;
    }
    x.fillRect(0, 0, w, h);
    if (b.type === "animated") {
      const eng = animatedLayer();
      eng.apply(P, w / h);
      const k = eng.scale(), gw = Math.max(2, Math.round(w * k)), gh = Math.max(2, Math.round(h * k));
      if (layerGL.width !== gw || layerGL.height !== gh) layerRenderer.setSize(gw, gh, false);
      eng.render(gw, gh, nowT, tilt);
      if (eng.additive()) x.globalCompositeOperation = "lighter";
      x.imageSmoothingQuality = "high";
      x.drawImage(layerGL, 0, 0, gw, gh, 0, 0, w, h);
      x.globalCompositeOperation = "source-over";
    }
    if (b.glow > 0) {
      const g = x.createRadialGradient(w / 2, h * 0.48, 0, w / 2, h * 0.48, Math.max(w, h) * 0.55);
      const c = new THREE2.Color(b.glowColor);
      g.addColorStop(0, `rgba(${c.r * 255 | 0},${c.g * 255 | 0},${c.b * 255 | 0},${b.glow})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
    }
  }
  function overlay(x, w, h) {
    const b = P.bg;
    if (b.vignette > 0 && b.type !== "none") {
      const g = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.62);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(1, `rgba(0,0,0,${b.vignette})`);
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
    }
    const T = P.text;
    if (T.title || T.subtitle) {
      const unit = Math.min(w, h) / 100, fam = fonts[T.font] || "system-ui, sans-serif";
      const ts = 7.2 * unit * T.size, ss = 3.2 * unit * T.size;
      const pad = 9 * unit, lines = [];
      if (T.title) lines.push({ text: T.title, font: `700 ${ts}px ${fam}`, size: ts });
      if (T.subtitle) lines.push({ text: T.subtitle, font: `400 ${ss}px ${fam}`, size: ss, dim: true });
      const total = lines.reduce((s, l) => s + l.size * 1.18, 0);
      let y = T.position === "top" ? h * 0.12 + pad * 0.4 : T.position === "bottom" ? h - h * 0.1 - total : (h - total) / 2;
      x.textBaseline = "top";
      x.textAlign = T.align;
      const ax = T.align === "left" ? pad : T.align === "right" ? w - pad : w / 2;
      const tc = new THREE2.Color(T.color), lightText = 0.2126 * tc.r + 0.7152 * tc.g + 0.0722 * tc.b > 0.35;
      x.shadowColor = "rgba(0,0,0,.35)";
      x.shadowBlur = lightText ? unit * 3 : 0;
      for (const l of lines) {
        x.font = l.font;
        x.fillStyle = T.color;
        x.globalAlpha = l.dim ? 0.78 : 1;
        x.fillText(l.text, ax, y, w - pad * 2);
        y += l.size * 1.18;
      }
      x.globalAlpha = 1;
      x.shadowBlur = 0;
    }
    if (b.grain > 0 && b.type !== "none") {
      if (!patterns.has(x.canvas)) patterns.set(x.canvas, x.createPattern(grain, "repeat"));
      x.globalAlpha = b.grain;
      x.globalCompositeOperation = "overlay";
      x.fillStyle = patterns.get(x.canvas);
      x.fillRect(0, 0, w, h);
      x.globalAlpha = 1;
      x.globalCompositeOperation = "source-over";
    }
  }
  function renderTo(canvas, w, h, t, lean) {
    tilt = lean || { x: 0, y: 0 };
    nowT = t;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    if (P.mode === "background") {
      const eng = backEngine(), k = eng.scale(), gw = Math.max(2, Math.round(w * k)), gh = Math.max(2, Math.round(h * k));
      if (gl.width !== gw || gl.height !== gh) renderer.setSize(gw, gh, false);
      eng.render(gw, gh, t, lean);
      const x2 = canvas.getContext("2d");
      background(x2, w, h);
      if (eng.additive()) x2.globalCompositeOperation = "lighter";
      x2.imageSmoothingQuality = "high";
      x2.drawImage(gl, 0, 0, gw, gh, 0, 0, w, h);
      x2.globalCompositeOperation = "source-over";
      overlay(x2, w, h);
      return;
    }
    if (gl.width !== w || gl.height !== h) renderer.setSize(w, h, false);
    if (P.mode !== "text" && P.mode !== "background") {
      const ph = (t % P.duration + P.duration) % P.duration / P.duration;
      for (const m of media) m.draw?.(ph);
    }
    if (P.mode === "text") {
      const eng = textEngine();
      if (eng.wantsBackdrop?.()) {
        backdrop.width = w;
        backdrop.height = h;
        background(backdrop.getContext("2d"), w, h);
        eng.render(w, h, t, lean, backdrop);
        const x3 = canvas.getContext("2d");
        x3.drawImage(gl, 0, 0, w, h);
        overlay(x3, w, h);
        return;
      }
      eng.render(w, h, t, lean);
      const x2 = canvas.getContext("2d");
      background(x2, w, h);
      if ((P.textStyle === "particles" || !P.textStyle) && P.particles?.blend !== "solid") x2.globalCompositeOperation = "lighter";
      x2.drawImage(gl, 0, 0, w, h);
      x2.globalCompositeOperation = "source-over";
      overlay(x2, w, h);
      return;
    }
    place(t, w / h);
    renderer.render(scene, camera);
    const x = canvas.getContext("2d");
    background(x, w, h);
    x.drawImage(gl, 0, 0, w, h);
    overlay(x, w, h);
  }
  const ray = new THREE2.Raycaster(), ndc = new THREE2.Vector2();
  function pick(x, y) {
    if (!root || P.mode === "text" || P.mode === "background") return null;
    ndc.set(x, y);
    ray.setFromCamera(ndc, camera);
    for (const hit of ray.intersectObjects(root.children, true)) {
      const o = hit.object;
      if (!o.visible || !cards.includes(o)) continue;
      const u = o.material.uniforms;
      if (u.opacity && u.opacity.value < 0.2) continue;
      const m = media.find((m2) => m2.tex === u.map.value);
      if (m) return m;
    }
    return null;
  }
  function probe(aspect = 16 / 9) {
    if (!root || !cards.length) return null;
    const drift = P.camera.drift;
    P.camera.drift = 0;
    const at = (p) => {
      place(p * P.duration, aspect);
      camera.updateMatrixWorld();
      root.updateMatrixWorld(true);
      return cards.map((c) => c.getWorldPosition(new THREE2.Vector3()).project(camera));
    };
    const a = at(0.31), b = at(0.312);
    P.camera.drift = drift;
    const cx = a.reduce((s, v) => s + v.x, 0) / a.length, cy = a.reduce((s, v) => s + v.y, 0) / a.length;
    let spin = 0, rise = 0;
    a.forEach((v, i) => {
      const ux = b[i].x - v.x, uy = b[i].y - v.y;
      if (Math.abs(v.z) > 1) return;
      spin += (v.x - cx) * uy - (v.y - cy) * ux;
      rise += uy;
    });
    return { spin, rise };
  }
  return { apply, renderTo, pick, probe, get media() {
    return media;
  }, get project() {
    return P;
  }, renderer, dispose: () => {
    Object.values(engines).forEach((e) => e.dispose());
    layerEngine?.dispose();
    layerRenderer?.dispose();
    layerRenderer?.forceContextLoss();
    renderer.dispose();
    renderer.forceContextLoss();
  } };
}
export {
  createStudio,
  defaultProject
};
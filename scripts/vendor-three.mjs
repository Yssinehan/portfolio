import { copyFileSync, mkdirSync } from "node:fs";

const source = new URL("../node_modules/three/", import.meta.url);
const destination = new URL("../assets/three/", import.meta.url);

mkdirSync(destination, { recursive: true });
for (const file of ["three.module.js", "three.core.js"]) {
  copyFileSync(new URL(`build/${file}`, source), new URL(file, destination));
}
copyFileSync(new URL("LICENSE", source), new URL("LICENSE.txt", destination));

// Post-processing modules used by aether-world.js (bloom), served under "three/addons/".
const addons = [
  "postprocessing/EffectComposer.js",
  "postprocessing/RenderPass.js",
  "postprocessing/UnrealBloomPass.js",
  "postprocessing/OutputPass.js",
  "postprocessing/ShaderPass.js",
  "postprocessing/MaskPass.js",
  "postprocessing/Pass.js",
  "shaders/CopyShader.js",
  "shaders/LuminosityHighPassShader.js",
  "shaders/OutputShader.js",
];
for (const file of addons) {
  const target = new URL(`addons/${file}`, destination);
  mkdirSync(new URL(".", target), { recursive: true });
  copyFileSync(new URL(`examples/jsm/${file}`, source), target);
}

// Real-time viewer for the "Ciclo completo" world (assets/gr/cycle3d, built by tools/build_cycle3d.py).
// The camera path is the same one the Blender renders used (tools/blender/cycle_world.py › pose/apply),
// so the page and the old stills frame each station alike. Loaded on demand by cycle.js.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const B = (x, y, z) => new THREE.Vector3(x, z, -y); // Blender (Z up) → three (Y up)
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (6 * x - 15) + 10); };

// photographic detail per material family: [maps, repeat (tiles per metre), normal strength]
const FAMILY = {
  paint: [["paint-detail", "paint-nor", "paint-rough"], 0.8, 0.5],
  plate: [["plate-detail", "plate-nor", "plate-rough"], 1.4, 0.6],
  wall: [["wall-detail", "wall-nor", "wall-rough"], 0.9, 0.8],
  metal: [[null, "paint-nor", "plate-rough"], 1.2, 0.25],
  floor: [["floor-col", "floor-nor", "floor-rough"], 0.33, 0.7],
  wood: [["paint-detail", "floor-nor", null], 2.5, 0.4],
};
const MATS = {
  CycFloor: "floor", CycPlat: "plate", CycWall: "wall", PalletWood: "wood",
  CycSteel: "metal", CycAlu: "metal", Steel: "metal", Silver: "metal", HddAlu: "metal", LaptopSilver: "metal", DriveBay: "metal", Brass: "metal", CopperPipe: "metal", CycCopper: "metal",
};
for (const n of ["CycGreen", "CycBlue", "CycWhite", "CycGrey", "CycDark", "CycOrange", "CycYellow", "GuardPaint", "MotorPaint", "TankPaint", "PumpCast",
  "RackPowderCoat", "ServerChassis", "CratePlastic", "Faceplate", "LaptopDark", "MonitorPlastic", "Cardboard", "CycRubber"]) MATS[n] = "paint";
const GLOW = { CycLed: 1.8, CycLamp: 1, CycRed: 1.2, CycScreen: 1.6, CycScreenDim: 1.2, CycMolten: 1.1, CycHot: 1.0, LedGreen: 1, LedBlue: 1, LedAmber: 1 };

export async function createCycleViewer(canvas, base, { mobile }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050505);
  scene.fog = new THREE.FogExp2(0x050505, 0.04);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 140);

  // ── assets
  const tex = new THREE.TextureLoader();
  const maps = {};
  const getMap = (name, srgb) => (maps[name] ??= tex.loadAsync(`${base}/${name}.webp`).then((t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
  }));
  const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [world, timeline, env] = await Promise.all([
    gltf.loadAsync(`${base}/cycle.glb`),
    fetch(`${base}/cycle.json`).then((r) => r.json()),
    new HDRLoader().loadAsync(`${base}/env.hdr`),
  ]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(env).texture;
  scene.environmentIntensity = 0.28;
  env.dispose(); pmrem.dispose();
  scene.add(world.scene);

  // materials: shadows everywhere, detail maps by family, brighter glow for emissive parts
  const families = {};
  const familyMaps = async (fam) => (families[fam] ??= (async () => {
    const [[col, nor, rough], rep, ns] = FAMILY[fam];
    const [c, n, r] = await Promise.all([col && getMap(col, true), nor && getMap(nor), rough && getMap(rough)]);
    const clone = (t) => { if (!t) return null; const k = t.clone(); k.repeat.set(rep, rep); k.needsUpdate = true; return k; };
    return { map: clone(c), normalMap: clone(n), roughnessMap: clone(r), ns };
  })());
  const jobs = [];
  world.scene.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    const m = o.material, name = m.name;
    if (GLOW[name] && !m.userData.glow) { m.userData.glow = true; m.emissiveIntensity = (m.emissiveIntensity || 1) * GLOW[name]; } // materials are shared: once
    if (name === "CycFloor") { o.castShadow = false; m.color.setRGB(0.075, 0.078, 0.08); m.roughness = 0.62; }
    const fam = MATS[name];
    if (fam && !m.userData.detail) {
      m.userData.detail = true;
      jobs.push(familyMaps(fam).then((f) => {
        if (f.map) m.map = f.map;
        if (f.normalMap && !/nonormal/.test(location.search)) { m.normalMap = f.normalMap; m.normalScale.set(f.ns, f.ns); }
        if (f.roughnessMap) m.roughnessMap = f.roughnessMap;
        m.needsUpdate = true;
      }));
    }
  });
  await Promise.all(jobs);

  const node = (n) => world.scene.getObjectByName(n);
  const goods = node("Goods"), arrows = node("Arrows"), line = node("LineGoods");
  const arm = { yaw: node("ArmYaw"), up: node("ArmUp"), fore: node("ArmFore"), wrist: node("ArmWrist") };

  // ── lights: a rig that travels with the camera (same layout as the renders) + an overhead for the wide shots
  const T = timeline, RING = T.ring, N = T.n, DRIFT = T.drift;
  const theta = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / N;
  const rig = new THREE.Group(); scene.add(rig);
  const key = new THREE.DirectionalLight(0xfff3e6, 2.6);
  key.position.copy(B(RING + 3.6, -3.6, 4.6)); key.target.position.copy(B(RING, 0, 0.6));
  key.castShadow = true;
  key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -3.4, right: 3.4, top: 3.4, bottom: -3.4, near: 1, far: 18 });
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
  const rim = new THREE.DirectionalLight(0xe6f0ff, 1.6);
  rim.position.copy(B(RING - 4.2, 2.4, 4.4)); rim.target.position.copy(B(RING, 0, 0.6));
  const fill = new THREE.DirectionalLight(0xdbe8ff, 0.35);
  fill.position.copy(B(RING + 4.6, 3.8, 2.4)); fill.target.position.copy(B(RING, 0, 0.6));
  rig.add(key, key.target, rim, rim.target, fill, fill.target);
  const top = new THREE.DirectionalLight(0xffffff, 0); top.position.set(0, 20, 0); scene.add(top, top.target);
  const ambient = new THREE.HemisphereLight(0x9aa4ad, 0x050505, 0.25); scene.add(ambient);

  // ── post: MSAA render target, soft bloom on the LEDs and the molten metal (desktop)
  const size = new THREE.Vector2();
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: /nomsaa/.test(location.search) ? 0 : mobile ? 2 : 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const Q = new URLSearchParams(location.search).get("cyc") || ""; // debug: ?cyc=nobloom | nopost | nomsaa
  const bloom = mobile || Q.includes("nobloom") ? null : new UnrealBloomPass(new THREE.Vector2(1, 1), 0.22, 0.3, 2.6);
  if (bloom) composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // ── camera path (frame f = 0 … total-1)
  function pose(f) {
    const step = (2 * Math.PI) / N;
    if (f < T.dive) { const u = smooth(f / T.dive); return [theta(0) - DRIFT / 2 - (1 - u) * 0.9, 1 - u, 0]; }
    let f2 = f - T.dive;
    for (let i = 0; i < N; i++) {
      if (f2 < T.hold) return [theta(i) - DRIFT / 2 + (DRIFT * f2) / T.hold, 0, 0];
      f2 -= T.hold;
      if (i < N - 1) {
        if (f2 < T.move) {
          const x = f2 / T.move, d = step - DRIFT, v = ((DRIFT / T.hold) * T.move) / d;
          return [theta(i) + DRIFT / 2 + d * (v * x + (1 - v) * smooth(x)), 0, Math.sin(Math.PI * x) ** 2];
        }
        f2 -= T.move;
      }
    }
    const u = smooth((f2 + 1) / T.outro);
    return [theta(N - 1) + DRIFT / 2 + u * 0.9, u, 0];
  }

  let frame = 0, portrait = false, w = 1, h = 1;
  const look = new THREE.Vector3();
  function place(f) {
    const [ang, wide, lift] = pose(f);
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const rad = lerp(RING + 9.2 + lift * 1.6, 23.5, wide), z = lerp(3.0 + lift * 1.1, 19.0, wide);
    camera.position.copy(B(rad * ca, rad * sa, z));
    const tr = lerp(RING - 0.35, 0, wide);
    look.copy(B(tr * ca, tr * sa, lerp(0.86, 0, wide)));
    camera.up.set(0, 1, 0); camera.lookAt(look);
    // Blender lens on a 36 mm sensor → horizontal field of view; shift → projection offset
    const lens = portrait ? lerp(74, 41, wide) : lerp(48, 34.5, wide);
    const aspect = w / h, hfov = 2 * Math.atan(18 / lens);
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(hfov / 2) / aspect));
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    const sx = portrait ? 0 : lerp(-0.135, -0.1, wide), sy = portrait ? lerp(-0.04, -0.02, wide) : lerp(0, -0.025, wide);
    camera.projectionMatrix.elements[8] += 2 * sx;
    camera.projectionMatrix.elements[9] += 2 * sy * aspect;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    // lights follow; in the wide shots the overhead takes over and the shadow box grows to the whole ring
    rig.rotation.y = ang;
    key.intensity = lerp(2.6, 1.0, wide); rim.intensity = lerp(1.8, 0.6, wide);
    top.intensity = lerp(0, 1.4, wide); ambient.intensity = lerp(0.06, 0.25, wide);
    const s = lerp(3.4, 14, wide);
    Object.assign(key.shadow.camera, { left: -s, right: s, top: s, bottom: -s, far: lerp(18, 40, wide) });
    key.position.copy(B(RING + 3.6 * (1 + wide * 2), -3.6 * (1 + wide * 2), 4.6 * (1 + wide * 2)));
    key.target.position.copy(B(lerp(RING, 0, wide), 0, 0.6));
    key.shadow.camera.updateProjectionMatrix();
    scene.fog.density = lerp(0.04, 0.008, wide);
  }

  function animate(f, t) {
    if (goods) goods.rotation.y = (f / T.total) * Math.PI * 3 + t * 0.06;
    if (arrows) arrows.rotation.y = (f / T.total) * Math.PI * 2.4 + t * 0.05;
    if (line) line.position.x = T.line_x + ((t * 0.12) % 0.6);
    const p = t * 0.9;
    if (arm.yaw) arm.yaw.rotation.set(0, 0.05 + 0.42 * Math.sin(p), 0);
    const up = 0.3 + 0.07 * Math.sin(p * 2), fore = 0.28 + 0.1 * Math.sin(p * 2 + 1);
    if (arm.up) arm.up.rotation.set(0, 0, -up);
    if (arm.fore) arm.fore.rotation.set(0, 0, -fore);
    if (arm.wrist) arm.wrist.rotation.set(0, 0, up + fore);
  }

  return {
    total: T.total, stations: T.stations,
    resize(width, height, isPortrait) {
      w = Math.max(1, width); h = Math.max(1, height); portrait = isPortrait;
      renderer.setSize(w, h, false); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h);
      renderer.getDrawingBufferSize(size); bloom?.resolution.set(size.x / 2, size.y / 2);
    },
    render(f, t) { frame = f; place(f); animate(f, t); composer.render(); },
    dispose() { renderer.dispose(); target.dispose(); },
    // for automated checks: scan a float render for NaN / Inf / extreme values and name the object under the worst one
    scan(f) {
      place(f);
      const W = 320, H = Math.round(320 * h / w), rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType });
      renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(null);
      const px = new Float32Array(W * H * 4); renderer.readRenderTargetPixels(rt, 0, 0, W, H, px); rt.dispose();
      let nan = 0, inf = 0, max = 0, at = 0;
      for (let i = 0; i < W * H; i++) for (let c = 0; c < 3; c++) { const v = px[i * 4 + c]; if (Number.isNaN(v)) nan++; else if (!Number.isFinite(v)) inf++; else if (v > max) { max = v; at = i; } }
      const bad = []; for (let i = 0; i < W * H && bad.length < 5; i++) if (!Number.isFinite(px[i * 4]) || !Number.isFinite(px[i * 4 + 1])) bad.push(i);
      const ray = new THREE.Raycaster(), who = (i) => { ray.setFromCamera(new THREE.Vector2(((i % W) + 0.5) / W * 2 - 1, (Math.floor(i / W) + 0.5) / H * 2 - 1), camera); const hit = ray.intersectObjects(world.scene.children, true)[0]; return hit ? `${hit.object.name}/${hit.object.material.name}` : "none"; };
      return { nan, inf, max: +max.toFixed(1), maxAt: who(at), bad: bad.map(who) };
    },
    // for automated checks: centre pixel of a plain render (no post) and of the composed one
    probe(f) {
      place(f); const gl = renderer.getContext(), px = new Uint8Array(4), out = {};
      renderer.setRenderTarget(null); renderer.render(scene, camera); gl.readPixels(gl.drawingBufferWidth >> 1, gl.drawingBufferHeight >> 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); out.plain = [...px];
      composer.render(); gl.readPixels(gl.drawingBufferWidth >> 1, gl.drawingBufferHeight >> 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); out.post = [...px];
      out.cam = camera.position.toArray().map((v) => +v.toFixed(2)); out.fov = +camera.fov.toFixed(1); out.calls = renderer.info.render.calls; out.tris = renderer.info.render.triangles;
      return out;
    },
  };
}

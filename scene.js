/* =========================================================
   obsidianepoxy — hero scene
   three.js r160 (vendored, no CDN). A wave field of points with
   a pointer ripple, floating wireframe cubes, camera parallax on
   pointer + device orientation, and an afterimage pass for the
   motion blur. Falls back to a flat backdrop if WebGL is missing.
   ========================================================= */

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { AfterimagePass } from 'three/addons/postprocessing/AfterimagePass.js';

const root = document.documentElement;
const canvas = document.getElementById('scene');
const hero = document.getElementById('hero');
const metaEl = document.getElementById('sceneMeta');
const fpsEl = document.getElementById('fps');
const tiltEl = document.getElementById('tiltState');
const pointsStat = document.getElementById('statPoints');

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isSmall = window.matchMedia('(max-width: 760px)').matches;

/* ---------- accent ---------- */
const readAccent = () => {
  const v = getComputedStyle(root).getPropertyValue('--accent').trim();
  return v || '#d4ff3f';
};

/* ---------- renderer ---------- */
let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !isSmall,
    alpha: true,
    powerPreference: 'high-performance',
  });
} catch (err) {
  renderer = null;
}

if (!renderer) {
  root.classList.add('no-webgl');
  if (metaEl) metaEl.textContent = 'WebGL is off — the page still works, just flatter.';
  if (fpsEl) fpsEl.textContent = 'NO GPU';
  throw new Error('WebGL unavailable');
}

const DPR = Math.min(window.devicePixelRatio || 1, 2);
renderer.setPixelRatio(DPR);
renderer.setClearColor(0x000000, 0);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x0b0b0c, 0.009);

const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 400);
camera.position.set(0, 16, 40);
// the loop keeps y/z near baseY/baseZ, which resize() sets for the aspect

/* ---------- the wave field ---------- */
const COLS = isSmall ? 64 : 116;
const ROWS = isSmall ? 44 : 78;
const COUNT = COLS * ROWS;
const SPAN_X = 130;
const SPAN_Z = 110;

const positions = new Float32Array(COUNT * 3);
const scales = new Float32Array(COUNT);

let i = 0;
for (let r = 0; r < ROWS; r++) {
  for (let c = 0; c < COLS; c++) {
    const x = (c / (COLS - 1) - 0.5) * SPAN_X;
    const z = (r / (ROWS - 1) - 0.5) * SPAN_Z;
    positions[i * 3] = x;
    positions[i * 3 + 1] = 0;
    positions[i * 3 + 2] = z;
    // a little jitter so the grid never looks like a spreadsheet
    scales[i] = 0.55 + Math.random() * 1.1;
    i++;
  }
}

const fieldGeo = new THREE.BufferGeometry();
fieldGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
fieldGeo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));

const uniforms = {
  uTime: { value: 0 },
  uColor: { value: new THREE.Color(readAccent()) },
  uPointer: { value: new THREE.Vector3(0, 0, 0) },
  uPulse: { value: 0 },
  uDpr: { value: DPR },
};

const fieldMat = new THREE.ShaderMaterial({
  uniforms,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */ `
    uniform float uTime;
    uniform vec3 uPointer;
    uniform float uPulse;
    uniform float uDpr;
    attribute float aScale;
    varying float vFade;

    void main() {
      vec3 p = position;
      float wave =
        sin(p.x * 0.13 + uTime * 0.75) * 1.9 +
        cos(p.z * 0.19 + uTime * 0.5) * 1.5;

      // ripple that follows the pointer across the plane
      float d = distance(p.xz, uPointer.xz);
      wave += exp(-d * d * 0.010) * uPulse * 6.0;

      p.y = wave;

      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_PointSize = aScale * uDpr * (230.0 / max(-mv.z, 1.0));
      gl_Position = projectionMatrix * mv;
      vFade = smoothstep(150.0, 26.0, -mv.z);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 uColor;
    varying float vFade;

    void main() {
      vec2 c = gl_PointCoord - 0.5;
      float r = length(c);
      if (r > 0.5) discard;
      float a = pow(1.0 - r * 2.0, 1.7);
      gl_FragColor = vec4(uColor, a * vFade * 0.85);
    }
  `,
});

const field = new THREE.Points(fieldGeo, fieldMat);
field.frustumCulled = false;
scene.add(field);

/* ---------- floating wireframe cubes ---------- */
const cubeGeo = new THREE.BoxGeometry(1, 1, 1);
const cubeMat = new THREE.MeshBasicMaterial({
  color: new THREE.Color(readAccent()),
  wireframe: true,
  transparent: true,
  opacity: 0.42,
});
const cubeMatDim = new THREE.MeshBasicMaterial({
  color: 0x2b2b31,
  wireframe: true,
  transparent: true,
  opacity: 0.8,
});

const cubes = [];
const CUBES = isSmall ? 7 : 14;
for (let n = 0; n < CUBES; n++) {
  const mesh = new THREE.Mesh(cubeGeo, n % 3 === 0 ? cubeMat : cubeMatDim);
  const s = 1.2 + Math.random() * 2.6;
  mesh.scale.setScalar(s);
  mesh.position.set((Math.random() - 0.5) * 62, 4 + Math.random() * 16, (Math.random() - 0.5) * 44);
  mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
  mesh.userData = {
    rx: (Math.random() - 0.5) * 0.22,
    ry: (Math.random() - 0.5) * 0.22,
    phase: Math.random() * Math.PI * 2,
    baseY: mesh.position.y,
    speed: 0.35 + Math.random() * 0.5,
  };
  cubes.push(mesh);
  scene.add(mesh);
}

/* ---------- motion blur ---------- */
const composer = new EffectComposer(renderer);
composer.setPixelRatio(DPR);
composer.addPass(new RenderPass(scene, camera));
const blur = new AfterimagePass(0.86);
composer.addPass(blur);

/* ---------- input ---------- */
const pointer = new THREE.Vector2(0, 0);
const pointerTarget = new THREE.Vector2(0, 0);
const pointerWorld = new THREE.Vector3(0, 0, 0);
const raycaster = new THREE.Raycaster();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

let pulse = 0;
let hasPointer = false;

function setPointerFromEvent(e) {
  const w = window.innerWidth || 1;
  const h = window.innerHeight || 1;
  pointerTarget.x = (e.clientX / w - 0.5) * 2;
  pointerTarget.y = (e.clientY / h - 0.5) * 2;
  hasPointer = true;
  pulse = 1;
}

window.addEventListener('pointermove', setPointerFromEvent, { passive: true });
window.addEventListener('touchmove', (e) => {
  const t = e.touches && e.touches[0];
  if (t) setPointerFromEvent(t);
}, { passive: true });

/* ---------- gyro ---------- */
const gyro = { x: 0, y: 0, active: false, listening: false };

function onOrientation(e) {
  if (e.gamma == null || e.beta == null) return;
  // portrait hold: gamma is left/right, beta is the forward/back lean
  gyro.x = Math.max(-1, Math.min(1, e.gamma / 30));
  gyro.y = Math.max(-1, Math.min(1, (e.beta - 55) / 40));
  if (!gyro.active) {
    gyro.active = true;
    if (tiltEl) tiltEl.textContent = 'GYRO';
  }
}

function startGyro() {
  if (gyro.listening) return;
  gyro.listening = true;
  window.addEventListener('deviceorientation', onOrientation, { passive: true });
}

let gyroAsked = false;

// iOS (and some Android builds) only hand over orientation data after a tap.
// The HUD is hidden on phones, so we ask on the first touch anywhere instead.
function askGyro() {
  if (gyroAsked) return;
  gyroAsked = true;

  if (typeof DeviceOrientationEvent === 'undefined') return;

  if (typeof DeviceOrientationEvent.requestPermission === 'function') {
    // iOS: the prompt only shows inside a gesture, and the events only start
    // arriving once it is granted. Attaching the listener early is harmless.
    if (tiltEl) tiltEl.textContent = 'ENABLE TILT';
    Promise.resolve()
      .then(() => DeviceOrientationEvent.requestPermission())
      .then((state) => {
        if (state === 'granted') startGyro();
      })
      .catch(() => {});
  }

  startGyro();
}

window.addEventListener('pointerdown', askGyro, { passive: true });
window.addEventListener('touchstart', askGyro, { passive: true });

if (tiltEl) {
  tiltEl.style.pointerEvents = 'auto';
  tiltEl.addEventListener('click', askGyro);
}

askGyro();

/* ---------- accent ---------- */
// Read the live CSS variable instead of trusting the event payload: app.js
// restores the saved accent on load, and that happens after this module runs.
function syncAccent() {
  const hex = readAccent();
  uniforms.uColor.value.set(hex);
  cubeMat.color.set(hex);
}

window.addEventListener('accentchange', syncAccent);
new MutationObserver(syncAccent).observe(root, {
  attributes: true,
  attributeFilter: ['data-accent'],
});
syncAccent();

/* ---------- overdrive (konami): longer trails + a ripple ---------- */
window.addEventListener('overdrive', (e) => {
  const on = !!(e.detail && e.detail.on);
  blur.uniforms['damp'].value = on ? 0.96 : 0.86;
  if (on) pulse = 1;
});

/* ---------- resize ---------- */
let baseY = 16;
let baseZ = 40;

function resize() {
  const w = hero.clientWidth || window.innerWidth;
  const h = hero.clientHeight || window.innerHeight;
  camera.aspect = w / h;

  // portrait screens: pull the camera back and open the lens so the
  // field still reads as a landscape instead of a column of dots
  if (camera.aspect < 0.85) {
    camera.fov = 72;
    baseY = 21;
    baseZ = 50;
  } else {
    camera.fov = 58;
    baseY = 16;
    baseZ = 40;
  }

  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
}
window.addEventListener('resize', resize);
resize();

/* ---------- loop ---------- */
let running = true;
let rafId = 0;
let last = performance.now();
let time = 0;
let frames = 0;
let fpsClock = performance.now();
let scrollY = 0;

window.addEventListener('scroll', () => { scrollY = window.scrollY || 0; }, { passive: true });

if (hero && 'IntersectionObserver' in window) {
  new IntersectionObserver(
    (entries) => {
      const visible = entries[0].isIntersecting;
      if (visible && !running) { running = true; last = performance.now(); rafId = requestAnimationFrame(frame); }
      else if (!visible) { running = false; cancelAnimationFrame(rafId); }
    },
    { threshold: 0.01 }
  ).observe(hero);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) { running = false; cancelAnimationFrame(rafId); }
  else if (!running) { running = true; last = performance.now(); rafId = requestAnimationFrame(frame); }
});

function frame(now) {
  rafId = requestAnimationFrame(frame);

  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  time += dt;

  uniforms.uTime.value = time;

  // pointer smoothing (pointer wins over gyro when it moves)
  pointer.x += (pointerTarget.x - pointer.x) * 0.06;
  pointer.y += (pointerTarget.y - pointer.y) * 0.06;

  const camX = (hasPointer ? pointer.x * 11 : 0) + gyro.x * 17;
  const camY = baseY - (hasPointer ? pointer.y * 6 : 0) - gyro.y * 9;

  camera.position.x += (camX - camera.position.x) * 0.05;
  camera.position.y += (camY - camera.position.y) * 0.05;
  camera.position.z = baseZ + Math.min(scrollY, 900) * 0.03;
  camera.lookAt(0, 0, 0);

  // pointer -> world position on the ground plane (for the ripple)
  if (hasPointer) {
    raycaster.setFromCamera(pointerTarget, camera);
    const hit = raycaster.ray.intersectPlane(groundPlane, new THREE.Vector3());
    if (hit) pointerWorld.lerp(hit, 0.2);
    uniforms.uPointer.value.copy(pointerWorld);
  }

  pulse *= 0.94;
  uniforms.uPulse.value = pulse;

  for (const cube of cubes) {
    const u = cube.userData;
    cube.rotation.x += u.rx * dt;
    cube.rotation.y += u.ry * dt;
    cube.position.y = u.baseY + Math.sin(time * u.speed + u.phase) * 1.6;
  }

  field.rotation.y = Math.sin(time * 0.05) * 0.05;
  field.rotation.z = -gyro.x * 0.06;

  composer.render();

  // fps readout, once every half second
  frames++;
  if (now - fpsClock > 500) {
    const fps = Math.round((frames * 1000) / (now - fpsClock));
    if (fpsEl) fpsEl.textContent = fps + ' FPS';
    frames = 0;
    fpsClock = now;
  }
}

/* ---------- first paint ---------- */
if (reduceMotion) {
  // one static frame, no loop
  composer.render();
  if (metaEl) metaEl.textContent = 'three.js r160 · ' + COUNT.toLocaleString('en-IN') + ' points · motion paused (reduced motion)';
} else {
  rafId = requestAnimationFrame(frame);
  if (metaEl) metaEl.textContent = 'three.js r160 · ' + COUNT.toLocaleString('en-IN') + ' points · ' + CUBES + ' cubes';
}

if (pointsStat) pointsStat.textContent = COUNT.toLocaleString('en-IN');

// poke at it from the console: __obsidianScene.camera.position.x
window.__obsidianScene = { camera, gyro, uniforms, renderer };

root.dataset.scene = 'on';

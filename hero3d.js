/* Triarc Global Academy · hero3d.js — vela monolito en three.js (mejora progresiva).
   Se carga desde script.js solo en escritorio, sin reduced-motion y con WebGL.
   La imagen del hero (assets/hero/vela-*.webp) queda debajo como respaldo.
   Requiere el importmap de index.html ("three" y "three/addons/"). */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/* opts.lite (móvil): cristal sin transmission, MSAA 2x y píxel ≤ 1.25. */
export function mount(hero, figure, before, opts) {
  const lite = !!(opts && opts.lite);
  const renderer = new THREE.WebGLRenderer({ antialias: !lite, powerPreference: 'high-performance' });
  const canvas = renderer.domElement;
  canvas.className = 'hero__gl';
  canvas.setAttribute('aria-hidden', 'true');
  figure.insertBefore(canvas, before || null);

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.25 : 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 4 / 5, 0.1, 100);
  camera.position.set(0, 0.1, 17);
  camera.lookAt(0, -0.15, 0);

  /* ---------- entorno procedural (paneles de luz) ---------- */
  const W = (k) => new THREE.Color(1, 1, 1).multiplyScalar(k);
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x020203);
  const panel = (w, h, x, y, z, c) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
  };
  panel(1.6, 16, -8, 1, 6, W(1.3));
  panel(3, 16, 8, 1, 7, W(0.3));
  panel(3, 14, -9, 2, -1, W(1.5));
  panel(2.5, 12, 9, 1, 1, W(0.55));
  panel(16, 2.5, 0, 9, -2, W(1.93));
  panel(6, 2, 0, -4, 9, new THREE.Color(1, 0.3, 0.08).multiplyScalar(4));
  panel(5, 12, 4, 1, -9, W(0.55));
  panel(12, 4, 0, -8, 4, W(1.38));
  panel(8, 3, 0, 5, 9, W(0.69));
  const pm = new THREE.PMREMGenerator(renderer);
  const envRT = pm.fromScene(env, 0.03);
  pm.dispose();
  scene.environment = envRT.texture;

  /* ---------- materiales ---------- */
  const NEON = new THREE.Color(1.0, 0.13, 0.006).multiplyScalar(1.15);
  const neonMat = new THREE.MeshBasicMaterial({ color: NEON, toneMapped: false });
  neonMat.userData.neon = true;
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0c0c0e, metalness: 0, roughness: 0.07, transmission: lite ? 0 : 0.9, thickness: 1.4, ior: 1.52,
    attenuationColor: new THREE.Color(0x060607), attenuationDistance: 2.2,
    clearcoat: 1, clearcoatRoughness: 0.04, specularIntensity: 1, envMapIntensity: lite ? 0.55 : 0.8, flatShading: true
  });
  const innerMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0c, metalness: 0.9, roughness: 0.28, envMapIntensity: 1.1, flatShading: true });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x131315, metalness: 0.92, roughness: 0.34, envMapIntensity: 1.3, flatShading: true });
  const rodMat = new THREE.MeshStandardMaterial({ color: 0x18181a, metalness: 1, roughness: 0.3, envMapIntensity: 1.2 });

  /* ---------- geometría ---------- */
  const V = (r, deg, y) => { const a = deg * Math.PI / 180; return new THREE.Vector3(r * Math.sin(a), y, r * Math.cos(a)); };
  const tube = (a, b, r, mat) => {
    const d = new THREE.Vector3().subVectors(b, a), len = d.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8, 1), mat);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return m;
  };

  const R = 0.76, H = 3.0, CAP = 0.5, TOP_R = 0.4;
  const obj = new THREE.Group();
  obj.add(new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 6, 1), glassMat));
  obj.add(new THREE.Mesh(new THREE.CylinderGeometry(R * 0.72, R * 0.72, H * 0.96, 6, 1), innerMat));
  const capTop = new THREE.Mesh(new THREE.CylinderGeometry(TOP_R, R + 0.01, CAP, 6, 1), capMat);
  capTop.position.y = H / 2 + CAP / 2;
  const capBot = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.01, TOP_R, CAP, 6, 1), capMat);
  capBot.position.y = -H / 2 - CAP / 2;
  obj.add(capTop, capBot);
  obj.add(new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 4.9, 14), rodMat));

  const A = -60, e = 0.017;
  obj.add(tube(V(R, A, -H / 2), V(R, A, H / 2), e, neonMat));
  obj.add(tube(V(R, A, H / 2), V(TOP_R, A, H / 2 + CAP), e, neonMat));
  obj.add(tube(V(R, A, -H / 2), V(TOP_R, A, -H / 2 - CAP), e, neonMat));

  const ringPivot = new THREE.Group();
  ringPivot.add(new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.036, 20, 220), neonMat));
  ringPivot.rotation.set(Math.PI / 2 - 0.38, 0, -0.2);
  ringPivot.position.y = -0.22;
  obj.add(ringPivot);

  const ringLight = new THREE.PointLight(0xff5a1f, 1.1, 5, 2);
  ringLight.position.set(0, -0.2, 1.4);
  obj.add(ringLight);
  const rim = new THREE.DirectionalLight(0xffffff, 0.3);
  rim.position.set(-4, 3, 5);
  scene.add(rim);

  const root = new THREE.Group();
  root.add(obj);
  scene.add(root);

  /* reflejo falso en el suelo */
  const FLOOR = -2.45;
  const refl = obj.clone(true);
  refl.traverse((m) => {
    if (!m.isMesh) return;
    m.material = m.material.userData.neon
      ? new THREE.MeshBasicMaterial({ color: NEON.clone().multiplyScalar(0.35), toneMapped: false })
      : new THREE.MeshStandardMaterial({ color: 0x050506, metalness: 0.6, roughness: 0.6, flatShading: true });
  });
  refl.scale.y = -1;
  refl.position.y = 2 * FLOOR;
  root.add(refl);

  const INK = '#0b0b0c';
  const gc = document.createElement('canvas'); gc.width = 4; gc.height = 256;
  const g = gc.getContext('2d'), grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(11,11,12,0)'); grad.addColorStop(0.45, 'rgba(11,11,12,0.88)'); grad.addColorStop(1, 'rgba(11,11,12,1)');
  g.fillStyle = grad; g.fillRect(0, 0, 4, 256);
  const gtex = new THREE.CanvasTexture(gc); gtex.colorSpace = THREE.SRGBColorSpace;
  const fade = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.4), new THREE.MeshBasicMaterial({ map: gtex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
  fade.position.set(0, FLOOR - 1.7, 3);
  fade.renderOrder = 10;
  scene.add(fade);

  /* fondo negro: el CSS (mix-blend-mode: lighten) lo funde con el fondo del hero */
  scene.background = new THREE.Color(0x000000);

  /* ---------- post-proceso ---------- */
  let composer = null;
  function build() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const pr = renderer.getPixelRatio();
    if (composer) composer.dispose();
    const rt = new THREE.WebGLRenderTarget(w * pr, h * pr, { type: THREE.HalfFloatType, samples: lite ? 2 : 4 });
    composer = new EffectComposer(renderer, rt);
    composer.setPixelRatio(pr); composer.setSize(w, h);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(w, h), 0.6, 0.5, 0.3));
    composer.addPass(new OutputPass());
  }

  /* ---------- movimiento ---------- */
  let px = 0, py = 0, tx = 0, ty = 0;
  const onMove = (ev) => {
    const r = hero.getBoundingClientRect();
    if (!r.width) return;
    tx = ((ev.clientX - r.left) / r.width - 0.5) * 2;
    ty = ((ev.clientY - r.top) / r.height - 0.5) * 2;
  };
  const onLeave = () => { tx = 0; ty = 0; };
  hero.addEventListener('pointermove', onMove);
  hero.addEventListener('pointerleave', onLeave);

  function pose(t) {
    px += (tx - px) * 0.06; py += (ty - py) * 0.06;
    obj.rotation.y = Math.sin(t * 0.00032) * 0.3 + px * 0.45;
    obj.rotation.x = py * 0.14;
    obj.position.y = Math.sin(t * 0.00075) * 0.06;
    refl.rotation.y = obj.rotation.y; refl.rotation.x = obj.rotation.x;
    refl.position.y = 2 * FLOOR - obj.position.y;
    ringPivot.rotation.z = -0.2 + Math.sin(t * 0.0005) * 0.05;
  }
  function frame(t) {
    if (!composer) return;
    pose(t);
    composer.render();
  }

  let raf = 0, inView = true, disposed = false;
  /* guardia de rendimiento: si los primeros fotogramas van a < ~28 fps, se abandona el 3D */
  let prevT = 0, n = 0, acc = 0;
  const loop = (t) => {
    raf = 0;
    if (disposed || !inView || document.hidden) { prevT = 0; return; }
    if (prevT && n < 50) {
      const dt = t - prevT;
      if (dt < 250) { acc += dt; n++; }
      if (n === 50 && acc / n > 36) { dispose(); hero.dispatchEvent(new CustomEvent('hero3d:slow')); return; }
    }
    prevT = t;
    frame(t);
    raf = requestAnimationFrame(loop);
  };
  const start = () => { if (!raf && !disposed && inView && !document.hidden) raf = requestAnimationFrame(loop); };
  const stop = () => { if (raf) { cancelAnimationFrame(raf); raf = 0; } };

  const ro = new ResizeObserver(() => { build(); frame(performance.now()); });
  ro.observe(canvas);
  build();
  frame(0);

  let io = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver((en) => { inView = en[0].isIntersecting; if (inView) start(); else stop(); }, { threshold: 0.05 });
    io.observe(hero);
  }
  const onVis = () => { if (document.hidden) stop(); else start(); };
  document.addEventListener('visibilitychange', onVis);

  function dispose() {
    if (disposed) return;
    disposed = true;
    stop();
    ro.disconnect();
    if (io) io.disconnect();
    document.removeEventListener('visibilitychange', onVis);
    hero.removeEventListener('pointermove', onMove);
    hero.removeEventListener('pointerleave', onLeave);
    if (composer) composer.dispose();
    envRT.dispose();
    renderer.dispose();
    canvas.remove();
  }
  canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); dispose(); hero.dispatchEvent(new CustomEvent('hero3d:lost')); });

  start();
  return { canvas, dispose, frame: (t) => frame(t == null ? performance.now() : t) };
}

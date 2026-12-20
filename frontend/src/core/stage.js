// Escenario de render compartido por el juego y el visor de modelos:
// renderer, luces, sombras y postprocesado (bloom + tonemapping + MSAA).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

// Gradación de color final: viñeta suave + leve saturación (look "cartoon HD").
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uVignette: { value: 0.32 }, uSat: { value: 1.12 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uVignette; uniform float uSat; varying vec2 vUv;
    void main(){ vec4 c=texture2D(tDiffuse,vUv); float l=dot(c.rgb,vec3(0.299,0.587,0.114));
      c.rgb=mix(vec3(l),c.rgb,uSat); vec2 d=vUv-0.5; float v=1.0-dot(d,d)*uVignette*2.2;
      c.rgb*=clamp(v,0.0,1.0); gl_FragColor=c; }`,
};

export function createStage(container, { shadowSize = 2048, pixelRatioCap = 2, samples = 4, ligero = false, sombras = true, presupuestoPx = 2.4e6, msaa = true } = {}) {
  // En celulares: sin preserveDrawingBuffer (copia extra del cuadro en cada frame) y sin pedir la GPU "potente",
  // que en algunos teléfonos fuerza modos que el sistema termina cortando.
  const renderer = new THREE.WebGLRenderer({
    // Celular: MSAA del lienzo (en las GPU de celular, que dibujan por mosaicos, cuesta casi nada). PC: el MSAA lo hace el composer.
    antialias: ligero && msaa, powerPreference: ligero ? 'default' : 'high-performance', preserveDrawingBuffer: !ligero,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, pixelRatioCap));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = sombras;
  // Celular: no se verifica cada shader con llamadas síncronas a la GPU (traban y en algunos equipos la cuelgan).
  if (ligero) renderer.debug.checkShaderErrors = false;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x8fd3ff);
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 400);

  // Luces: sol cálido + cielo/suelo + relleno frío de contra.
  const hemi = new THREE.HemisphereLight(0xcfe9ff, 0x6b5a3a, 1.25);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d0, 2.6);
  sun.position.set(-6, 14, 10);
  sun.castShadow = sombras;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 4;
  const sc = sun.shadow.camera;
  sc.left = -9; sc.right = 9; sc.top = 7; sc.bottom = -7; sc.near = 1; sc.far = 50;
  scene.add(sun, sun.target);
  const rim = new THREE.DirectionalLight(0xb8d8ff, 0.9);
  rim.position.set(8, 6, -10);
  scene.add(rim);

  const size = new THREE.Vector2();
  if (ligero) return stageLigero(renderer, container, scene, camera, { sun, hemi, rim, size, pixelRatioCap, presupuestoPx });
  // Búfer HDR (half float) sólo si la GPU puede dibujar en él; si no, 8 bits (el bloom se ve algo más suave).
  const gl = renderer.getContext();
  const hdr = !!(gl.getExtension('EXT_color_buffer_half_float') || gl.getExtension('EXT_color_buffer_float'));
  const rt = new THREE.WebGLRenderTarget(1, 1, { samples: hdr ? samples : 0, type: hdr ? THREE.HalfFloatType : THREE.UnsignedByteType });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.38, 0.5, 0.92);
  composer.addPass(bloom);
  const grade = new ShaderPass(GradeShader);
  composer.addPass(grade);
  composer.addPass(new OutputPass());

  function resize() {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = w + 'px';
    renderer.domElement.style.height = h + 'px';
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    size.set(w, h);
  }
  window.addEventListener('resize', resize);
  resize();

  return {
    renderer, scene, camera, composer, sun, hemi, rim, bloom, grade, size, resize,
    render() { composer.render(); },
    /** Centra la sombra del sol sobre un punto. */
    aimSun(x, y, z) { sun.target.position.set(x, y, z); sun.position.set(x - 6, y + 14, z + 10); },
  };
}

/**
 * Versión para celulares: se dibuja directo en la pantalla (tone mapping y sRGB dentro de cada shader),
 * sin EffectComposer: ni búfer HDR, ni cadena de bloom (≈10 texturas intermedias), ni pasadas extra.
 * La viñeta se imita con una capa CSS (no cuesta GPU de WebGL).
 */
function stageLigero(renderer, container, scene, camera, { sun, hemi, rim, size, pixelRatioCap, presupuestoPx }) {
  const vin = document.createElement('div');
  vin.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:0;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 55%,rgba(0,0,0,0.28) 100%)';
  container.appendChild(vin);
  // ---- Resolución dinámica ----
  // Techo: la densidad de la pantalla, el tope de la calidad y un presupuesto de píxeles (memoria de la GPU).
  // Arranca donde quedó la vez anterior (o 1.5×) y se ajusta en pasos de 0.25 según los cuadros por segundo.
  const LS = 'gvz-pr';
  let w = 1, h = 1, pr = 1, prTecho = 1;
  try { pr = parseFloat(localStorage.getItem(LS)) || 1.5; } catch { pr = 1.5; }
  // ?pr=2 en la dirección fija la resolución (pruebas y comparaciones): sin ajuste dinámico.
  const prFijo = parseFloat(new URLSearchParams(location.search).get('pr')) || 0;
  if (prFijo) pr = prFijo;
  const techo = () => prFijo || Math.max(1, Math.min(window.devicePixelRatio || 1, pixelRatioCap, Math.sqrt(presupuestoPx / Math.max(1, w * h))));
  function aplicar(nuevo) {
    pr = Math.max(1, Math.floor(Math.min(prTecho, nuevo) * 4 + 1e-6) / 4); // hacia abajo: nunca pasa el presupuesto
    if (Math.abs(renderer.getPixelRatio() - pr) > 0.01) { renderer.setPixelRatio(pr); renderer.setSize(w, h, false); }
  }
  function resize() {
    const nw = container.clientWidth || window.innerWidth, nh = container.clientHeight || window.innerHeight;
    if (nw === w && nh === h) return; // la barra de Safari dispara resize sin cambiar nada: no realocar el lienzo
    w = nw; h = nh;
    prTecho = techo();
    pr = Math.min(pr, prTecho);
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = w + 'px';
    renderer.domElement.style.height = h + 'px';
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    size.set(w, h);
  }
  window.addEventListener('resize', resize);
  resize();
  let tPrev = 0, acum = 0, cuadros = 0, bloqueoSubida = 0, subidas = 0, fpsAntesBajada = 0, noBajar = false;
  const reiniciar = () => { tPrev = 0; acum = 0; cuadros = 0; };
  document.addEventListener('visibilitychange', reiniciar);
  function medir() {
    const t = performance.now();
    const dt = tPrev ? t - tPrev : 0; tPrev = t;
    // Tirones (compilar shaders, entrar a un nivel, pestaña oculta): no cuentan como lentitud sostenida.
    if (prFijo || !dt || dt > 100 || document.hidden) return;
    acum += dt; cuadros++;
    if (acum < 2000) return;
    const fps = (cuadros * 1000) / acum; acum = 0; cuadros = 0;
    if (fpsAntesBajada) {
      // Si bajar la resolución no mejoró nada, el límite es otro (p. ej. ahorro de batería a 30 cuadros): se deshace y no se baja más.
      if (fps < fpsAntesBajada * 1.1) { noBajar = true; aplicar(pr + 0.25); guardar(); }
      fpsAntesBajada = 0; return;
    }
    if (fps < 42 && pr > 1 && !noBajar) { fpsAntesBajada = fps; aplicar(pr - 0.25); bloqueoSubida = t + 20000; guardar(); }
    else if (fps > 56 && pr < prTecho && t > bloqueoSubida && subidas < 4) { subidas++; aplicar(pr + 0.25); bloqueoSubida = t + 6000; guardar(); }
  }
  function guardar() { try { localStorage.setItem(LS, String(pr)); } catch { /* sin almacenamiento */ } }
  return {
    renderer, scene, camera, composer: null, sun, hemi, rim, size, resize, ligero: true,
    bloom: { strength: 0 }, grade: null, // ambiente.js ajusta bloom.strength: acá no tiene efecto
    render() { medir(); renderer.render(scene, camera); },
    get pixelRatio() { return pr; },
    pausarMedicion: reiniciar,
    aimSun(x, y, z) { sun.target.position.set(x, y, z); sun.position.set(x - 6, y + 14, z + 10); },
  };
}

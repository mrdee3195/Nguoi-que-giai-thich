// Lõi Three.js của MrDee Studio: khung vẽ, bầu trời, đèn chính, tấm nhân vật và hậu kỳ. © 2026 MrDee.
// nen.js, v9.js, v10.js và mrdee/ dựng trên các hàm ở đây.
import * as THREE from 'three';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {SSAOPass} from 'three/addons/postprocessing/SSAOPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {BokehPass} from 'three/addons/postprocessing/BokehPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
export {THREE};
const clamp = THREE.MathUtils.clamp;
const _texLoader = new THREE.TextureLoader(), _rgbeLoader = new RGBELoader();

export const NOINK = 3;
export function setNoInk(obj) {
  if (!obj) return obj;
  obj.traverse(o => { o.layers.set(NOINK); });
  return obj;
}
// ---------------- bầu trời chụp thật Poly Haven Puresky tách tia Camera / IBL ----------------
/** Nạp vòm trời mây chụp thật Poly Haven Puresky:
 *  - Camera thấy ảnh _2k_cam.jpg xanh đậm rõ mây thật (xoay & trôi mây tự do theo thời gian)
 *  - IBL môi trường dùng _2k_ibl.hdr đã cắt đỉnh chói mặt trời <= 3.0 để KHÔNG sinh bóng cứng thứ 2! */
export async function makePureskyDome(renderer, parent, id = 'kloofendal_48d_partly_cloudy_puresky', o = {}) {
  const base = o.baseUrl || '../../tai-nguyen/polyhaven/hdri';
  const stem = `${base}/${id}_${o.resolution ?? '2k'}`;
  const camTex = await _texLoader.loadAsync(`${stem}_cam.jpg`);
  camTex.colorSpace = THREE.SRGBColorSpace;
  camTex.mapping = THREE.EquirectangularReflectionMapping;
  const mat = new THREE.MeshBasicMaterial({
    map: camTex, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
    color: new THREE.Color(o.tint || '#ffffff'),
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(o.radius || 175, 48, 24), mat);
  dome.rotation.y = o.rotY ?? 0;
  const baseY = o.yOffset ?? (o.pos ? o.pos[1] : 0);
  dome.position.set(o.pos?.[0] ?? 0, baseY, o.pos?.[2] ?? 0);
  setNoInk(dome);
  parent.add(dome);

  let envTex = null;
  if (o.loadIbl !== false) {
    try {
      const hdr = await _rgbeLoader.loadAsync(`${stem}_ibl.hdr`);
      hdr.mapping = THREE.EquirectangularReflectionMapping;
      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      envTex = pmrem.fromEquirectangular(hdr).texture;
      hdr.dispose();
      pmrem.dispose();
    } catch (e) {
      console.warn('[makePureskyDome] IBL fallback:', e.message);
    }
  }
  const baseRot = o.rotY ?? 0;
  const drift = o.drift ?? 0.008;
  return {
    dome, envTex,
    apply(scene) { if (envTex) scene.environment = envTex; },
    update(t) { dome.rotation.y = baseRot + t * drift; },
  };
}

// ---------------- ánh sáng điện ảnh ----------------
export function makeKeyLight(parent, o = {}) {
  const l = new THREE.DirectionalLight(o.color || '#ffe6be', o.intensity ?? 2.2);
  const p = o.pos || [5, 8, 5]; l.position.set(p[0], p[1], p[2]);
  if (o.target) { l.target.position.set(o.target[0], o.target[1], o.target[2]); parent.add(l.target); }
  l.castShadow = o.castShadow !== false;
  const sz = o.size || 11, mapSz = o.mapSize || 2048;
  l.shadow.mapSize.set(mapSz, mapSz);
  l.shadow.camera.left = -sz; l.shadow.camera.right = sz; l.shadow.camera.top = sz; l.shadow.camera.bottom = -sz;
  l.shadow.camera.near = 0.5; l.shadow.camera.far = o.far || 40;
  l.shadow.normalBias = 0.048; l.shadow.bias = -0.0008;
  l.userData.isKeySun = true;
  parent.add(l);
  return l;
}
/** Mỗi lúc chỉ một đèn được đổ bóng cứng, nếu không vai sẽ có hai bóng. */
export function oneShadowCheck(goc) {
  let den = 0;
  goc.traverseVisible(({castShadow, intensity = 0, isDirectionalLight, isSpotLight}) => {
    den += Number(castShadow && intensity > .05 && (isDirectionalLight || isSpotLight || false));
  });
  if (den > 1) console.warn('Có', den, 'đèn cùng đổ bóng cứng');
  return den < 2;
}

/** Khung vẽ dọc 1080 x 1920 và cảnh trống. nen.js đặt trời, đèn và cỡ xuất sau đó. */
export function setup({exposure = 1.08} = {}) {
  const renderer = new THREE.WebGLRenderer({preserveDrawingBuffer: true, antialias: true});
  renderer.setPixelRatio(1);
  renderer.setSize(1080, 1920);
  Object.assign(renderer.shadowMap, {type: THREE.PCFSoftShadowMap, enabled: true});
  Object.assign(renderer, {outputColorSpace: THREE.SRGBColorSpace, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: exposure});
  document.body.append(renderer.domElement);
  const scene = new THREE.Scene(), nen = '#1b1726';
  scene.background = new THREE.Color(nen);
  scene.fog = new THREE.Fog(nen, 30, 95);
  return {renderer, scene};
}

function _boxBlur1D(src, dst, w, h, r, horiz) {
  const win = 2 * r + 1;
  if (horiz) {
    for (let y = 0; y < h; y++) {
      const row = y * w;
      let acc = src[row] * (r + 1);
      for (let i = 1; i <= r; i++) acc += src[row + Math.min(w - 1, i)];
      for (let x = 0; x < w; x++) {
        dst[row + x] = acc / win;
        acc += src[row + Math.min(w - 1, x + r + 1)] - src[row + Math.max(0, x - r)];
      }
    }
  } else {
    for (let x = 0; x < w; x++) {
      let acc = src[x] * (r + 1);
      for (let i = 1; i <= r; i++) acc += src[Math.min(h - 1, i) * w + x];
      for (let y = 0; y < h; y++) {
        dst[y * w + x] = acc / win;
        acc += src[Math.min(h - 1, y + r + 1) * w + x] - src[Math.max(0, y - r) * w + x];
      }
    }
  }
}
export function updateSilhouetteNormal(srcCanvas, normCanvas, normTex) {
  const nw = normCanvas.width, nh = normCanvas.height;
  const nctx = normCanvas.getContext('2d', { willReadFrequently: true });
  nctx.clearRect(0, 0, nw, nh);
  nctx.drawImage(srcCanvas, 0, 0, nw, nh);
  const img = nctx.getImageData(0, 0, nw, nh);
  const d = img.data;
  const n = nw * nh;
  const a = new Float32Array(n), b = new Float32Array(n);
  for (let i = 0; i < n; i++) a[i] = d[i * 4 + 3] > 110 ? 1.0 : 0.0;
  // 3 lượt box-blur mô phỏng Gaussian mượt không có vết gãy trục giữa
  for (let p = 0; p < 3; p++) {
    _boxBlur1D(a, b, nw, nh, 5, true);
    _boxBlur1D(b, a, nw, nh, 5, false);
  }
  const gain = 14.0;
  for (let y = 0; y < nh; y++) {
    const ym = Math.max(0, y - 1) * nw, yp = Math.min(nh - 1, y + 1) * nw, row = y * nw;
    for (let x = 0; x < nw; x++) {
      const xm = Math.max(0, x - 1), xp = Math.min(nw - 1, x + 1);
      const gx = (a[row + xp] - a[row + xm]) * gain;
      const gy = (a[yp + x] - a[ym + x]) * gain;
      // Tangent-space OpenGL normal: (-gx, gy, 1) -> hướng ra ngoài ở mép, hướng thẳng camera ở tâm
      const inv = 1.0 / Math.hypot(-gx, gy, 1.0);
      const o = (row + x) * 4;
      d[o]     = Math.round(((-gx * inv) * 0.5 + 0.5) * 255);
      d[o + 1] = Math.round(((gy * inv) * 0.5 + 0.5) * 255);
      d[o + 2] = Math.round(((1.0 * inv) * 0.5 + 0.5) * 255);
      d[o + 3] = 255;
    }
  }
  nctx.putImageData(img, 0, 0);
  normTex.needsUpdate = true;
}

// ---------------- nhân vật + cardShade V7 (Silhouette Normal Map + Mặt Trắng Sạch P062/P179 + Gloss Không Bạc Nét Mực) ----------------
export const CHAR_LIGHT = {
  uCharTint:  { value: new THREE.Color('#fffdf9') },
  uCharShade: { value: 0.72 },
  uCharGrad:  { value: 0.24 },
  uSideTint:  { value: new THREE.Color('#96a8d0') },
  uWarmRim:   { value: 0.52 },
  uRimColor:  { value: new THREE.Color('#ffe8b8') },
  uCharGain:  { value: 1.05 },
  uEnvMix:    { value: 0.62 },
  uSpecPow:   { value: 0.28 },
  uFaceLock:  { value: 1.0 },   // 1.0 ban ngày/chiều: giữ mặt trắng tinh sạch ; 0.0 đêm/crimson: nhận màu đèn cảnh!
};
export function setCharLight(preset = 'day') {
  const PSET = {
    day:     { tint: '#fffefb', shade: 0.74, grad: 0.22, sideTint: '#9aaed6', warmRim: 0.46, rimColor: '#fff4d4', gain: 1.05, envMix: 0.56, spec: 0.24, faceLock: 1.0 },
    golden:  { tint: '#ffeed6', shade: 0.68, grad: 0.28, sideTint: '#8598c4', warmRim: 0.82, rimColor: '#ffd080', gain: 1.06, envMix: 0.62, spec: 0.30, faceLock: 0.90 },
    night:   { tint: '#cddffa', shade: 0.60, grad: 0.34, sideTint: '#5d73a8', warmRim: 0.62, rimColor: '#92c8ff', gain: 1.04, envMix: 0.76, spec: 0.26, faceLock: 0.25 },
    crimson: { tint: '#ffd6dc', shade: 0.58, grad: 0.34, sideTint: '#6a5680', warmRim: 0.84, rimColor: '#ff6678', gain: 1.05, envMix: 0.74, spec: 0.28, faceLock: 0.45 },
  };
  const p = typeof preset === 'string' ? (PSET[preset] || PSET.day) : Object.assign({}, PSET.day, preset);
  CHAR_LIGHT.uCharTint.value.set(p.tint);
  CHAR_LIGHT.uCharShade.value = p.shade;
  CHAR_LIGHT.uCharGrad.value = p.grad;
  CHAR_LIGHT.uSideTint.value.set(p.sideTint);
  CHAR_LIGHT.uWarmRim.value = p.warmRim;
  CHAR_LIGHT.uRimColor.value.set(p.rimColor || '#ffe8b8');
  CHAR_LIGHT.uCharGain.value = p.gain;
  CHAR_LIGHT.uEnvMix.value = p.envMix ?? 0.58;
  CHAR_LIGHT.uSpecPow.value = p.spec ?? 0.26;
  CHAR_LIGHT.uFaceLock.value = p.faceLock ?? 1.0;
}

export function cardShade(mat, normTex = null) {
  mat.emissive.set(0x000000); mat.emissiveIntensity = 0; mat.emissiveMap = null;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, CHAR_LIGHT);
    sh.uniforms.uSilNorm = { value: normTex };
    sh.uniforms.uUseSilNorm = { value: normTex ? 1.0 : 0.0 };
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform vec3 uCharTint; uniform float uCharShade; uniform float uCharGrad; uniform vec3 uSideTint; uniform float uWarmRim; uniform vec3 uRimColor; uniform float uCharGain; uniform float uEnvMix; uniform float uSpecPow; uniform float uFaceLock;
uniform sampler2D uSilNorm; uniform float uUseSilNorm;`)
      .replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;', `
// 1. Trường ánh sáng 3D thực tế + bảo vệ mặt trắng tinh  
vec3 realTotal = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
float maxC = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
float minC = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
float inkMask = smoothstep(0.14, 0.28, maxC);
float isHead = smoothstep(0.515, 0.560, vMapUv.y);
// Nhận diện vùng da mặt trắng sáng (sRGB ~0.95 -> linear > 0.52, độ bão hòa thấp)
float whiteFace = isHead * smoothstep(0.46, 0.72, maxC) * (1.0 - smoothstep(0.14, 0.30, (maxC - minC) / max(maxC, 0.001))) * uFaceLock;

vec3 safeDiff = max(diffuseColor.rgb, vec3(0.05));
vec3 envIrr   = realTotal / safeDiff;
vec3 envTone  = envIrr / (vec3(0.42) + envIrr * 0.58);
envTone       = max(envTone, vec3(0.32) * uCharTint);
float effEnvMix = mix(uEnvMix, uEnvMix * 0.22, whiteFace); // Mặt trắng ban ngày chỉ ăn tối đa ~14% tối nền -> luôn sáng sạch bật khối!
vec3 baseLight = mix(uCharTint * 0.98, envTone * mix(vec3(1.0), uCharTint, 0.45) * 1.14, effEnvMix);
vec3 outgoingLight = diffuseColor.rgb * baseLight * uCharGain;

// 2. Pháp tuyến 3D từ Silhouette Normal Map thật (khớp mọi dáng cúi/ngồi/mũ/đạo cụ!)
#if NUM_DIR_LIGHTS > 0
{
  vec3 L = normalize(directionalLights[0].direction);
  vec3 sunC = clamp(directionalLights[0].color / max(max(directionalLights[0].color.r, max(directionalLights[0].color.g, directionalLights[0].color.b)), 0.001), 0.55, 1.28);

  vec3 Nv;
  if (uUseSilNorm > 0.5) {
    Nv = normalize(texture2D(uSilNorm, vMapUv).xyz * 2.0 - 1.0);
  } else {
    vec2 hd = vec2((vMapUv.x - 0.50) / 0.175, (vMapUv.y - 0.667) / 0.130);
    Nv = normalize(vec3(clamp(hd.x, -0.96, 0.96), clamp(hd.y, -0.96, 0.96), sqrt(max(0.06, 1.0 - min(dot(hd, hd), 0.94)))));
  }

  float ndl = dot(Nv, L);
  float litCel  = smoothstep(-0.36, -0.02, ndl);
  float litSoft = smoothstep(-0.55, 0.42, ndl);
  float lit     = mix(litSoft, litCel, 0.62);

  // Rút gọn độ tối trên mặt trắng (vì character.js đã vẽ sẵn vầng tím lilac 20% tinh tế!)
  vec3 shadowCol = mix(uSideTint * (1.0 - uCharGrad * 0.72), vec3(0.92, 0.90, 0.96), whiteFace * 0.78);
  vec3 litCol    = mix(vec3(1.04), sunC * 1.10, mix(0.42, 0.16, whiteFace));
  vec3 shadeMul  = mix(shadowCol, litCol, lit);
  outgoingLight *= mix(vec3(1.0), shadeMul, inkMask);

  // Gloss chuẩn flatshade.py: nâng từ CHÍNH MÀU GỐC của pixel (diffuseColor.rgb), TUYỆT ĐỐI không phết trắng lên nét mực đen!
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  float specRaw  = pow(max(dot(Nv, H), 0.0), 16.0);
  float specBand = smoothstep(0.45, 0.72, specRaw) * litCel;
  float torsoMask = smoothstep(0.16, 0.24, vMapUv.y);
  outgoingLight += diffuseColor.rgb * sunC * (specBand * uSpecPow * inkMask * torsoMask * mix(1.0, 0.35, whiteFace));

  // Viền sáng ngược nắng (Backlit Rim) mảnh sắc dọc mép đón sáng
  #ifdef USE_MAP
  if (uWarmRim > 0.01) {
    vec2 d2 = L.xy / max(length(L.xy), 0.001);
    vec2 duv = 2.1 * (d2.x * dFdx(vMapUv) + d2.y * dFdy(vMapUv));
    float isEdge = step(texture2D(map, vMapUv + duv).a, 0.5);
    float fresnelRim = pow(clamp(1.0 - Nv.z, 0.0, 1.0), 2.8) * smoothstep(0.10, 0.58, ndl);
    float rimMask = max(isEdge * 0.80, fresnelRim * 0.32) * inkMask * torsoMask;
    outgoingLight += uRimColor * (uWarmRim * rimMask * 0.48);
  }
  #endif
}
#endif
`);
  };
  mat.customProgramCacheKey = () => `cardShade_v7_${normTex ? 'sil' : 'ana'}`;
  return mat;
}

// DPX: số điểm ảnh cho một đường kính đầu. UNIT: đường kính đầu tính bằng mét.
export const DPX = 260, UNIT = .5;
const _contactShadowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  gr.addColorStop(0, 'rgba(22,18,34,0.44)'); gr.addColorStop(0.55, 'rgba(22,18,34,0.18)'); gr.addColorStop(1, 'rgba(22,18,34,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();

// Tấm giấy rộng 3,4 D, cao 4,4 D, mặt đất cách mép dưới 0,14 D. v9.js và khớp V14 tính toạ độ theo đúng khổ này.
const KHO = {rong: 3.4, cao: 4.4, dat: .14};
export function makeChar(spec, parent, opt = {}) {
  const giay = document.createElement('canvas');
  giay.width = Math.round(DPX * KHO.rong); giay.height = Math.round(DPX * KHO.cao);
  const g = giay.getContext('2d'), khoCao = giay.height, chan = {x: giay.width / 2, y: khoCao - DPX * KHO.dat};
  const tex = Object.assign(new THREE.CanvasTexture(giay), {colorSpace: THREE.SRGBColorSpace, anisotropy: 8});
  // Canvas normal map 1/4 độ phân giải (cập nhật <1.2ms mỗi khi đổi pose!)
  const nc = document.createElement('canvas'); nc.width = Math.round(giay.width / 4); nc.height = Math.round(giay.height / 4);
  const normTex = new THREE.CanvasTexture(nc); normTex.minFilter = THREE.LinearFilter; normTex.magFilter = THREE.LinearFilter;
  const met = UNIT / DPX, geo = new THREE.PlaneGeometry(giay.width * met, giay.height * met);
  geo.translate(0, (chan.y - giay.height / 2) * met, 0); // đưa gốc tấm về mặt đất
  const mat = new THREE.MeshLambertMaterial({ color: opt.color ?? '#ffffff', map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
  if (opt.cardShade !== false) cardShade(mat, normTex);
  else { mat.emissiveMap = tex; mat.emissive = new THREE.Color('#fff'); mat.emissiveIntensity = opt.emissiveIntensity ?? 0.08; }

  const depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = false; // Đã giao việc sinh bóng cho shadowTwin quay về mặt trời (không bao giờ bị bóng dẹt như lưỡi dao!)
  mesh.receiveShadow = opt.receiveShadow !== false;
  mesh.customDepthMaterial = depthMat;
  setNoInk(mesh); parent.add(mesh); mesh.userData.billboard = true;

  // Tấm sinh bóng riêng quay thẳng về mặt trời
  // three chép map và alphaTest của vật liệu chính đè lên customDepthMaterial khi vẽ bóng. Thiếu hai trường này bóng thành ô chữ nhật.
  const twinMat = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
  const shadowTwin = new THREE.Mesh(geo, twinMat);
  shadowTwin.castShadow = opt.castShadow !== false;
  shadowTwin.receiveShadow = false;
  shadowTwin.customDepthMaterial = depthMat;
  // Vai đổi ảnh giữa chừng thì bóng theo ảnh đang dùng.
  shadowTwin.onBeforeShadow = (r, o, cam, lightCam, geometry, depth) => { depth.map = mesh.material.map; };
  setNoInk(shadowTwin);
  parent.add(shadowTwin);
  shadowTwin.userData.shadowTwin = true;

  const blob = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.34), new THREE.MeshBasicMaterial({ map: _contactShadowTex, transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.visible = false; setNoInk(blob);
  if (opt.contactShadow !== false) parent.add(blob);

  const lightCard = (opt.lighting ?? opt.lightingV8)?.card(mesh, { twin: true });
  let daVe;
  return { mesh, shadowTwin, blob, spec, draw(st) {
    if (lightCard && st) lightCard(st.lightV8 || {});
    mesh.visible = !!st && st.visible !== false;
    shadowTwin.visible = mesh.visible && opt.castShadow !== false && st.castShadow !== false;
    blob.visible = mesh.visible && opt.contactShadow !== false && st.contactShadow !== false;
    if (!mesh.visible) return;
    mesh.position.set(st.x, st.y ?? 0, st.z);
    shadowTwin.position.set(st.x, st.y || 0, st.z);
    if (blob.visible) blob.position.set(st.x, (st.groundY ?? 0) + 0.008, st.z);
    // Dáng y như lần trước thì giữ ảnh cũ.
    const dang = JSON.stringify({e: st.expr, p: st.pose, a: st.anim, f: st.foot, k: st.propKey, l: st.flip, b: st.back});
    if (dang === daVe) return;
    daVe = dang;
    // Tủ đồ có thể đặt sẵn tỉ lệ trên tấm này để vẽ nét hơn, nên không được đặt lại phép biến đổi.
    g.save();
    g.clearRect(0, 0, 2 * chan.x, khoCao);
    if (st.flip) { g.translate(2 * chan.x, 0); g.scale(-1, 1); }
    const {expr, pose, anim, foot, prop, noSpecProp, back} = st;
    (st.draw14 || window.StickKit.drawCharacter)(g, spec, {...chan, D: DPX, shadow: false, expr, pose, anim, foot, prop, noSpecProp, back});
    g.restore();
    tex.needsUpdate = true;
    if (opt.cardShade !== false) updateSilhouetteNormal(giay, nc, normTex);
  }};
}

/** Lip-sync thật theo nguyên âm/phụ âm từ moc-chu.json (chỉ bật trong khoảng thoại nhân vật `spans = [[t0, t1], ...]`, tuân thủ P151!). */
export function lipsyncAt(words, spans, t, vietnamese = false) {
  if (!words || !spans || !spans.length) return null;
  let inSpan = false;
  for (const [a, b] of spans) if (t >= a - 0.04 && t <= b + 0.06) { inSpan = true; break; }
  if (!inSpan) return null;
  let wd = null;
  for (let i = 0; i < words.length; i++) {
    if (t >= words[i].s - 0.02 && t <= words[i].e + 0.03) { wd = words[i]; break; }
  }
  if (!wd) return { mouth: 'flat', nod: 0 };
  const raw = (wd.w || '').toLowerCase();
  const clean = (vietnamese ? raw.normalize('NFD').replace(/đ/g,'d') : raw).replace(/[^a-z]/g, '');
  const dur = Math.max(0.06, wd.e - wd.s);
  const u = clamp((t - wd.s) / dur);
  const vowels = clean.match(/[aeiouy]+/g) || ['a'];
  const si = Math.min(vowels.length - 1, Math.floor(u * vowels.length));
  const su = (u * vowels.length) - si;
  const v = vowels[si][0];
  let mouth = 'open';
  if (su < 0.18 && /^[mbp]/.test(clean)) mouth = 'flat';
  else if (su < 0.18 && /^[fv]/.test(clean)) mouth = 'teeth';
  else if (su > 0.84) mouth = 'small';
  else if (v === 'a') mouth = 'wideopen';
  else if (v === 'o' || v === 'u') mouth = 'o';
  else if (v === 'e' || v === 'i' || v === 'y') mouth = 'open';
  const nod = Math.sin(su * Math.PI) * 0.024;
  return { mouth, nod };
}
export const GRADES = {
  day:    { lift: [0.008, 0.006, 0.014], gain: [1.04, 1.02, 1.00], sat: [0.98, 1.08, 1.06], vig: 0.10 },
  golden: { lift: [0.006, 0.000, 0.018], gain: [1.08, 1.01, 0.92], sat: [0.98, 1.12, 1.14], vig: 0.16 },
  night:  { lift: [0.002, 0.008, 0.024], gain: [0.96, 1.00, 1.08], sat: [1.02, 1.12, 1.12], vig: 0.20 },
  crimson:{ lift: [0.012, 0.002, 0.016], gain: [1.06, 0.96, 0.98], sat: [1.00, 1.12, 1.10], vig: 0.22 },
};

export function makePost(renderer, scene, cam, opt = {}) {
  const W = renderer.domElement.width, H = renderer.domElement.height;
  cam.layers.enable(NOINK);
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: opt.samples ?? 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.setSize(W, H);
  const veCanh = new RenderPass(scene, cam);
  composer.addPass(veCanh);
  if (opt.ssao === true) {
    const ssao = new SSAOPass(scene, cam, W, H, opt.ssaoSamples ?? 32);
    ssao.kernelRadius = opt.ssaoRadius ?? 0.55; ssao.minDistance = opt.ssaoMin ?? 0.003; ssao.maxDistance = opt.ssaoMax ?? 0.085;
    composer.addPass(ssao);
    if (opt.aoScale) {
      ssao.setSize(Math.round(W * opt.aoScale), Math.round(H * opt.aoScale));
      // Tấm tự sáng (trời ngoài cửa sổ, màn hình, biển chữ) được actorNormals ghi độ đục 0 vào lớp pháp tuyến: không nhận bóng khe.
      const sky = 'depth == 1.0';
      if (!ssao.ssaoMaterial.fragmentShader.includes(sky)) throw Error('SSAO đã đổi, xem lại chỗ bỏ bóng khe cho tấm tự sáng');
      ssao.ssaoMaterial.fragmentShader = ssao.ssaoMaterial.fragmentShader.replace(sky, sky + ' || texture2D( tNormal, vUv ).a < 0.5');
      // Cards and shadow twins would otherwise occlude the entire rectangle. Tấm bị ẩn ở đây phải được actorNormals (v10.js) vẽ lại đúng nét,
      // nếu không bóng khe của đồ vật phía sau in lên tấm.
      const original = ssao.overrideVisibility.bind(ssao);
      ssao.overrideVisibility = () => {
        original();
        scene.traverseVisible(o => {
          if (o.isMesh && (o.material?.transparent || o.material?.alphaTest > 0 ||
              o.material?.colorWrite === false || o.userData.skipAO)) o.visible = false;
        });
      };
      const render = ssao.render.bind(ssao);
      ssao.render = (...args) => {
        ssao.ssaoMaterial.uniforms.cameraProjectionMatrix.value.copy(cam.projectionMatrix);
        ssao.ssaoMaterial.uniforms.cameraInverseProjectionMatrix.value.copy(cam.projectionMatrixInverse);
        return render(...args);
      };
    }
  }
  // QUY TẮC (88-93% Deep Focus): TẮT BokehPass mặc định để giữ độ sắc nét gấp 5x! Chỉ bật khi opt.dof === true!
  let bokeh = null;
  if (opt.dof === true) {
    bokeh = new BokehPass(scene, cam, { focus: 4, aperture: opt.aperture ?? 0.0018, maxblur: opt.maxblur ?? 0.004 });
    composer.addPass(bokeh);
  }
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), opt.bloom ?? 0.18, 0.45, opt.bloomThreshold ?? 1.25));
  composer.addPass(new OutputPass());
  const g0 = GRADES[opt.grade || 'day'] || GRADES.day;
  const grade = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null }, tMix: { value: null }, uMix: { value: 0 },
      flash: { value: 0 }, fade: { value: 0 },
      uLift: { value: new THREE.Vector3(...g0.lift) },
      uGain: { value: new THREE.Vector3(...g0.gain) },
      uSat:  { value: new THREE.Vector3(...g0.sat) },
      uVig:  { value: g0.vig },
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse, tMix; uniform float uMix, flash, fade, uVig; uniform vec3 uLift, uGain, uSat; varying vec2 vUv;
      void main(){
        vec4 t = texture2D(tDiffuse, vUv);
        vec3 c = clamp(t.rgb * uGain + uLift * (1.0 - t.rgb), 0.0, 1.0);
        float y = dot(c, vec3(0.2126, 0.7152, 0.0722));
        float wS = 1.0 - smoothstep(0.0, 0.52, y);
        float wH = smoothstep(0.48, 1.0, y);
        float wM = 1.0 - wS - wH;
        float s = uSat.y * wM + uSat.x * wS + uSat.z * wH;
        c = clamp(vec3(y) + s * (c - vec3(y)), 0.0, 1.0);
        vec2 d = vUv - 0.5;
        float v = smoothstep(0.92, 0.30, length(d * vec2(1.0, 0.76)));
        c *= mix(1.0 - uVig, 1.0, v);
        c = mix(c, vec3(1.0, 0.97, 0.9), flash);
        c = mix(c, vec3(0.02, 0.025, 0.045), clamp(fade, 0.0, 1.0));
        if (uMix > 0.001) {
          vec3 prev = texture2D(tMix, vUv).rgb;
          c = mix(c, prev, clamp(uMix, 0.0, 1.0));
        }
        gl_FragColor = vec4(c, t.a);
      }`,
  });
  composer.addPass(grade);

  // Bộ đệm phụ cho Moving Cross-Dissolve 2 thế giới (P037–P041: 0% fade đen, 6–8f hòa mờ thẳng khi cả 2 camera đều đang trôi!)
  const dissolveRT = new THREE.WebGLRenderTarget(W, H, { type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const copyMat = new THREE.ShaderMaterial({
    uniforms: { tIn: { value: null } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }',
    fragmentShader: 'uniform sampler2D tIn; varying vec2 vUv; void main(){ gl_FragColor=texture2D(tIn, vUv); }',
    depthTest: false, depthWrite: false,
  });
  const copyQuad = new FullScreenQuad(copyMat);

  return {
    look13(palette) {
      const u=grade.uniforms;
      const [lift,gain,sat,vig]=({
        blue:[[.004,.013,.032],[.983,1.022,1.048],[.97,1.09,.94],.27],
        gold:[[.009,.014,.031],[1.055,1.015,.98],[.91,1.08,.95],.32],
        amber:[[.005,.013,.022],[1.049,1.018,.992],[.97,1.09,.93],.26],
        natural:[[.002,.007,.013],[1.012,1.016,1.015],[.96,1.04,1],.17]
      })[palette];
      u.uLift.value.set(...lift);u.uGain.value.set(...gain);u.uSat.value.set(...sat);u.uVig.value=vig;
    },
    setGrade(name) {
      const g = GRADES[name] || GRADES.day;
      grade.uniforms.uLift.value.set(...g.lift); grade.uniforms.uGain.value.set(...g.gain);
      grade.uniforms.uSat.value.set(...g.sat); grade.uniforms.uVig.value = g.vig;
    },
    render(focusDist = 5, flash = 0, fade = 0) {
      if (bokeh) bokeh.uniforms.focus.value = focusDist;
      grade.uniforms.uMix.value = 0; grade.uniforms.flash.value = flash; grade.uniforms.fade.value = fade;
      composer.renderToScreen = true;
      grade.renderToScreen = true;
      composer.render();
    },
    /** Moving Cross-Dissolve thật: render đầy đủ InkPass + Bloom + OutputPass (sRGB) + Grade cho CẢ HAI cảnh A & B rồi hòa tuyến tính (alpha = 0 -> A, 1 -> B). */
    renderDissolve(setupA, setupB, alpha, focusDist = 5, flash = 0) {
      const a = clamp(alpha);
      if (a <= 0.001) { setupA(); this.render(focusDist, flash, 0); return; }
      if (a >= 0.999) { setupB(); this.render(focusDist, flash, 0); return; }
      // 1. Render cảnh A (đang rời đi) vào composer.readBuffer (PHẢI đặt composer.renderToScreen = false để GradePass ghi ra RT thay vì màn hình!) -> sao sang dissolveRT
      setupA();
      if (bokeh) bokeh.uniforms.focus.value = focusDist;
      grade.uniforms.uMix.value = 0; grade.uniforms.flash.value = 0; grade.uniforms.fade.value = 0;
      composer.renderToScreen = false;
      grade.renderToScreen = false;
      composer.render();
      copyMat.uniforms.tIn.value = composer.readBuffer.texture;
      renderer.setRenderTarget(dissolveRT);
      copyQuad.render(renderer);
      renderer.setRenderTarget(null);
      // 2. Render cảnh B (đang tiến vào) ra màn hình và trộn trực tiếp với dissolveRT (đã qua OutputPass + Grade cùng không gian sRGB!) theo tỷ lệ (1 - a)!
      setupB();
      if (bokeh) bokeh.uniforms.focus.value = focusDist;
      grade.uniforms.tMix.value = dissolveRT.texture;
      grade.uniforms.uMix.value = 1.0 - a;
      grade.uniforms.flash.value = flash;
      grade.uniforms.fade.value = 0;
      composer.renderToScreen = true;
      grade.renderToScreen = true;
      composer.render();
      grade.uniforms.uMix.value = 0;
    },
  };
}

/** Xoay nhân vật hướng camera + tự động xoay tấm sinh bóng Shadow-Only Twin quay thẳng về mặt trời đang bật! */
export function faceCamera(scene, cam, sunPos = null) {
  const wp = new THREE.Vector3(), sp = new THREE.Vector3();
  let hasSun = false;
  if (sunPos) { sp.copy(sunPos); hasSun = true; }
  else {
    scene.traverseVisible(o => {
      if (!hasSun && o.isDirectionalLight && o.castShadow && o.intensity > 0.05) { o.getWorldPosition(sp); hasSun = true; }
    });
  }
  scene.traverseVisible(o => {
    if (o.userData.billboard) { o.getWorldPosition(wp); o.rotation.y = Math.atan2(cam.position.x - wp.x, cam.position.z - wp.z); }
    else if (o.userData.shadowTwin) {
      o.getWorldPosition(wp);
      if (hasSun) o.rotation.y = Math.atan2(sp.x - wp.x, sp.z - wp.z);
      else o.rotation.y = Math.atan2(cam.position.x - wp.x, cam.position.z - wp.z);
    }
  });
}


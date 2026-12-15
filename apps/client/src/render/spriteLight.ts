import * as THREE from 'three';
import type { Light } from './daylight.ts';
import type { Lamp } from './atmosphere.ts';

/**
 * HDP R1 — sprite nhận ánh sáng kiểu HD-2D (Octopath).
 *
 * Sprite pixel vẫn là MeshBasicMaterial (giữ đúng màu vẽ, NearestFilter), nhưng được vá shader để:
 *  - đứng trong vệt nắng thì sáng ấm, đứng trong bóng cây/nhà thì tối và ngả lạnh — đọc cùng lớp `lightmask` của mặt đất
 *    tại vị trí chân sprite, nên nhân vật và nền luôn cùng một ánh sáng;
 *  - một bên thân sáng hơn theo hướng nắng (khối), và viền sáng mảnh ở mép quay về phía nắng (rim);
 *  - đứng gần đèn lồng/lò lửa thì ửng màu đèn (mạnh khi đêm và trong nhà).
 * Mọi giá trị là uniform dùng chung (một cảnh tại một thời điểm), nên đổi giờ/đổi map không phải dựng lại material.
 * Mức Thấp tắt (`enabled = 0`): sprite vẽ đúng màu gốc như trước.
 */

const MAX_LAMPS = 8;

const shared = {
  uSL_On: { value: 1 },
  uSL_Mask: { value: null as THREE.Texture | null },
  uSL_MaskOn: { value: 0 },
  uSL_MaskSize: { value: new THREE.Vector2(1, 1) },
  uSL_MaskBase: { value: 0.7 },
  uSL_SunTint: { value: new THREE.Color(1.05, 1.02, 0.95) },
  uSL_ShadeTint: { value: new THREE.Color(0.8, 0.84, 0.97) },
  uSL_Flat: { value: 0.93 },
  uSL_SunDir: { value: new THREE.Vector2(-0.9, 0.4) },
  uSL_Day: { value: 1 },
  uSL_Lamps: { value: Array.from({ length: MAX_LAMPS }, () => new THREE.Vector4(0, 0, 1, 0)) },
  uSL_LampColor: { value: Array.from({ length: MAX_LAMPS }, () => new THREE.Color(1, 0.7, 0.4)) },
  uSL_LampCount: { value: 0 },
  uSL_LampLit: { value: 0 },
};

/** Lượng khối/viền riêng của từng loại sprite: nhân vật/linh thú rõ, nhà cửa/cây lớn nhẹ. */
export interface SpriteLightKind {
  side: number;
  rim: number;
  /** Mức ăn theo vệt nắng/bóng (1 = như nhân vật; vật trang trí nhẹ hơn để cảnh không xỉn). */
  amount: number;
}
export const LIGHT_ACTOR: SpriteLightKind = { side: 1, rim: 1, amount: 1 };
export const LIGHT_PROP: SpriteLightKind = { side: 0.35, rim: 0.35, amount: 0.55 };

const PARS = /* glsl */ `
uniform float uSL_On;
uniform sampler2D uSL_Mask;
uniform float uSL_MaskOn;
uniform vec2 uSL_MaskSize;
uniform float uSL_MaskBase;
uniform vec3 uSL_SunTint;
uniform vec3 uSL_ShadeTint;
uniform float uSL_Flat;
uniform vec2 uSL_SunDir;
uniform float uSL_Day;
uniform vec4 uSL_Lamps[${MAX_LAMPS}];
uniform vec3 uSL_LampColor[${MAX_LAMPS}];
uniform int uSL_LampCount;
uniform float uSL_LampLit;
uniform vec3 uSL_Kind;
varying vec3 vSL_Foot;
varying vec3 vSL_World;

vec3 spriteLit(vec3 c) {
  if (uSL_On < 0.5) return c;
  // 1) Vệt nắng/bóng tại chân: lớp nhân của mặt đất có nền tối (base) và vệt sáng (≈1).
  float sun = 1.0;
  if (uSL_MaskOn > 0.5) {
    vec3 m = texture2D(uSL_Mask, vec2(vSL_Foot.x / uSL_MaskSize.x, 1.0 - vSL_Foot.z / uSL_MaskSize.y)).rgb;
    float l = dot(m, vec3(0.299, 0.587, 0.114));
    // Texture lớp nhân là sRGB → so trong không gian tuyến tính.
    float b = pow(uSL_MaskBase, 2.2);
    sun = smoothstep(b + 0.02, b + (1.0 - b) * 0.55, l);
  } else {
    sun = uSL_Flat;
  }
  vec3 light = mix(vec3(1.0), mix(uSL_ShadeTint, uSL_SunTint, sun), uSL_Kind.z);
  // 2) Khối: nửa thân quay về phía nắng sáng hơn, nửa kia tối hơn (mạnh hơn khi đứng trong nắng).
  // Theo toạ độ thế giới (không theo uv) để ảnh lật trái/phải vẫn sáng đúng phía.
  float side = clamp((vSL_World.x - vSL_Foot.x) * 0.7, -0.5, 0.5) * sign(uSL_SunDir.x);
  light *= 1.0 + side * 0.3 * uSL_Kind.x * (0.45 + 0.55 * sun) * uSL_Day;
  // 3) Đèn gần chân (đèn lồng, lò lửa): ửng màu đèn, rơi về 0 ở mép bán kính.
  vec3 lamp = vec3(0.0);
  for (int i = 0; i < ${MAX_LAMPS}; i++) {
    if (i >= uSL_LampCount) break;
    vec4 L = uSL_Lamps[i];
    float d = distance(vSL_Foot.xz, L.xy) / L.z;
    float k = clamp(1.0 - d, 0.0, 1.0);
    lamp += uSL_LampColor[i] * k * k * L.w;
  }
  light += lamp * uSL_LampLit;
  return c * light;
}

// Viền sáng mảnh ở mép quay về phía nắng: điểm đang vẽ còn đặc nhưng điểm lệch về phía nắng 2 texel đã trong suốt.
vec3 spriteRim(vec3 c, sampler2D tex, vec2 uv) {
  if (uSL_On < 0.5 || uSL_Kind.y <= 0.0) return c;
  vec2 texel = 2.0 / vec2(textureSize(tex, 0));
  // Hướng về phía nắng trên màn hình, đổi sang hướng trong uv (uv có thể bị lật khi sprite quay trái).
  float flip = dFdx(uv.x) < 0.0 ? -1.0 : 1.0;
  vec2 dir = normalize(vec2(sign(uSL_SunDir.x) * flip, 0.75));
  float a = texture2D(tex, uv + dir * texel).a;
  float edge = step(a, 0.35);
  return c + vec3(1.0, 0.86, 0.62) * edge * 0.2 * uSL_Kind.y * uSL_Day;
}
`;

/** Vá MeshBasicMaterial của sprite (gốc mesh ở chân/pivot). Gọi một lần khi tạo material. */
export function litSprite<M extends THREE.MeshBasicMaterial>(mat: M, kind: SpriteLightKind = LIGHT_ACTOR): M {
  const kindU = { value: new THREE.Vector3(kind.side, kind.rim, kind.amount) };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, shared, { uSL_Kind: kindU });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSL_Foot;\nvarying vec3 vSL_World;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vSL_Foot = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        vSL_World = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${PARS}`)
      .replace(
        'vec3 outgoingLight = reflectedLight.indirectDiffuse;',
        `vec3 outgoingLight = spriteLit(reflectedLight.indirectDiffuse);
        #ifdef USE_MAP
          outgoingLight = spriteRim(outgoingLight, map, vMapUv);
        #endif`,
      );
  };
  // Ảnh lật (scale.x < 0) vẫn dùng chung chương trình; khoá cache theo loại vá.
  mat.customProgramCacheKey = () => 'hdp-sprite-light-v1';
  mat.userData.spriteLight = kindU;
  return mat;
}

/** Bật/tắt theo mức đồ họa (Thấp = tắt, giữ màu gốc). */
export function setSpriteLightEnabled(on: boolean): void {
  shared.uSL_On.value = on ? 1 : 0;
}

/** Lớp nhân sáng/tối của mặt đất (lightmask) để sprite đọc tại chân. null = không có (dùng mức phẳng). */
export function setSpriteLightMask(tex: THREE.Texture | null, W: number, H: number, baseLuma: number): void {
  shared.uSL_Mask.value = tex;
  shared.uSL_MaskOn.value = tex ? 1 : 0;
  shared.uSL_MaskSize.value.set(W, H);
  shared.uSL_MaskBase.value = baseLuma;
}

/** Đèn điểm của map (tối đa 8, ưu tiên đèn lớn). */
export function setSpriteLamps(lamps: Lamp[]): void {
  const list = [...lamps].sort((a, b) => (b.size ?? 2) - (a.size ?? 2)).slice(0, MAX_LAMPS);
  shared.uSL_LampCount.value = list.length;
  list.forEach((l, i) => {
    shared.uSL_Lamps.value[i]!.set(l.x, l.z, Math.max(1.2, (l.size ?? 2) * 1.15), 0.55);
    shared.uSL_LampColor.value[i]!.set(l.color ?? 0xffb060);
  });
}

/** Tông nắng/bóng theo chủ đề map và giờ trong ngày; `sunDx` lấy từ `sunFor` (hướng bóng đổ). */
export function setSpriteLightTone(theme: string, l: Light, indoor: boolean, sunDx: number, sunDz: number): void {
  const T = TONES[theme] ?? TONES.forest!;
  const night = indoor ? 0 : l.night;
  // Đêm: nắng tắt dần → cả hai tông về lạnh, chỉ còn đèn.
  shared.uSL_SunTint.value.setRGB(...lerp3(T.sun, T.shade, night * 0.8));
  shared.uSL_ShadeTint.value.setRGB(...lerp3(T.shade, [T.shade[0] * 0.92, T.shade[1] * 0.94, T.shade[2]], night));
  shared.uSL_Flat.value = T.flat;
  // Style bible: nguồn sáng chính luôn ở trên-trái-phía trước (kể cả giữa trưa), giờ trong ngày chỉ đổi độ dài bóng/màu.
  void sunDx;
  void sunDz;
  shared.uSL_SunDir.value.set(-0.85, 0.55);
  shared.uSL_Day.value = indoor ? 0.6 : 1 - night * 0.85;
  shared.uSL_LampLit.value = indoor ? 0.75 : 0.15 + night * 0.85;
}

type V3 = [number, number, number];
const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** sun = tông khi đứng trong vệt nắng, shade = trong bóng; flat = mức dùng khi map không có lớp vệt sáng. */
const TONES: Record<string, { sun: V3; shade: V3; flat: number }> = {
  forest: { sun: [1.14, 1.07, 0.93], shade: [0.68, 0.76, 0.9], flat: 0.75 },
  deep_forest: { sun: [1.04, 1.08, 0.96], shade: [0.62, 0.7, 0.86], flat: 0.6 },
  city: { sun: [1.12, 1.05, 0.94], shade: [0.76, 0.8, 0.95], flat: 0.85 },
  arena: { sun: [1.12, 1.05, 0.94], shade: [0.76, 0.8, 0.95], flat: 0.85 },
  hall: { sun: [1.06, 1.03, 0.97], shade: [0.84, 0.85, 0.96], flat: 0.85 },
  room: { sun: [1.02, 0.97, 0.9], shade: [0.84, 0.82, 0.86], flat: 0.7 },
};

/* ───────────────────────── HDP R2 — bóng đổ theo hình sprite ───────────────────────── */

const shadowU = {
  uSH_Dir: { value: new THREE.Vector2(0.9, -0.4) },
  uSH_Len: { value: 0.55 },
  uSH_Alpha: { value: 0.42 },
  // Rất tối, hơi ngả xanh tím: luôn làm tối nền bên dưới (không phát sáng trên cỏ tối).
  uSH_Color: { value: new THREE.Color(0.012, 0.014, 0.04) },
};

/**
 * Bóng đổ kiểu Octopath ở mức Thấp/Trung bình (mức Cao đã có shadow map thật): chính hình sprite, nằm rạp xuống đất,
 * kéo dài theo hướng ngược nắng (dài khi sáng sớm/chiều muộn), màu xanh tím nhạt thay vì đen. Dùng chung texture với
 * sprite nên tự chạy theo khung hình động và lật trái/phải theo sprite cha.
 */
export function silhouetteShadow(sprite: THREE.Mesh): THREE.Mesh {
  const src = sprite.material as THREE.MeshBasicMaterial;
  const mat = new THREE.MeshBasicMaterial({ map: src.map, transparent: true, depthWrite: false, alphaTest: 0.35 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, shadowU);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec2 uSH_Dir;\nuniform float uSH_Len;')
      .replace(
        '#include <project_vertex>',
        `vec3 foot = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        float flipS = sign(modelMatrix[0][0]);
        float hgt = max(position.y, 0.0);
        vec3 w = vec3(foot.x + position.x * flipS + uSH_Dir.x * hgt * uSH_Len, 0.022, foot.z + uSH_Dir.y * hgt * uSH_Len - min(position.y, 0.0) * 0.4);
        vec4 mvPosition = viewMatrix * vec4(w, 1.0);
        gl_Position = projectionMatrix * mvPosition;`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uSH_Color;\nuniform float uSH_Alpha;')
      .replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\ndiffuseColor = vec4(uSH_Color, uSH_Alpha);');
  };
  mat.customProgramCacheKey = () => 'hdp-sil-shadow-v1';
  const m = new THREE.Mesh(sprite.geometry, mat);
  m.renderOrder = 1;
  m.frustumCulled = false;
  // Đổi dải khung (đứng ↔ chạy) thì bóng đổi theo.
  m.onBeforeRender = () => {
    const cur = (sprite.material as THREE.MeshBasicMaterial).map;
    if (mat.map !== cur) {
      mat.map = cur;
      mat.needsUpdate = true;
    }
  };
  sprite.add(m);
  return m;
}

/** Hướng/độ dài/độ đậm bóng theo giờ (`sunFor`): dx,dz là hướng bóng trên mặt đất. */
let silOn = true;
/** Mức Cao dùng shadow map thật: tắt bóng hình để không đổ hai lần. */
export function setSilhouetteShadowOn(on: boolean): void {
  silOn = on;
  if (!on) shadowU.uSH_Alpha.value = 0;
}

export function setShadowSun(dx: number, dz: number, stretch: number, alpha: number, indoor: boolean): void {
  if (!silOn) {
    shadowU.uSH_Alpha.value = 0;
    return;
  }
  if (indoor) {
    shadowU.uSH_Dir.value.set(0.35, -0.5);
    shadowU.uSH_Len.value = 0.28;
    shadowU.uSH_Alpha.value = 0.3;
    return;
  }
  // Nắng từ trên-trái-trước (style bible) → bóng đổ về phía sau-phải, không che người đứng trước mặt.
  void dx;
  void dz;
  shadowU.uSH_Dir.value.set(0.78, -0.62).normalize();
  shadowU.uSH_Len.value = 0.38 + 0.32 * stretch;
  shadowU.uSH_Alpha.value = Math.max(0.12, alpha * 0.75);
}

if (import.meta.env?.DEV && typeof window !== 'undefined') (window as unknown as { __hdpLight?: unknown }).__hdpLight = { shared, shadowU };

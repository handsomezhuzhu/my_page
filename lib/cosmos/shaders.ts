import { homeLinks } from "../home-links"
import { FEATURE_SHAPES } from "./feature-shapes"

// 窄屏放大紧凑的造型，书页与波形需要保留两端的留白。
const featureCases = homeLinks.map(({ shape }, i) => {
  const scale = shape === "book" || shape === "pulse" ? "" : "p *= portraitScale;"
  return `else if (index < ${i + 2}.5) { ${shape}(p, col, br); ${scale} }`
}).join("\n  ")

/**
 * 全部形态运算都在顶点着色器里完成：CPU 每帧只上传十几个 uniform，
 * 粒子数从旧方案的 ~2.7 万（CPU 光栅）提升到 20 万级，且帧时间几乎与滚动/形变无关。
 */

export const PARTICLE_VERT = /* glsl */ `
precision highp float;

attribute vec4 aG;
attribute vec4 aD;
attribute vec4 aP;
attribute vec4 aS;

uniform float uTime;
uniform float uProg;
uniform float uIntro;
uniform float uAspect;
uniform float uViewH;
uniform float uCam;
uniform float uScale;
uniform vec2 uTilt;
uniform vec3 uMouse;
uniform vec3 uRipple[16];
uniform vec2 uOffset;

varying vec3 vColor;
varying float vAlpha;

const float PI = 3.14159265;
const float FOCAL = 1.6;
const float PLANET = 1.15;
const float ROTATION_RATE = 1.2;

mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
mat3 rotZ(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }

/* ---------- G：星系 ---------- */
void galaxy(float burst, out vec3 p, out vec3 col, out float br) {
  float kind = floor(aG.w);
  float r = aG.x;
  // 开场：旋臂从轻轻拧紧的状态缓慢舒展开
  float unwind = 1.0 - burst;
  unwind = unwind * unwind * 3.2 / (r + 0.4);
  float a = aG.y - (uTime * ROTATION_RATE) * (0.085 + 0.06 / (r + 0.35)) + unwind;
  p = vec3(r * cos(a), aG.z, r * sin(a));
  p = rotZ(0.48) * rotX(0.57) * p * 1.32;

  vec3 core = vec3(1.0, 0.62, 0.29);
  vec3 arm = mix(vec3(0.27, 0.56, 1.0), vec3(0.56, 0.91, 1.0), 0.5 + 0.5 * sin(2.0 * a + r));
  col = mix(core, arm, smoothstep(0.0, 1.3, r));
  if (kind > 2.5) col = vec3(0.42, 0.9, 1.0);
  else if (kind > 1.5) col = mix(col, vec3(0.32, 0.42, 0.78), 0.55);
  br = fract(aG.w);
}

/* ---------- D：浔阳江潮 ---------- */
void river(out vec3 p, out vec3 col, out float br) {
  float x = aD.x;
  float depth = aD.y;
  float t = uTime * 0.19;
  float phase = x * 1.35 + depth * 7.3 + 0.72 * sin(x * 0.76 - depth * 3.4) - t;
  float crest = pow(0.5 + 0.5 * sin(phase), 3.0);
  float swell = 0.24 * sin(x * 0.83 + depth * 4.1 + t * 0.43);
  p = vec3(x + 0.12 * cos(phase), swell + 0.61 * crest + depth * 0.78 + aD.z,
           mix(-0.88, 1.38, depth));
  float glint = smoothstep(0.55, 0.98, crest);
  col = mix(vec3(0.13, 0.45, 0.52), vec3(0.70, 0.96, 0.91), glint);
  br = aD.w * (0.38 + 1.65 * glint) * mix(1.1, 0.40, depth);
}

${FEATURE_SHAPES}

/* ---------- P：星球 ---------- */
float occluded(vec3 p) {
  return step(0.0, p.z) * (1.0 - smoothstep(0.97, 1.03, length(p.xy)));
}

void planet(out vec3 p, out vec3 col, out float br, out float vis) {
  float kind = floor(aP.w);
  float b = fract(aP.w);
  float spinTime = uTime * ROTATION_RATE;
  mat3 axis = rotZ(0.52) * rotX(0.52);
  vec3 L = normalize(vec3(-0.8, 0.38, -0.48));
  vis = 1.0;

  if (kind < 3.5) {
    float rad = length(aP.xyz);
    vec3 n = axis * (rotY(spinTime * 0.22) * (aP.xyz / rad));
    p = n * rad;
    float facing = -n.z;
    float lit = dot(n, L);
    float day = smoothstep(-0.12, 0.4, lit);
    vis = smoothstep(-0.02, 0.2, facing);
    if (kind < 0.5) {
      col = vec3(0.2, 0.42, 0.95);
      br = b * (0.05 + 0.45 * day);
    } else if (kind < 1.5) {
      col = mix(vec3(0.5, 0.78, 1.0), vec3(0.93, 0.97, 1.0), b);
      br = b * (0.04 + 0.96 * day);
    } else if (kind < 2.5) {
      // 夜侧城市灯光
      col = vec3(1.0, 0.68, 0.34);
      br = b * (1.0 - smoothstep(-0.2, 0.1, lit)) + 0.02;
    } else {
      float rim = 1.0 - abs(facing);
      col = vec3(0.45, 0.85, 1.0);
      br = b * pow(rim, 2.4) * (0.2 + 0.8 * smoothstep(-0.35, 0.5, lit));
      vis = smoothstep(-0.4, -0.12, facing);
    }
  } else if (kind < 4.5) {
    float r = aP.x;
    float a = aP.y - spinTime * 0.2 * pow(r, -1.5);
    p = axis * vec3(r * cos(a), aP.z, r * sin(a));
    vis = 1.0 - occluded(p);
    // 行星投在环上的影子
    float s = dot(p, L);
    float shadow = step(s, 0.0) * (1.0 - smoothstep(0.94, 1.06, length(p - s * L)));
    col = mix(vec3(0.93, 0.83, 0.68), vec3(0.36, 0.75, 1.0), smoothstep(1.48, 2.16, r));
    br = b * (1.0 - 0.88 * shadow) * (0.9 + 0.26 * cos(a));
  } else {
    float a = aP.z + spinTime * 0.6;
    p = axis * rotX(aP.y) * vec3(aP.x * cos(a), 0.0, aP.x * sin(a));
    vis = 1.0 - occluded(p);
    col = vec3(0.45, 0.92, 1.0);
    br = 1.6;
  }
  p *= PLANET;
}

// 目录顺序同时决定着色器分派顺序，避免增加链接时漏改索引。
const float LAST_STAGE = ${homeLinks.length + 2}.0;

void shape(float index, out vec3 p, out vec3 col, out float br) {
  float portraitScale = 1.0 + 0.25 * (1.0 - smoothstep(0.46, 0.78, uAspect));
  if (index < 0.5) galaxy(1.0, p, col, br);
  else if (index < 1.5) river(p, col, br);
  ${featureCases}
  else {
    float vis;
    planet(p, col, br, vis);
    br *= vis;
  }
}

void main() {
  vec3 pos;
  vec3 col;
  float br;
  vec2 off = vec2(0.0);
  float star = aS.w;

  if (star > 0.5) {
    pos = aG.xyz;
    col = mix(vec3(0.7, 0.8, 1.0), vec3(1.0, 0.9, 0.8), aS.x);
    br = aG.w * (0.6 + 0.4 * sin(uTime * 1.7 + aS.x * 60.0));
    br *= smoothstep(0.4, 3.4, uIntro);
  } else {
    // 使用整段共享的索引，停留时只计算当前形态，过渡时只计算相邻两种。
    float stage = min(floor(uProg), LAST_STAGE - 1.0);
    float phase = uProg - stage;
    float delay = 0.16 + aD.y * 0.19 + aS.y * 0.09;
    if (stage < 0.5) delay = clamp(aG.x / 3.0, 0.0, 1.0) * 0.35 + aS.x * 0.15;
    float duration = stage < 0.5 ? 0.50 : 0.54;
    // 让真正的星环先成形，球体随后聚拢。用独立的种子打散信封的直边。
    if (stage == LAST_STAGE - 1.0) {
      float ring = step(4.0, aP.w);
      delay = mix(0.19, 0.16, ring) + mix(0.15, 0.08, ring) * fract(aG.y * 17.0);
      duration = mix(0.54, 0.36, ring);
    }
    float k = smoothstep(delay, delay + duration, phase);
    bool settled = phase >= 1.0 || (stage > 0.5 && phase > 0.982);
    shape(settled ? stage + 1.0 : stage, pos, col, br);
    if (!settled && (stage < 0.5 || phase > 0.15)) {
      vec3 dst; vec3 c1; float b1;
      shape(stage + 1.0, dst, c1, b1);
      pos = mix(pos, dst, k);
      col = mix(col, c1, k);
      br = mix(br, b1, k);
    }
    off = uOffset;

    float tw = sin(PI * k);
    if (tw > 0.001) {
      if (uProg < 1.0) {
        float spin = tw * (1.8 + 2.4 / (length(pos.xz) + 0.35) + aS.y * 0.6);
        pos = rotX(tw * 0.55) * rotY(spin) * pos;
        pos += normalize(pos + vec3(0.0001, 0.0002, 0.0)) * tw * (0.55 + aS.x * 1.24);
        pos.y += tw * (aS.y - 0.5) * 0.7;
        pos += 0.26 * tw * sin(vec3(aS.x * 91.0, aS.y * 77.0, (aS.x + aS.y) * 53.0)
                               + uTime * vec3(1.1, 0.9, 0.8));
        br *= 1.0 + tw * 1.1;
        col = mix(col, mix(vec3(0.45, 0.78, 1.0), vec3(1.0, 0.72, 0.42), aS.x * tw), tw * 0.55);
      } else if (uProg < 2.0) {
        // 波峰先收成几束浮起的弦，再聚成立方体。每束用独立的相位。
        float band = floor(aS.y * 7.0) / 6.0;
        float phase = pos.x * 2.5 + band * PI + uTime * 0.48;
        float wave = 0.62 + 0.32 * sin(phase) + 0.44 * (band - 0.5);
        pos.y = mix(pos.y, wave + aD.z, tw * tw);
        pos.z += tw * 0.38 * cos(phase);
      } else if (stage < LAST_STAGE - 1.0) {
        float phase = aS.x * 6.0 * PI + uTime * 0.36;
        pos.y += tw * (0.10 + 0.46 * sin(phase) + (aS.y - 0.5) * 1.15);
        pos.z += tw * 0.57 * cos(phase);
        br *= 1.0 + 0.42 * tw;
      } else {
        // 沿各自通往行星的路径轻轻上扬，保留真实星环的间隙。
        float drift = fract(aG.x * 43.0) - 0.5;
        pos.y += tw * (0.26 + 0.83 * drift);
        pos.z += tw * (aD.y - 0.5) * 0.72;
        br *= 1.0 - 0.28 * tw;
      }
    }

    // 开场：四周弥散的星尘沿螺旋轨迹向中心汇聚，核心先成形，旋臂最后卷入并减速落位
    if (uIntro < 6.0) {
      float rT = length(pos.xy);
      float aT = atan(pos.y, pos.x);
      float delay = aS.y * 0.85 + clamp(aG.x / 3.0, 0.0, 1.0) * 0.75;
      float t = clamp((uIntro - 0.15 - delay) / 2.6, 0.0, 1.0);
      float e = 1.0 - pow(1.0 - t, 3.0);
      float r0 = rT + 2.6 + aS.x * 3.0;
      float rr = mix(r0, rT, e);
      // 投影后星系屏幕旋向为逆时针（角度递增），汇聚须顺着同一旋向
      float aa = aT - (2.2 + aS.x * 1.4) * (1.0 - e);
      pos.xy = vec2(cos(aa), sin(aa)) * rr;
      pos.z += (aS.y - 0.5) * 1.2 * (1.0 - e);
      br *= smoothstep(0.0, 0.3, t) * (0.35 + 0.65 * e) * (1.0 + 0.45 * sin(PI * e));
      col = mix(vec3(0.62, 0.78, 1.0), col, e * e);
    }

    pos *= uScale;
  }

  float par = star > 0.5 ? 0.25 : 1.0;
  pos = rotY(uTilt.x * 0.2 * par) * rotX(uTilt.y * 0.13 * par) * pos;

  float z = pos.z + uCam;
  if (z < 0.06) {
    gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
    gl_PointSize = 0.0;
    vColor = vec3(0.0);
    vAlpha = 0.0;
    return;
  }

  vec2 ndc = pos.xy * FOCAL / z;
  ndc.x /= uAspect;
  ndc += off;

  // 鼠标引力场：轻推开 + 照亮
  vec2 sp = vec2(ndc.x * uAspect, ndc.y);
  vec2 dm = sp - uMouse.xy;
  float dd = dot(dm, dm);
  float mf = exp(-dd / 0.022) * uMouse.z * (1.0 - star);
  sp += dm * inversesqrt(dd + 0.00001) * mf * 0.05;
  br *= 1.0 + mf * 1.4;

  // 点击冲击波
  // 多个波纹互相独立，各自扩散到寿命结束
  vec2 push = vec2(0.0);
  float glow = 0.0;
  for (int i = 0; i < 16; i++) {
    vec3 rp = uRipple[i];
    if (rp.z < 1.8) {
      vec2 dr = sp - rp.xy;
      float lr = length(dr);
      float q = (lr - rp.z * 1.15) / 0.07;
      float rf = exp(-q * q) * (1.0 - rp.z / 1.8) * (1.0 - star);
      push += dr / (lr + 0.0001) * rf * 0.06;
      glow += rf;
    }
  }
  sp += push;
  br *= 1.0 + min(glow, 1.5) * 2.2;
  ndc = vec2(sp.x / uAspect, sp.y);

  float size = aS.z * uViewH * 0.5 * FOCAL / z * (star > 0.5 ? 1.0 : uScale);
  float a = br;
  if (size < 1.5) {
    a *= size * size / 2.25;
    size = 1.5;
  } else if (size > 3.0) {
    a *= pow(3.0 / size, 1.5);
  }
  size = min(size, 96.0);

  gl_Position = vec4(ndc, 0.0, 1.0);
  gl_PointSize = size;
  vColor = col;
  vAlpha = a;
}
`

export const PARTICLE_FRAG = /* glsl */ `
precision mediump float;
varying vec3 vColor;
varying float vAlpha;
uniform float uGain;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d2 = dot(c, c) * 4.0;
  if (d2 > 1.0) discard;
  float a = exp(-d2 * 4.5) * (1.0 - d2);
  gl_FragColor = vec4(vColor * (a * vAlpha * uGain), 1.0);
}
`

export const QUAD_VERT = /* glsl */ `
attribute vec2 aQ;
varying vec2 vUv;
void main() {
  vUv = aQ;
  gl_Position = vec4(aQ, 0.0, 1.0);
}
`

/** pass 0 = 深空背景；pass 1 = 叠加层（奇点核心、闪白、冲击波环、变形镜头光条） */
export const QUAD_FRAG = /* glsl */ `
precision mediump float;
varying vec2 vUv;
uniform float uPass;
uniform float uAspect;
uniform vec2 uCenter;
uniform float uFlash;
uniform float uShock;
uniform float uShockA;
uniform float uCore;
uniform float uStreak;
uniform vec3 uTint;
void main() {
  vec2 p = vec2((vUv.x - uCenter.x) * uAspect, vUv.y - uCenter.y);
  float d = length(p);
  if (uPass < 0.5) {
    vec3 base = vec3(0.005, 0.008, 0.018);
    vec3 glow = uTint * exp(-d * d * 1.1);
    gl_FragColor = vec4(base + glow, 1.0);
    return;
  }
  vec3 c = vec3(0.0);
  c += vec3(0.85, 0.93, 1.0) * uFlash * (0.3 + 0.7 * exp(-d * d * 1.4));
  float w = 0.012 + uShock * 0.06;
  float q = (d - uShock) / w;
  float ring = exp(-q * q);
  c += vec3(0.5, 0.86, 1.0) * ring * uShockA;
  c += vec3(1.0, 0.96, 0.9) * uCore * (exp(-d * d * 1400.0) + 0.3 * exp(-d * d * 70.0));
  c += vec3(0.55, 0.82, 1.0) * uStreak * exp(-abs(p.y) * 160.0) * exp(-abs(p.x) * 1.4);
  gl_FragColor = vec4(c, 1.0);
}
`

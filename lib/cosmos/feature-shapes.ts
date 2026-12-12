export const FEATURE_SHAPES = /* glsl */ `
// aS.xy 为面内坐标，aD.w 在 [0.5, 1) 内均匀分布。把一部分采样分给棱线。
vec3 boxSurface(out vec3 normal, out float edge) {
  float face = (aD.w - 0.5) * 12.0;
  float sampleId = fract(face);
  float side = mod(floor(face), 2.0) * 2.0 - 1.0;
  vec2 uv = aS.xy * 2.0 - 1.0;
  edge = 1.0 - step(0.16, sampleId);
  if (sampleId < 0.08) uv.x = sign(sampleId - 0.04);
  else if (sampleId < 0.16) uv.y = sign(sampleId - 0.12);
  if (face < 2.0) {
    normal = vec3(side, 0.0, 0.0);
    return vec3(side, uv);
  }
  if (face < 4.0) {
    normal = vec3(0.0, side, 0.0);
    return vec3(uv.x, side, uv.y);
  }
  normal = vec3(0.0, 0.0, side);
  return vec3(uv, side);
}

/* GitHub：小立方体逐层分离，亮度沿对角线传递。 */
void cube(out vec3 p, out vec3 col, out float br) {
  float cell = floor(clamp(aD.y, 0.0, 0.999) * 27.0);
  vec3 grid = vec3(mod(cell, 3.0), mod(floor(cell / 3.0), 3.0), floor(cell / 9.0)) - 1.0;
  vec3 n; float edge;
  vec3 face = boxSurface(n, edge);
  float beat = 0.5 + 0.5 * cos(dot(grid, vec3(1.0, 1.5, 0.7)) - uTime * 1.5);
  float spacing = 0.413 + 0.043 * sin(uTime * 1.2) + 0.038 * beat;
  mat3 axis = rotX(0.46 + 0.13 * sin(uTime * 0.35)) * rotY(0.68 + uTime * 0.32);
  p = axis * (grid * spacing + face * 0.155);
  float facing = max(0.0, -(axis * n).z);
  float outer = step(0.5, dot(grid, n));
  col = mix(vec3(0.10, 0.29, 1.0), vec3(0.28, 0.92, 1.0), beat);
  col = mix(col, vec3(0.86, 0.98, 1.0), edge * 0.65);
  br = (0.19 + 0.40 * beat + edge * 1.40) * (0.045 + facing * (0.20 + 1.34 * outer));
  p += vec3(aD.z);
}

/* ---------- 文字：书脊两侧的纸页、页边和飘起的墨点 ---------- */
void book(out vec3 p, out vec3 col, out float br) {
  float side = aS.x < 0.5 ? -1.0 : 1.0;
  float u = fract(aS.x * 2.0);
  float v = aS.y;
  // 给每张纸留出独立的轮廓线；顶层纸张有更大的起伏。
  float sampleId = fract(aD.w * 2.0);
  float spark = step(0.92, sampleId);
  float edge = 1.0 - step(0.31, sampleId);
  if (sampleId < 0.18) v = step(0.09, sampleId);
  else if (sampleId < 0.31) u = step(0.20, sampleId);
  float leaf = floor(clamp(aD.y, 0.0, 0.999) * 6.0) / 5.0;
  float phase = uTime * 0.84 + side * 0.8 + v * 1.5;
  float angle = 0.07 + leaf * leaf * (0.64 + 0.15 * sin(phase + leaf * 2.4));
  angle += step(0.99, leaf) * (0.18 + 0.18 * sin(phase));
  float curl = sin(PI * u) * (0.12 + leaf * 0.13);
  float ink = step(0.83, fract(v * 18.0)) * step(0.12, u) * step(u, 0.9);
  p = vec3(side * 1.24 * u * cos(angle), u * sin(angle) + curl + aD.z, (v - 0.5) * 1.52);
  p.y += (leaf - 0.5) * 0.12 - 0.31;
  p = rotY(0.14 * sin(uTime * 0.21)) * rotX(0.36) * p;
  float drift = fract((sampleId - 0.92) * 12.5 + uTime * 0.09);
  p.y += spark * drift * drift * 1.28;
  p.x += spark * drift * 0.19 * sin(phase * 3.0 + u * 25.0);
  col = mix(vec3(1.0, 0.46, 0.16), vec3(1.0, 0.90, 0.64), leaf);
  br = (0.10 + 0.44 * ink + 0.64 * edge + 0.10 * leaf) * (0.42 + 0.58 * u);
  br = mix(br, 0.85 * (1.0 - drift), spark);
}

/* Rank：三阶领奖台和悬浮在最高处的八面体。 */
void podium(out vec3 p, out vec3 col, out float br) {
  float seed = clamp(aD.y, 0.0, 0.999);
  if (seed < 0.87) {
    float lane = floor(seed / 0.29) - 1.0;
    float height = 1.18 - 0.48 * abs(lane) - 0.125 * lane + 0.04 * sin(uTime + lane);
    vec3 n; float edge;
    vec3 face = boxSurface(n, edge);
    float y = face.y * 0.5 + 0.5;
    p = vec3(0.69 * lane, -0.68, 0.0) + vec3(face.x * 0.295, y * height, face.z * 0.30);
    float tick = pow(0.5 + 0.5 * cos(y * 48.0 - uTime * 2.0), 10.0);
    col = mix(vec3(0.28, 0.13, 0.9), vec3(0.83, 0.66, 1.0), y);
    br = (0.08 + 0.22 * tick + 0.44 * edge + 0.18 * y) * (0.32 + 0.68 * y);
  } else {
    vec2 uv = 2.0 * aS.xy - 1.0;
    vec2 base = vec2(uv.x + uv.y, uv.x - uv.y) * 0.5;
    float h = (1.0 - abs(base.x) - abs(base.y)) * sign(aD.w - 0.75);
    p = rotY(uTime * 1.4) * vec3(base.x, h, base.y) * vec3(0.17, 0.20, 0.17);
    p.y += 0.87 + 0.04 * sin(uTime * 1.7);
    col = vec3(1.0, 0.78, 0.34);
    br = 0.17 + 0.33 * step(0.0, h) + 0.33 * step(0.90, abs(uv.x));
  }
  p = rotX(0.25) * rotY(0.24 * sin(0.42 * uTime)) * p;
}

/* About：悬浮终端，标题栏的三颗指示灯、提示符和闪动的光标。 */
void terminal(out vec3 p, out vec3 col, out float br) {
  float seed = fract(2.0 * aD.w);
  float u = aS.x;
  float v = aS.y;
  col = vec3(0.24, 0.70, 1.0);
  if (seed < 0.54) {
    // 在圆角矩形表面采样，外框和后壳保留轻微的厚度。
    vec2 xy = vec2((u - 0.5) * 2.18, (v - 0.5) * 1.46);
    if (seed < 0.16) xy.y = sign(seed - 0.08) * 0.73;
    else if (seed < 0.27) xy.x = sign(seed - 0.215) * 1.09;
    vec2 corner = clamp(xy, vec2(-0.99, -0.63), vec2(0.99, 0.63));
    vec2 delta = xy - corner;
    xy = corner + delta * min(1.0, 0.1 / max(length(delta), 0.0001));
    p = vec3(xy, 0.14 * aD.y);
    br = seed < 0.27 ? 0.38 : 0.055;
    if (seed < 0.27 && aD.y < 0.65) p.z = 0.0;
  } else if (seed < 0.60) {
    p = vec3((u - 0.5) * 2.18, 0.48, 0.0);
    br = 0.28;
  } else if (seed < 0.66) {
    float lamp = floor(u * 3.0);
    float angle = fract(u * 3.0) * 2.0 * PI;
    p = vec3(-0.94 + lamp * 0.13, 0.60, 0.0);
    p.xy += 0.036 * sqrt(v) * vec2(cos(angle), sin(angle));
    col = lamp < 1.0 ? vec3(1.0, 0.22, 0.16) : (lamp < 2.0 ? vec3(1.0, 0.67, 0.12) : vec3(0.1, 1.0, 0.48));
    br = 0.28;
  } else if (seed < 0.88) {
    p = vec3(-0.12 - abs(u - 0.5) * 0.68 + 0.095 * (v - 0.5), (u - 0.5) * 0.62 - 0.10, -0.05);
    col = vec3(0.27, 1.0, 0.85);
    br = 0.39;
  } else {
    p = vec3(0.05 + 0.49 * u, -0.37 + 0.08 * v, -0.05);
    col = vec3(0.58, 0.90, 1.0);
    br = 0.06 + 0.46 * smoothstep(-0.45, 0.45, sin(uTime * 4.0));
  }
  p += vec3(aD.z);
  p = rotX(0.13) * rotY(0.32 * sin(uTime * 0.52)) * p;
}

/* Status：主脉冲和向纵深衰减的波形。 */
void pulse(out vec3 p, out vec3 col, out float br) {
  float layer = floor(clamp(aD.y, 0.0, 0.999) * 36.0) / 35.0;
  float mainLine = step(0.82, aD.w);
  layer *= 1.0 - mainLine;
  float x = (aS.x - 0.5) * 2.90;
  float t = x + 0.34 * layer;
  float beat = 0.69 + 0.24 * pow(0.5 + 0.5 * sin(uTime * 3.6), 6.0);
  float y = 0.15 * exp(-90.0 * (t + 0.56) * (t + 0.56))
          - 0.25 * exp(-190.0 * (t + 0.18) * (t + 0.18))
          + beat * exp(-156.0 * t * t)
          - 0.51 * exp(-140.0 * (t - 0.16) * (t - 0.16))
          + 0.27 * exp(-32.0 * (t - 0.56) * (t - 0.56));
  p = vec3(x, y + aD.z + 0.045 * sin(x * 6.0 + uTime) - 0.28, layer * 1.6 - 0.48);
  p.y += (aS.y - 0.5) * (0.018 + 0.10 * layer);
  p = rotX(0.42) * p;
  float scan = pow(0.5 + 0.5 * cos(2.0 * t - uTime * 1.9), 12.0);
  col = mix(vec3(0.04, 0.48, 0.72), vec3(0.22, 1.0, 0.71), 1.0 - layer);
  col += vec3(0.52 * scan);
  br = (0.14 + 0.40 * scan + 0.08 * mainLine) * (1.0 - 0.7 * layer) * (1.0 - smoothstep(1.10, 1.46, abs(x)));
}

/* File：带有折角和文本行的三层文件。 */
void sheets(out vec3 p, out vec3 col, out float br) {
  float layer = floor(clamp(aD.y, 0.0, 0.999) * 3.0) - 1.0;
  float u = aS.x;
  float v = aS.y;
  float seed = fract(aD.w * 2.0);
  float edge = 1.0 - step(0.32, seed);
  if (seed < 0.16) v = step(0.08, seed);
  else if (seed < 0.32) u = step(0.24, seed);
  float fold = max(0.0, u + v - 1.74);
  u -= fold;
  v -= fold;
  float ink = step(0.16, u) * step(u, 0.72 + 0.12 * cos(floor(v * 9.0) * 2.0))
            * step(0.17, v) * step(v, 0.73) * step(0.79, fract(v * 9.0));
  float gap = 0.36 + 0.085 * sin(uTime * 1.15);
  p = vec3((u - 0.5) * 1.40, gap * layer + fold * 0.15 + aD.z, (v - 0.5) * 1.72);
  p = rotX(0.53) * rotY(0.57 + 0.16 * sin(uTime * 0.51)) * p;
  col = mix(vec3(0.17, 0.29, 1.0), vec3(0.47, 0.80, 1.0), 0.5 + 0.5 * layer);
  col += vec3(0.22) * max(ink, edge);
  br = 0.09 + 0.52 * edge + 0.62 * ink + 0.20 * step(0.001, fold);
}

/* Email：信纸从信封内升起，前襟沿折线包住信纸下端。 */
void envelope(out vec3 p, out vec3 col, out float br) {
  float seed = fract(aD.w * 2.0);
  float x = 2.0 * aS.x - 1.0;
  float v = aS.y;
  float edge = 0.0;
  col = vec3(1.0, 0.42, 0.32);
  if (seed < 0.50) {
    float seam = -0.32 + 0.61 * abs(x);
    if (seed < 0.09) { v = 0.0; edge = 1.0; }
    else if (seed < 0.18) { v = 1.0; edge = 1.0; }
    else if (seed < 0.24) { x = sign(x); seam = 0.29; edge = 1.0; }
    p = vec3(x, mix(-0.78, seam, v), -0.10);
    float d = abs(p.y + 0.19 + 0.59 * abs(x));
    edge = max(edge, 1.0 - smoothstep(0.0, 0.021, d));
    col += vec3(0.0, 0.22, 0.19) * step(p.y, -0.19 - 0.59 * abs(x));
  } else if (seed < 0.69) {
    if (seed < 0.58) { v = 1.0; edge = 1.0; }
    p = vec3(x, 0.29 + (1.0 - abs(x)) * v * 0.65, 0.16);
  } else {
    if (seed < 0.74) { v = 1.0; edge = 1.0; }
    else if (seed < 0.79) { x = sign(x); edge = 1.0; }
    float top = 0.62 + 0.13 * sin(uTime * 1.34);
    p = vec3(0.81 * x, mix(-0.32 + 0.50 * abs(x), top, v), 0.0);
    float line = (top - p.y) * 8.5;
    float ink = step(0.8, line) * step(line, 3.9) * step(0.80, fract(line)) * step(abs(x), 0.72);
    edge = max(edge, ink);
    col = vec3(1.0, 0.82, 0.62);
  }
  br = 0.13 + 0.59 * edge;
  p.z += aD.z;
  p = rotY(0.22 * sin(uTime * 0.6)) * rotX(0.12) * p;
}
`

import { CONFIG } from "./animations/config.js";

const f = (t, s, x, y, rx = 0, ry = 0, rz = 0) => ({ t, s, x, y, rx, ry, rz });

const keyframes = [
  f(0.0,  1,    0,     0,   0,   0,  0),
  f(0.08, 3,    28,   25,   8,  15,  0),
  f(0.2, 2.5,   0,   20, -20, -15,   0),
  f(0.4,  3,    -6,  -20,  20, -45,  0),
  f(0.6,  2.8, -24,   25, -20,  20,  0),
  f(1.0,  1,     0,    0,   0,   0,  0),
];

const keyframes2 = [
  //t     s     x      y   rx   ry     rz
  f(0.0,  1,    0,     0,   0,   0,    0),
  f(0.1,  1,    0,     0,   0,   0,   10),
  f(0.27,  1,    0,     0,   0,   0, -16),
  f(0.6,  1,    0,     0,   0,   0,   10),
  f(1.0, 1,     0,    0,   0,   0,     0),
];


const introKeyframes = [
  f(0.0,  6,    0,     0,   0,   0,   -180),
  { ...keyframes[0], t: 1 },
];

const slope = (i, key, kyframes) => {
  if (i === 0 || i === kyframes.length - 1) return 0;
  const prev = kyframes[i - 1], cur = kyframes[i], next = kyframes[i + 1];
  const a = (cur[key] - prev[key]) / (cur.t - prev.t);
  const b = (next[key] - cur[key]) / (next.t - cur.t);
  return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
}

const interpolate = (t, key, kyframes) => {
  let i = 0;
  while (i < kyframes.length - 2 && t > kyframes[i + 1].t) i++;

  const p0 = kyframes[i], p1 = kyframes[i + 1];
  const h = p1.t - p0.t;
  let u = (t - p0.t) / h;
  if (i === kyframes.length - 2) u = 1 - (1 - u) ** 2;
  const u2 = u * u, u3 = u2 * u;

  return (2*u3 - 3*u2 + 1) * p0[key]
       + (u3 - 2*u2 + u)   * h * slope(i, key, kyframes)
       + (-2*u3 + 3*u2)    * p1[key]
       + (u3 - u2)         * h * slope(i + 1, key, kyframes);
}

const poseTransform = (t, kf) =>
  `perspective(1200px) ` +
  `scale(${interpolate(t, "s", kf)}) ` +
  `translate(${interpolate(t, "x", kf)}%, ${interpolate(t, "y", kf)}%) ` +
  `rotateX(${interpolate(t, "rx", kf)}deg) ` +
  `rotateY(${interpolate(t, "ry", kf)}deg) ` +
  `rotateZ(${interpolate(t, "rz", kf)}deg)`;

let introStarted = false;
let introActive = false;

export const isIntroActive = () => introActive;

const MAX_BLUR = 10;

const camSpeed = (p) => {
  const e = 0.01;
  const a = Math.max(0, p - e), b = Math.min(1, p + e);
  const d = (k) =>
    Math.abs(interpolate(b, k, introKeyframes) - interpolate(a, k, introKeyframes)) / (b - a);
  return d("s") * 10 + d("x") + d("y")
};

const PEAK = Math.max(...Array.from({ length: 101 }, (_, i) => camSpeed(i / 100)));
export const startIntroCamera = (audio) => {
  if (introStarted) return;
  introStarted = true;
  introActive = true;

  const el = document.getElementById("camera2");
  const clamp01 = (v) => Math.min(Math.max(v, 0), 1);

  const already = audio ? audio.currentTime : 0;
  const total = Math.max(0.01, CONFIG.slowDownStart - already) + 1;
  const t0 = performance.now();

  el.style.transform = poseTransform(0, introKeyframes);

  const frame = (now) => {
  const p = clamp01((now - t0) / 1000 / total);
  el.style.transform = poseTransform(p, introKeyframes);
  el.style.filter = `blur(${(MAX_BLUR * camSpeed(p)) / PEAK}px)`;
  if (p < 1) {
    requestAnimationFrame(frame);
  } else {
    introActive = false;
    el.style.filter = "none";
  }
};
  requestAnimationFrame(frame);
}

export const updateCamera2 = (t) => {
  const camera = document.getElementById("camera2");
  camera.style.transform =
    `perspective(1200px) ` +
    `scale(${interpolate(t, "s", keyframes)}) ` +
    `translate(${interpolate(t, "x", keyframes)}%, ${interpolate(t, "y", keyframes)}%) ` +
    `rotateX(${interpolate(t, "rx", keyframes)}deg) ` +
    `rotateY(${interpolate(t, "ry", keyframes)}deg)` +
    `rotateZ(${interpolate(t, "rz", keyframes)}deg)`;
}

export const updateCamera = (t) => {
  const camera = document.getElementById("camera");
  camera.style.transform = `rotateZ(${interpolate(t, "rz", keyframes2)}deg)`;
}
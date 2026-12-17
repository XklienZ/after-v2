import { CONFIG } from "./config.js";

const bump = (t, center, width) => {
    const u = (t - center) / width + 0.5;
    return u <= 0 || u >= 1 ? 0 : Math.sin(u * Math.PI);
};

const cycleValue = (dt) => {
    const big = bump(dt, 0, CONFIG.heartPulseWidth);
    const small = bump(dt, -CONFIG.heartPulseGap, CONFIG.heartPulseWidth) * CONFIG.heartDubScale;
    return Math.min(1, big + small);
}

const wrap = (t, cycle) => ((((t + cycle / 2) % cycle) + cycle) % cycle) - cycle / 2;

const introPulse = (loveTime) => {
    return cycleValue(wrap(loveTime - CONFIG.heartIntroPeak, CONFIG.loveDuration));
}

const beatPulse = (audioTime) => {
    const cycle = 2 * CONFIG.beatPeriod;
    const t = audioTime + CONFIG.beatLatency - CONFIG.beatOffset;
    return cycleValue(wrap(t, cycle));
}

const smooth = a => a * a * (3 - 2 * a);
const clamp01 = a => Math.min(1, Math.max(0, a));

const firstBeatTime = () => CONFIG.beatOffset + CONFIG.beatStartIndex * CONFIG.beatPeriod;
const lockStartTime = () => firstBeatTime() - CONFIG.heartPulseGap - CONFIG.heartPulseWidth / 2;

export const createHeartPixels = () => {
    const hearts = [...document.querySelectorAll(CONFIG.heartSelector)];

    return function animate (loveTime, audioTime){
        const intro = introPulse(loveTime);
        let b = intro;


        const blendEnd = lockStartTime();
        if (audioTime > blendEnd - CONFIG.heartBlend) {
            const w = smooth(clamp01((audioTime - (blendEnd - CONFIG.heartBlend)) / CONFIG.heartBlend));
            b = intro * (1 - w) + beatPulse(audioTime) * w;
        }

        const transform = `scale(${1 + CONFIG.heartScale * b})`;
        const opacity = 0.7 + 0.3 * b;
        const filter = `drop-shadow(0 0 ${8 * b}px #fe5252)`;

        hearts.forEach(el => {
            el.style.transform = transform;
            el.style.opacity = opacity;
            el.style.filter = filter;
        });
    };
}
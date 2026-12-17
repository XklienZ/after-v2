const PATH_POINTS = [
    { x: 30, y: -5 },
    { x: 40, y: 10 },
    { x: 65, y: 15 },
    { x: 60, y: 20, loop: { shape: "heart", radius: 4, angle: -70 } },
    { x: 50, y: 30 },
    { x: 65, y: 40 },
    { x: 50, y: 70, loop: { shape: "heart", radius: 8, angle: -90 } },
    { x: 50, y: 75 },
    { x: 40, y: 80 },
    { x: 40, y: 80, loop: { shape: "heart", radius: 4, angle: -110 } },
    { x: 35, y: 90 },
    { x: 50, y: 100 },
    { x: 60, y: 105 }
];

const COLOR_STOPS = [
    [0,    221, 224, 223, 0],
    [0.15, 228, 245, 232, 1],
    [0.5,  211, 211, 211, 1],
    [0.85, 247, 247, 247, 1],
    [1,    231, 231, 231, 0]
];

const LINE_WIDTH = 4;
const LAYERS = [0.13, 0.32, 0.88];

const OUTLINE_COLOR = "0, 0, 0";
const OUTLINE_WIDTH = 9;
const OUTLINE_ALPHA = 0.25;

const CIRCLE_STEPS = 20;
const HEART_STEPS = 48;
const CURVE_STEPS = 12;
const SAMPLE_SPACING = 3;
const CHUNKS = 80;

const clamp01 = t => Math.min(Math.max(t, 0), 1);

const colorAt = (u) => {
    for (let i = 1; i < COLOR_STOPS.length; i++) {
        const [p1, r1, g1, b1, a1] = COLOR_STOPS[i];
        if (u <= p1 || i === COLOR_STOPS.length - 1) {
            const [p0, r0, g0, b0, a0] = COLOR_STOPS[i - 1];
            const f = clamp01((u - p0) / (p1 - p0));
            const r = Math.round(r0 + (r1 - r0) * f);
            const g = Math.round(g0 + (g1 - g0) * f);
            const b = Math.round(b0 + (b1 - b0) * f);
            const a = a0 + (a1 - a0) * f;
            return { color: `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`, alpha: a };
        }
    }
}

export const createLineTrail = () => {
    const canvas = document.getElementById("line-trail");
    const ctx = canvas.getContext("2d");

    let width = 0;
    let height = 0;
    let phase = 0;
    let samples = [];

    const LOOP_SECONDS = 3;
    const TRAIL_LENGTH = 0.39;

    const expandPath = () => {
        const pts = [];

        for (const item of PATH_POINTS) {
            const start = {
                x: (item.x / 100) * width,
                y: (item.y / 100) * height
            };
            pts.push(start);

            if (!item.loop) continue;

            const {
                shape = "heart",
                radius = 8,
                turns = 1,
                clockwise = true
            } = item.loop;
            const angle =
                item.loop.angle ?? (shape === "heart" ? -90 : 180);

            const r = (radius / 100) * width;
            const dir = clockwise ? 1 : -1;
            const totalTurns = Math.abs(turns);
            const baseSteps =
                shape === "heart" ? HEART_STEPS : CIRCLE_STEPS;
            const steps = Math.max(1, Math.round(baseSteps * totalTurns));

            if (shape === "heart") {
                const scale = r / 16;
                const rot = ((angle + 90) * Math.PI) / 180;
                const cosR = Math.cos(rot);
                const sinR = Math.sin(rot);

                for (let k = 1; k <= steps; k++) {
                    const t =
                        Math.PI + dir * (k / steps) * totalTurns * Math.PI * 2;

                    const lx = 16 * Math.pow(Math.sin(t), 3) * scale;
                    const ly =
                        -(13 * Math.cos(t) -
                            5 * Math.cos(2 * t) -
                            2 * Math.cos(3 * t) -
                            Math.cos(4 * t) + 17) * scale;

                    pts.push({
                        x: start.x + lx * cosR - ly * sinR,
                        y: start.y + lx * sinR + ly * cosR
                    });
                }
            } else {
                const a = (angle * Math.PI) / 180;
                const cx = start.x + Math.cos(a) * r;
                const cy = start.y + Math.sin(a) * r;
                const startAngle = a + Math.PI;

                for (let k = 1; k <= steps; k++) {
                    const theta =
                        startAngle + dir * (k / steps) * totalTurns * Math.PI * 2;
                    pts.push({
                        x: cx + Math.cos(theta) * r,
                        y: cy + Math.sin(theta) * r
                    });
                }
            }
        }

        return pts;
    }

    const buildSamples = () => {
        const pts = expandPath();
        const raw = [pts[0]];
        let cur = pts[0];

        for (let i = 1; i < pts.length - 1; i++) {
            const c = pts[i];
            const n = pts[i + 1];
            const end = { x: (c.x + n.x) / 2, y: (c.y + n.y) / 2 };

            for (let s = 1; s <= CURVE_STEPS; s++) {
                const t = s / CURVE_STEPS;
                const u = 1 - t;
                raw.push({
                    x: u * u * cur.x + 2 * u * t * c.x + t * t * end.x,
                    y: u * u * cur.y + 2 * u * t * c.y + t * t * end.y
                });
            }
            cur = end;
        }
        raw.push(pts[pts.length - 1]);

        const lens = [0];
        for (let i = 1; i < raw.length; i++) {
            lens.push(
                lens[i - 1] +
                Math.hypot(raw[i].x - raw[i - 1].x, raw[i].y - raw[i - 1].y)
            );
        }
        const total = lens[lens.length - 1];
        const count = Math.max(2, Math.ceil(total / SAMPLE_SPACING));

        samples = [];
        let j = 0;
        for (let k = 0; k <= count; k++) {
            const d = (total * k) / count;
            while (j < raw.length - 2 && lens[j + 1] < d) j++;
            const seg = lens[j + 1] - lens[j];
            const f = seg > 0 ? (d - lens[j]) / seg : 0;
            samples.push({
                x: raw[j].x + (raw[j + 1].x - raw[j].x) * f,
                y: raw[j].y + (raw[j + 1].y - raw[j].y) * f
            });
        }
    }

    const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        width = window.innerWidth;
        height = window.innerHeight + 20;

        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);

        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        buildSamples();
    }

    resize();

    window.addEventListener("resize", resize);

    return function animateLineTrail(deltaSeconds, motionScale = 1){
        phase = (phase + (deltaSeconds * motionScale) / LOOP_SECONDS) % 1;

        ctx.clearRect(0, 0, width, height);

        const front =
            -TRAIL_LENGTH + phase * (1 + TRAIL_LENGTH * 2);
        const back = front - TRAIL_LENGTH;

        const from = Math.max(0, back);
        const to = Math.min(1, front);

        if (to <= from) return;

        const last = samples.length - 1;
        const i0 = Math.floor(from * last);
        const i1 = Math.min(last, Math.ceil(to * last));

        if (i1 <= i0) return;

        const count = i1 - i0;
        const chunks = Math.min(CHUNKS, count);
        const parts = [];

        for (let c = 0; c < chunks; c++) {
            const a = i0 + Math.floor((count * c) / chunks);
            const b = i0 + Math.floor((count * (c + 1)) / chunks);
            const mid = (a + b) / 2 / last;
            const u = clamp01((mid - back) / TRAIL_LENGTH);

            const { color, alpha } = colorAt(u);
            parts.push({ a, b, color, alpha });
        }

        ctx.save();

        ctx.lineCap = "butt";
        ctx.lineJoin = "round";

        if (OUTLINE_ALPHA > 0) {
            ctx.globalCompositeOperation = "source-over";
            ctx.globalAlpha = 1;
            ctx.lineWidth = OUTLINE_WIDTH;

            for (const { a, b, alpha } of parts) {
                ctx.beginPath();
                ctx.moveTo(samples[a].x, samples[a].y);
                for (let i = a + 1; i <= b; i++) {
                    ctx.lineTo(samples[i].x, samples[i].y);
                }
                ctx.strokeStyle =
                    `rgba(${OUTLINE_COLOR}, ${(alpha * OUTLINE_ALPHA).toFixed(3)})`;
                ctx.stroke();
            }
        }

        ctx.globalCompositeOperation = "lighter";
        ctx.lineWidth = LINE_WIDTH;

        for (const opacity of LAYERS) {
            ctx.globalAlpha = opacity;

            for (const { a, b, color } of parts) {
                ctx.beginPath();
                ctx.moveTo(samples[a].x, samples[a].y);
                for (let i = a + 1; i <= b; i++) {
                    ctx.lineTo(samples[i].x, samples[i].y);
                }
                ctx.strokeStyle = color;
                ctx.stroke();
            }
        }

        ctx.restore();
    };
}
import { CONFIG } from "./config.js";
import { points as MASK_POINTS, MASK_SIZE } from "../maskPoints.js";

const SELECTOR = ".doodle";
const EDGE_MARGIN = 10;
const PHOTO_PAD = 16;
const OBJECT_PAD = 10;
const DOODLE_GAP = 12;
const SCALES = [1, 0.85, 0.72, 0.6, 0.5];
const TRIES_PER_SCALE = 250;
const MAX_ROUNDS = 25;

const rand = (min, max) => min + Math.random() * (max - min);
const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

const rectPoly = (x, y, w, h, pad = 0) => [
    [x - pad, y - pad],
    [x + w + pad, y - pad],
    [x + w + pad, y + h + pad],
    [x - pad, y + h + pad],
];

const rotatedRectPoly = (x, y, w, h, deg, pad = 0) => {
    const cx = x + w / 2;
    const cy = y + h / 2;
    const a = (deg * Math.PI) / 180;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    return rectPoly(x, y, w, h, pad).map(([px, py]) => {
        const dx = px - cx;
        const dy = py - cy;
        return [cx + dx * cos - dy * sin, cy + dx * sin + dy * cos];
    });
};

const bboxOf = (poly) => {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const [x, y] of poly) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
    }
    return { minX, minY, maxX, maxY };
};

const pointInPoly = (px, py, poly) => {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i];
        const [xj, yj] = poly[j];
        if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) {
            inside = !inside;
        }
    }
    return inside;
};

const orient = (ax, ay, bx, by, cx, cy) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);

const segmentsIntersect = (a, b, c, d) => {
    const o1 = orient(a[0], a[1], b[0], b[1], c[0], c[1]);
    const o2 = orient(a[0], a[1], b[0], b[1], d[0], d[1]);
    const o3 = orient(c[0], c[1], d[0], d[1], a[0], a[1]);
    const o4 = orient(c[0], c[1], d[0], d[1], b[0], b[1]);
    return (o1 > 0) !== (o2 > 0) && (o3 > 0) !== (o4 > 0);
};

const boxHitsPoly = (box, poly, polyBox) => {
    if (box.maxX < polyBox.minX || box.minX > polyBox.maxX ||
        box.maxY < polyBox.minY || box.minY > polyBox.maxY) return false;

    for (const [x, y] of poly) {
        if (x >= box.minX && x <= box.maxX && y >= box.minY && y <= box.maxY) return true;
    }
    const corners = [
        [box.minX, box.minY], [box.maxX, box.minY],
        [box.maxX, box.maxY], [box.minX, box.maxY],
    ];
    for (const [x, y] of corners) {
        if (pointInPoly(x, y, poly)) return true;
    }
    for (let i = 0; i < 4; i++) {
        const a = corners[i];
        const b = corners[(i + 1) % 4];
        for (let j = 0; j < poly.length; j++) {
            if (segmentsIntersect(a, b, poly[j], poly[(j + 1) % poly.length])) return true;
        }
    }
    return false;
};

const layoutBox = (el) => {
    let x = 0, y = 0, node = el;
    while (node) {
        x += node.offsetLeft;
        y += node.offsetTop;
        node = node.offsetParent;
    }
    return { x, y, w: el.offsetWidth, h: el.offsetHeight };
};

const absoluteBox = (el) => {
    const cs = getComputedStyle(el);
    return {
        x: parseFloat(cs.left) || 0,
        y: parseFloat(cs.top) || 0,
        w: parseFloat(cs.width) || 0,
        h: parseFloat(cs.height) || 0,
        deg: cs.rotate && cs.rotate !== "none" ? parseFloat(cs.rotate) || 0 : 0,
    };
};

const collectObstacles = () => {
    const obstacles = [];
    const mk = (poly) => {
        return { poly, box: bboxOf(poly) };
    }
    const photoPoly = (container, mirrored) => {
        const { x, y, w, h } = layoutBox(container);
        const poly = MASK_POINTS.map(([px, py]) => {
            const u = px / MASK_SIZE.width;
            const v = py / MASK_SIZE.height;
            return [x + (mirrored ? 1 - u : u) * w, y + v * h];
        });
        return poly;
    };
    const photo1 = document.querySelector(".footage-container:not(.footage-container-2)");
    const photo2 = document.querySelector(".footage-container-2");
    if (photo1) obstacles.push({ ...mk(photoPoly(photo1, false)), pad: PHOTO_PAD });
    if (photo2) obstacles.push({ ...mk(photoPoly(photo2, true)), pad: PHOTO_PAD });

    document.querySelectorAll(".border-footage").forEach((el) => {
        const b = absoluteBox(el);
        obstacles.push({ ...mk(rotatedRectPoly(b.x, b.y, b.w, b.h, b.deg)), pad: PHOTO_PAD });
    });

    const text = document.querySelector(".main-text-container");
    if (text) {
        const b = layoutBox(text);
        const h = Math.max(b.h, text.scrollHeight);
        obstacles.push({ ...mk(rectPoly(b.x, b.y, b.w, h)), pad: OBJECT_PAD });
    }

    document.querySelectorAll(".love-words span").forEach((el) => {
        const b = layoutBox(el);
        obstacles.push({ ...mk(rectPoly(b.x, b.y, b.w, b.h)), pad: OBJECT_PAD + 6 });
    });

    document.querySelectorAll(CONFIG.heartSelector).forEach((el) => {
        const b = absoluteBox(el);
        obstacles.push({ ...mk(rectPoly(b.x, b.y, b.w, b.h)), pad: OBJECT_PAD + 6 });
    });

    return obstacles;
}

const parseViewBox = (svg) => {
    const vb = (svg.getAttribute("viewBox") || "0 0 100 100").trim().split(/\s+/).map(Number);
    return { w: vb[2] || 100, h: vb[3] || 100 };
}

const place = (svgs, area) => {
    const obstacles = collectObstacles();
    const vw = area.clientWidth;
    const vh = area.clientHeight;

    const base = clamp(vw * 0.045, 56, 96);

    const items = svgs.map((svg) => {
        const vb = parseViewBox(svg);
        const aspect = vb.w / vb.h;
        const longSide = aspect > 2.5 ? base * 1.5 : base;
        const w0 = aspect >= 1 ? longSide : longSide * aspect;
        const h0 = aspect >= 1 ? longSide / aspect : longSide;
        return { svg, w0, h0, area: w0 * h0 };
    });

    items.sort((a, b) => b.area - a.area);

    const fitsHere = (box, placed) => {
        if (box.minX < EDGE_MARGIN || box.minY < EDGE_MARGIN ||
            box.maxX > vw - EDGE_MARGIN || box.maxY > vh - EDGE_MARGIN) return false;

        for (const o of obstacles) {
            const padded = {
                minX: box.minX - o.pad, minY: box.minY - o.pad,
                maxX: box.maxX + o.pad, maxY: box.maxY + o.pad,
            };
            if (boxHitsPoly(padded, o.poly, o.box)) return false;
        }
        for (const p of placed) {
            if (box.minX < p.maxX + DOODLE_GAP && box.maxX > p.minX - DOODLE_GAP &&
                box.minY < p.maxY + DOODLE_GAP && box.maxY > p.minY - DOODLE_GAP) return false;
        }
        return true;
    };

    const layoutOnce = () => {
        const placed = [];
        const spots = items.map((item) => {
            for (const s of SCALES) {
                const w = item.w0 * s * rand(0.92, 1.08);
                const h = (item.h0 / item.w0) * w;
                const maxX = vw - w - EDGE_MARGIN;
                const maxY = vh - h - EDGE_MARGIN;
                if (maxX <= EDGE_MARGIN || maxY <= EDGE_MARGIN) continue;

                for (let i = 0; i < TRIES_PER_SCALE; i++) {
                    const x = rand(EDGE_MARGIN, maxX);
                    const y = rand(EDGE_MARGIN, maxY);
                    const box = { minX: x, minY: y, maxX: x + w, maxY: y + h };
                    if (fitsHere(box, placed)) {
                        placed.push(box);
                        return { x, y, w, h };
                    }
                }
            }
            return null;
        });
        return { spots, count: spots.filter(Boolean).length };
    };

    let best = null;
    for (let round = 0; round < MAX_ROUNDS; round++) {
        const attempt = layoutOnce();
        if (!best || attempt.count > best.count) best = attempt;
        if (best.count === items.length) break;
    }

    items.forEach(({ svg }, i) => {
        const spot = best.spots[i];
        if (spot) {
            svg.style.left = `${spot.x}px`;
            svg.style.top = `${spot.y}px`;
            svg.style.width = `${spot.w}px`;
            svg.style.height = `${spot.h}px`;
            svg.classList.add("placed");
        } else {
            svg.classList.remove("placed");
        }
    });
}

export const createDoodles = () => {
    const svgs = [...document.querySelectorAll(SELECTOR)];
    const area = document.getElementById("camera3") || document.body;

    if (!svgs.length) return () => {};

    place(svgs, area);

    let resizeTimer = null;
    window.addEventListener("resize", () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => place(svgs, area), 150);
    });

    let lastRate = null;

    return function animate(rate){
        if (lastRate !== null && Math.abs(rate - lastRate) < 0.0005) return;
        lastRate = rate;

        for (const svg of svgs) {
            for (const anim of svg.getAnimations({ subtree: true })) {
                if (anim.updatePlaybackRate) anim.updatePlaybackRate(rate);
                else anim.playbackRate = rate;
            }
        }
    };
}

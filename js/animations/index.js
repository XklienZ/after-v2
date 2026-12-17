import { updateCamera, updateCamera2, isIntroActive } from "../camera.js";
import { CONFIG } from "./config.js";
import { createLoveWords } from "./loveWords.js";
import { createHeartPixels } from "./heartPixels.js";
import { createLineTrail } from "./lineTrail.js";
import { createDoodles } from "./doodles.js";

const canvas = document.getElementById("particles");
const ctx = canvas.getContext("2d");

const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

const clear = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
}

class Particle {
    constructor() {
        this.reset(true);
    }

    reset(randomY = false) {
        this.x = Math.random() * canvas.width;
        this.size =
            Math.random() * (CONFIG.maxSize - CONFIG.minSize) + CONFIG.minSize;
        this.y = randomY ? Math.random() * canvas.height : -this.size;
        this.opacity = Math.random() * 0.8 + 0.2;
    }

    update(speed) {
        this.y += speed;

        if (this.y > canvas.height) {
            this.reset();
        }
    }

    draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${CONFIG.color}, ${this.opacity})`;
        ctx.fill();
    }
}

const lerp = (from, to, t) => from + (to - from) * t;
const clamp01 = t => Math.min(Math.max(t, 0), 1);
const smooth = t => t * t * (3 - 2 * t);

const getTiming = (elapsed) => {
    const cycle = elapsed % CONFIG.cycleDuration;

    const down = smooth(
        clamp01((cycle - CONFIG.slowDownStart) / CONFIG.slowDownDuration)
    );

    const up = smooth(
        clamp01((cycle - CONFIG.slowDuration) / CONFIG.transitionDuration)
    );

    const ease = 1 - down * (1 - up);

    const vignetteIn = smooth(
        clamp01(
            (cycle - CONFIG.slowDownStart - CONFIG.vignetteDelay) /
            CONFIG.vignetteFadeIn
        )
    );

    const camStart = CONFIG.slowDownStart + 0.8;
    const camEnd = camStart + CONFIG.cameraDuration;
    const cameraProgress = clamp01((cycle - camStart) / (camEnd - camStart))

    return {
        cameraProgress: cameraProgress,
        vignetteStrength: vignetteIn * (1 - ease),
        speed: lerp(CONFIG.slowSpeed, CONFIG.fastSpeed, ease),
        loveSpeed: lerp(CONFIG.loveSlowSpeed, CONFIG.loveFastSpeed, ease),
        lineTrailSpeed: lerp(CONFIG.lineTrailSlowSpeed, 1, ease),
        doodleSpeed: lerp(CONFIG.doodleSlowSpeed, 1, ease)
    };
}

let animationId = null;

export const initParticle = (audio) => {
    if (animationId !== null) {
        cancelAnimationFrame(animationId);
    }

    resize();
    window.addEventListener("resize", resize);

    const particles = Array.from({ length: CONFIG.count }, () => new Particle());
    const animateLoveWords = createLoveWords();
    const animateHeartPixels = createHeartPixels();
    const animateLineTrail = createLineTrail();
    const animateDoodles = createDoodles();

    const startTime = performance.now();
    let lastTime = startTime;
    let loveTime = 0;
    const vignette = document.querySelector(".vignette-overlay");

    const animate = (now) => {
        const elapsed = audio ? audio.currentTime : (now - startTime) / 1000;
        const { cameraProgress, vignetteStrength, speed, loveSpeed, lineTrailSpeed, doodleSpeed } = getTiming(elapsed);
        updateCamera(cameraProgress);

        if (!isIntroActive()) updateCamera2(cameraProgress);
        const blur = 200 * vignetteStrength;
        vignette.style.boxShadow = `inset 0 0 ${blur}px rgb(0, 0, 0)`;
        const deltaSeconds = Math.max(0, now - lastTime) / 1000;
        loveTime += deltaSeconds * loveSpeed;
        lastTime = now;
    
        clear();

        particles.forEach(particle => {
            particle.update(speed);
            particle.draw();
        });

        animateLoveWords(loveTime);
        animateHeartPixels(loveTime, elapsed);
        animateLineTrail(deltaSeconds, lineTrailSpeed);
        animateDoodles(doodleSpeed);

        animationId = requestAnimationFrame(animate);
    }

    animationId = requestAnimationFrame(animate);
};
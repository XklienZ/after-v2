
const canvas = document.getElementById("particles");
const ctx = canvas.getContext("2d");

let particles = [];
let animationId = null;

const CONFIG = {
    count: 10,
    minSize: 1,
    maxSize: 3,
    slowSpeed: 0.1,
    fastSpeed: 5,

    cycleDuration: 24.3,
    slowDuration: 12.5,
    transitionDuration: 2,

    loveDuration: 1,
    loveSlowSpeed: 0.1,
    loveFastSpeed: 1,

    color: "255, 255, 255",

    loveGroups: [
        { selector: ".love-words", delays: [0.2, 0.1, 0] },
        { selector: ".love-words-2", delays: [0.5, 0.4, 0.3] }
    ]
};

const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

class Particle {
    constructor() {
        this.reset(true);
    }

    reset(randomY = false) {
        this.x = Math.random() * canvas.width;

        this.size =
            Math.random() *
            (CONFIG.maxSize - CONFIG.minSize) +
            CONFIG.minSize;

        this.y = randomY
            ? Math.random() * canvas.height
            : -this.size;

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

        ctx.arc(
            this.x,
            this.y,
            this.size,
            0,
            Math.PI * 2
        );

        ctx.fillStyle =
            `rgba(${CONFIG.color}, ${this.opacity})`;

        ctx.fill();
    }
}

const loveElements = CONFIG.loveGroups.map(group => ({
    ...group,
    elements: document.querySelectorAll(
        `${group.selector} span`
    )
}));

const easeOut = (t) => {
    return 1 - Math.pow(1 - t, 4);
}
const animateLoveWords = (loveTime) => {
    const duration = CONFIG.loveDuration;

    loveElements.forEach(group => {
        group.elements.forEach((span, index) => {
            const delay = group.delays[index] || 0;

            const progress =
                (((loveTime - delay) % duration) + duration) % duration;

            const eased = easeOut(progress / duration);

            span.style.transform = `scale(${eased})`;
            span.style.opacity = 1 - eased;
        });
    });
}

const getTiming = (now, startTime) => {
    const elapsed = (now - startTime) / 1000;

    const cycle = elapsed % CONFIG.cycleDuration;

    const progress = cycle < CONFIG.slowDuration
        ? 0
        : Math.min(
            (cycle - CONFIG.slowDuration) /
            CONFIG.transitionDuration,
            1
        );

    const ease = progress * progress * (3 - 2 * progress);

    return {
        isSlow: cycle < CONFIG.slowDuration,
        speed: lerp(CONFIG.slowSpeed, CONFIG.fastSpeed, ease),
        loveSpeed: lerp(CONFIG.loveSlowSpeed, CONFIG.loveFastSpeed, ease)
    };
}

const updateParticles = (speed) => {
    particles.forEach(particle => {
        particle.update(speed);
        particle.draw();
    });
}

export const initParticle = () => {
    if (animationId !== null) {
        cancelAnimationFrame(animationId);
    }

    particles = [];

    resize();

    window.addEventListener("resize", resize);

    for (let i = 0; i < CONFIG.count; i++) {
        particles.push(new Particle());
    }

    const startTime = performance.now();
    let lastTime = startTime;
    let loveTime = 0;
    const vignette = document.querySelector(".vignette-overlay");
    const animate = (now) => {
        const { isSlow, speed, loveSpeed } = getTiming((now - startTime) / 1000);

        vignette.classList.toggle("active", isSlow);

        const delta = Math.max(0, now - lastTime) / 1000;
        lastTime = now;
        loveTime += delta * timing.loveSpeed;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        updateParticles(timing.speed);

        animateLoveWords(loveTime);

        animationId = requestAnimationFrame(animate);
    }

    animationId = requestAnimationFrame(animate);
};

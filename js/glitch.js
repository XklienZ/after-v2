
export class GlitchEngine {
    constructor(options = {}) {
        this.options = {
            minInterval: 2000,
            maxInterval: 7000,
            minDuration: 100,
            maxDuration: 500,
            shake: true,
            scanlines: true,
            tearing: true,
            ...options
        };

        this.running = false;
        this.timer = null;
        this.endTimer = null;

        this.createOverlay();
    }

    createOverlay() {
        if (document.querySelector(".glitch-overlay")) {
            this.overlay = document.querySelector(".glitch-overlay");
            return;
        }

        this.overlay = document.createElement("div");
        this.overlay.className = "glitch-overlay";
        this.overlay.innerHTML = `
            <div class="scanlines"></div>
            <div class="tearing"></div>
        `;

        document.body.appendChild(this.overlay);
    }

    random(min, max) {
        return Math.random() * (max - min) + min;
    }

    trigger(duration = null) {
        if (this.active) return;

        this.active = true;

        const time = duration ??
            this.random(
                this.options.minDuration,
                this.options.maxDuration
            );

        this.overlay.classList.add("active");

        if (this.options.shake) {
            document.body.classList.add("glitch-shake");
        }

        this.endTimer = setTimeout(() => {
            this.stopEffect();
        }, time);
    }

    stopEffect() {
        this.active = false;

        this.overlay.classList.remove("active");
        document.body.classList.remove("glitch-shake");

        clearTimeout(this.endTimer);
    }

    schedule() {
        if (!this.running) return;

        const interval = this.random(
            this.options.minInterval,
            this.options.maxInterval
        );

        this.timer = setTimeout(() => {
            this.trigger();
            this.schedule();
        }, interval);
    }

    start() {
        if (this.running) return;

        this.running = true;
        this.schedule();
    }

    stop() {
        this.running = false;

        clearTimeout(this.timer);
        clearTimeout(this.endTimer);

        this.stopEffect();
    }

    destroy() {
        this.stop();
        this.overlay?.remove();
    }
}

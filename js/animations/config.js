export const CONFIG = {
    // Particle
    count: 50,
    minSize: 1,
    maxSize: 3,
    slowSpeed: 0.3,
    fastSpeed: 10,
    color: "255, 255, 255",

    cycleDuration: 28.7,
    slowDownStart: 2.7,
    slowDownDuration: 2,
    slowDuration: 16,
    transitionDuration: 2,
    vignetteDelay: 1,
    vignetteFadeIn: .1,
    cameraDuration: 16,
    loveDuration: 1,
    loveSlowSpeed: 0.1,
    loveFastSpeed: 1,
    loveGroups: [
        { selector: ".love-words", delays: [0.2, 0.1, 0] },
        { selector: ".love-words-2", delays: [0.5, 0.4, 0.3] }
    ],
    heartSelector: ".heart-pixel",
    heartScale: 0.35,
    heartDubScale: 0.6,
    heartPulseWidth: 0.2,
    heartPulseGap: 0.24,
    heartIntroPeak: 0.9,
    heartBlend: 0.15,

    beatPeriod: 60 / 144,
    beatOffset: 0.404,
    beatStartIndex: 40,
    beatLatency: 0,

    lineTrailSlowSpeed: 0.22,

    doodleSlowSpeed: 0.1,
};
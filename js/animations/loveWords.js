import { CONFIG } from "./config.js";

const easeOut = (t) => {
    return 1 - Math.pow(1 - t, 5);
}

export const createLoveWords = () => {
    const groups = CONFIG.loveGroups.map(group => ({
        ...group,
        elements: document.querySelectorAll(`${group.selector} span`)
    }));

    return function animate(loveTime){
        const duration = CONFIG.loveDuration;

        groups.forEach(group => {
            group.elements.forEach((span, index) => {
                const delay = group.delays[index] || 0;
                const progress =
                    (((loveTime - delay) % duration) + duration) % duration;
                const eased = easeOut(progress / duration);

                span.style.transform = `scale(${eased})`;
                span.style.opacity = 1 - eased;
            });
        });
    };
}
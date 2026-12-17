export const scan = () => {
    const CONFIG = {
    scanDuration: 1000,

    positionTolerance: 5,

    preferredPositions: [
        {
            left: 18,
            top: 19,
        },
        {
            left: 85.5,
            top: 19,
        },
        {
            left: 45,
            top: 33,
        },
        {
            left: 54,
            top: 68,
        }
    ]
};
const scanner = document.querySelector("#scanner");
const scanLaser = document.querySelector(".scan-laser");
const label = document.querySelector(".scan-label");
const labelName = document.querySelector(".label-name");
let scanTimer;
let isMatch = false

const checkPreferredPosition = (position) => {
    return CONFIG.preferredPositions.find(preferred => {
        const tolerance = CONFIG.positionTolerance + 10 ?? 2;

        return (
            Math.abs(position.left - preferred.left) <= tolerance &&
            Math.abs(position.top - preferred.top) <= tolerance
        );
    });
}
const identifyPosition = (position) => {
    const matched = CONFIG.preferredPositions.find(preferred => {
        return (
            Math.abs(position.left - preferred.left) <=
                CONFIG.positionTolerance &&

            Math.abs(position.top - preferred.top) <=
                CONFIG.positionTolerance
        );
    });

    if (!matched) {
        return;
    }
    
    const x = position.left / 100 * window.innerWidth;
    const y = position.top / 100 * window.innerHeight;

    const element = document.elementFromPoint(x, y);

    const name = element?.closest("[data-name]")?.dataset.name;
    
    if (!name) return
    label.classList.add("active");
    labelName.textContent = name
    scanLaser.classList.remove("active");
    isMatch = true
    scanner.classList.add("scanned");
}

const stopScan = () => {
    clearTimeout(scanTimer);
    scanner.classList.remove("active");
    scanner.classList.remove("scanned");
    label.classList.remove("active");
    labelName.textContent = "";
    isMatch = false
}


document.addEventListener("pointerdown", (e) => {
    if (isMatch){
        stopScan()
    }
    const position = {
        left: (e.clientX / window.innerWidth) * 100,
        top: (e.clientY / window.innerHeight) * 100
    };
    
    const matched = checkPreferredPosition(position)
    if (!matched) return
    
    scanner.style.left = `${e.clientX}px`;
    scanner.style.top = `${e.clientY}px`;
    label.style.left = `${e.clientX + 100}px`;
    label.style.top = `${e.clientY - 50}px`;
    scanner.classList.add("active");
    scanLaser.classList.add("active");
    
    clearTimeout(scanTimer);

    scanTimer = setTimeout(() => {
        identifyPosition(position);
    }, CONFIG.scanDuration);
});
document.addEventListener("pointerup", () => {
    if (isMatch) return
    stopScan()
});
document.addEventListener("pointercancel", stopScan);
}
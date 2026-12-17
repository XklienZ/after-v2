import { initParticle } from "./animations/index.js"
import { GlitchEngine } from "./glitch.js"
import { scan } from "./scanner.js"
import { startIntroCamera } from "./camera.js";
import { points } from "./maskPoints.js";

let hasClicked = false;
let isStarted = false;

const mainFootage = document.querySelector(".main-footage")
const audio = new Audio("/after-v2/assets/backsound.mp3")
audio.loop = true
audio.preload = "auto"

const footages = [
    {
        ids: ["f1-main", "f1-border"],
    },
    {
        ids: ["f2-main", "f2-border"],
    }
]

const sleep = (ms) => new Promise(r=> setTimeout(r, ms))

const canvas = document.getElementById("maskCanvas");
const ctx = canvas.getContext("2d");

const text = "i love you so incredibly much. when i look into your eyes my whole world lights up, my heart skips two beats, and i start to get so fidgety. i love you so so so much."
const mainTextEl = document.querySelector(".main-text")
const cursorTextEl = document.querySelector(".cursor-text")
let index = 0;

const typeText = async () => {
  if (index < text.length) {
    mainTextEl.textContent += text.charAt(index);
    index++;

    let delay = null;

    if (index % 20 === 0) {
      delay = 500;
    } else if (text.charAt(index - 1) === " " && index % 6 === 0) {
      delay = 700;
    } else if (index === text.length){
        setTimeout(() => {
            cursorTextEl.style.display = "none"
        }, 500);
    }

    if (delay !== null) {
      cursorTextEl.classList.remove("typing");
      cursorTextEl.classList.add("sleeping");

      await sleep(delay);

      cursorTextEl.classList.remove("sleeping");
      cursorTextEl.classList.add("typing");
    }

    const randomSpeed = Math.floor(Math.random() * 20) + 60;

    setTimeout(typeText, randomSpeed);
  }
}

const draw = () => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    const dpr = window.devicePixelRatio || 1;

    canvas.width = width * dpr;
    canvas.height = height * dpr;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    
    ctx.fillStyle = "transparent";
    ctx.fillRect(0, 0, width, height);

    const scaleX = width / 600;
    const scaleY = height / 720;

    ctx.beginPath();

    points.forEach(([x, y], index) => {
        const px = x * scaleX;
        const py = y * scaleY;

        if (index === 0) {
            ctx.moveTo(px, py);
        } else {
            ctx.lineTo(px, py);
        }
    });

    ctx.closePath();

    ctx.fillStyle = "#000";
    ctx.fill();

    const mask = canvas.toDataURL("image/png");
    mainFootage.style.setProperty("--mask", `url("${mask}")`);
    document.querySelector(".main-footage-2").style.setProperty("--mask", `url("${mask}")`);
}

const displayImage = async (url, imgElement) => {
  try {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`)
    const blob = await response.blob()
    const objectURL = URL.createObjectURL(blob)
    imgElement.src = objectURL
  } catch (error) {
    console.error("Failed to fetch image:", error)
  }
}

const initImages = async () => {
    try {
        for (const footage of footages) {
            for (const id of footage.ids) {
                await sleep(150)
                const img = document.getElementById(id)

                await displayImage(
                    `./assets/footages/${id}.jpg`,
                    img
                )
            }
        }
    } catch (error) {
        console.error(error)
    }
}

const preloadPromise = initImages();

const main = async () => {
    if (isStarted) return;

    isStarted = true;

    const loadingEl = document.querySelector(".loading");

    if (loadingEl) {
        loadingEl.style.display = "flex";
    }

    const glitch = new GlitchEngine({
        minInterval: 1500,
        maxInterval: 5000,

        minDuration: 100,
        maxDuration: 600,

        shake: true,
        scanlines: true,
        tearing: true
    });

    try {
        const startTime = Date.now();
        await preloadPromise;

        const elapsed = Date.now() - startTime;
        glitch.start();
        glitch.trigger(500);
        draw();
        if (elapsed < 1000) {
            await sleep(1000 - elapsed);
        }
        await Promise.all(
            [...document.querySelectorAll("img")].map(img =>
                img.decode().catch(() => {})
            )
        );
        await audio.play().catch(console.error);
        if (loadingEl) {
            loadingEl.style.display = "none";
        }
        startIntroCamera(audio);   
        initParticle(audio);

        glitch.stop();
        glitch.trigger(500);

        await sleep(50);
        glitch.trigger(300);

        await sleep(300);

        glitch.stop();
        glitch.destroy();

        scan();
        typeText();

    } catch (error) {
        console.error(error);
        isStarted = false;

        if (loadingEl) {
            loadingEl.style.display = "none";
        }

        glitch.stop();
        glitch.destroy();
    }
}

document.addEventListener("contextmenu", (e) => {
    e.preventDefault();
});
document.addEventListener("dragstart", (e) => {
    e.preventDefault();
});

document.addEventListener("selectstart", (e) => {
    e.preventDefault();
});
document.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;

    
});

document.addEventListener("pointermove", (e) => {
    return
});
const playBtn = document.querySelector(".play-overlay")

playBtn.onclick = () => {
    if (hasClicked) return;

    hasClicked = true;
    playBtn.classList.remove("active");

    main();
};
    // main();
    // playBtn.classList.remove("active");
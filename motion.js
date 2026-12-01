// Smooth scrolling, scroll-linked CSS 3D transforms, hover tilt and the WebGL scene loop.
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const root = document.documentElement;
const navbar = document.getElementById("navbar");
const hero = document.getElementById("home");
const heroCopy = document.querySelector(".hero-copy");

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const damp = (current, target, lambda, dt) => current + (target - current) * (1 - Math.exp(-lambda * dt));

const pointer = { x: 0, y: 0 };
window.addEventListener("pointermove", (event) => {
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
}, { passive: true });

let lenis = null;
if (!reducedMotion) {
    import("lenis")
        .then(({ default: Lenis }) => {
            lenis = new Lenis({ autoRaf: false, lerp: 0.09, smoothWheel: true, wheelMultiplier: 0.95 });
        })
        .catch(() => { /* Native scrolling remains as a fallback. */ });
}

// In-page navigation that accounts for the fixed navbar.
document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const hash = link.getAttribute("href");
    const target = hash === "#" ? 0 : document.querySelector(hash);
    if (target === null) return;
    event.preventDefault();
    const top = target === 0 ? 0 : target.getBoundingClientRect().top + window.scrollY - (navbar.offsetHeight + 12);
    if (lenis) {
        lenis.scrollTo(top, { duration: 1.4 });
    } else {
        window.scrollTo({ top, behavior: reducedMotion ? "auto" : "smooth" });
    }
    history.replaceState(null, "", hash);
});

/* Scroll-linked tilt: elements lean back as they approach from below and recede as they leave. */
const docTop = (el) => {
    let top = 0;
    for (let node = el; node; node = node.offsetParent) top += node.offsetTop;
    return top;
};

const tiltItems = [...document.querySelectorAll("[data-tilt]")].map((el) => ({
    el,
    panel: el.dataset.tilt === "panel",
    top: 0,
    height: 0,
    hover: { x: 0, y: 0, on: 0 },
    cur: { rx: 0, ry: 0, z: 0 },
    active: true
}));

const measureTilt = () => {
    tiltItems.forEach((item) => {
        item.top = docTop(item.el);
        item.height = item.el.offsetHeight;
    });
};

if (canHover && !reducedMotion) {
    tiltItems.filter((item) => item.el.hasAttribute("data-tilt-hover")).forEach((item) => {
        item.el.addEventListener("pointermove", (event) => {
            const r = item.el.getBoundingClientRect();
            const x = clamp((event.clientX - r.left) / r.width);
            const y = clamp((event.clientY - r.top) / r.height);
            item.hover.x = x * 2 - 1;
            item.hover.y = y * 2 - 1;
            item.hover.on = 1;
            item.el.style.setProperty("--gx", `${x * 100}%`);
            item.el.style.setProperty("--gy", `${y * 100}%`);
        });
        item.el.addEventListener("pointerleave", () => {
            item.hover.x = 0;
            item.hover.y = 0;
            item.hover.on = 0;
        });
    });
}

measureTilt();
new ResizeObserver(measureTilt).observe(document.body);
window.addEventListener("load", measureTilt);

let scene = null;
const canvas = document.getElementById("scene3d");
if (canvas) {
    import("./scene3d.js")
        .then(({ createScene }) => {
            scene = createScene({ canvas, reducedMotion });
            root.classList.add("scene-ready");
        })
        .catch((error) => {
            root.classList.add("no-webgl");
            console.warn("3D scene unavailable:", error);
        });
}

let lastTime = performance.now();
let lastScroll = window.scrollY;
let heroProgress = -1;

function frame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (lenis) lenis.raf(now);

    const scrollY = window.scrollY;
    const viewH = window.innerHeight;
    const velocity = lenis ? lenis.velocity : (scrollY - lastScroll);
    lastScroll = scrollY;

    if (!reducedMotion) {
        const hp = clamp((scrollY - docTop(hero)) / Math.max(1, hero.offsetHeight * 0.75));
        if (Math.abs(hp - heroProgress) > 0.0005) {
            heroProgress = hp;
            hero.style.setProperty("--hero-p", hp.toFixed(4));
            heroCopy.style.transform = `translate3d(0, ${(-hp * 60).toFixed(2)}px, ${(-hp * 220).toFixed(2)}px) rotateX(${(hp * 16).toFixed(2)}deg)`;
        }

        for (const item of tiltItems) {
            const center = item.top + item.height / 2 - scrollY;
            const inView = center > -item.height && center < viewH + item.height;
            if (!inView && !item.active) continue;

            const d = clamp((center - viewH / 2) / viewH, -1, 1);
            const strength = item.panel ? 14 : 18;
            const targetRx = (d > 0 ? d : d * 0.45) * strength - item.hover.y * 9;
            const targetRy = item.hover.x * 11;
            const targetZ = -Math.abs(d) * (item.panel ? 70 : 110) + item.hover.on * 34;

            const { cur } = item;
            cur.rx = damp(cur.rx, inView ? targetRx : 0, 10, dt);
            cur.ry = damp(cur.ry, inView ? targetRy : 0, 10, dt);
            cur.z = damp(cur.z, inView ? targetZ : 0, 10, dt);
            item.active = inView || Math.abs(cur.rx) + Math.abs(cur.ry) + Math.abs(cur.z) > 0.01;
            item.el.style.transform = `translate3d(0, 0, ${cur.z.toFixed(2)}px) rotateX(${cur.rx.toFixed(3)}deg) rotateY(${cur.ry.toFixed(3)}deg)`;
        }
    }

    if (scene) scene.update(now / 1000, dt, { scrollY, velocity, pointer });

    requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

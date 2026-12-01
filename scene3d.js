// Procedural 3D showcase: computer chip, laptop, smartphone and jet engine.
// Each model is anchored to a DOM ".stage[data-model]" element and animated by scroll progress.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => {
    const t = clamp((v - a) / (b - a));
    return t * t * (3 - 2 * t);
};
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const damp = (current, target, lambda, dt) => lerp(current, target, 1 - Math.exp(-lambda * dt));

function mulberry32(seed) {
    return () => {
        seed |= 0;
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function makeCanvas(width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return [canvas, canvas.getContext("2d")];
}

function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

function roundedRectShape(w, h, r) {
    const s = new THREE.Shape();
    const x = -w / 2;
    const y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
}

function planarUV(geometry, w, h) {
    const pos = geometry.attributes.position;
    const uv = geometry.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
        uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
    }
    uv.needsUpdate = true;
    return geometry;
}

const MONO = '"SFMono-Regular", "JetBrains Mono", Menlo, Consolas, monospace';
const SANS = '"Inter", system-ui, sans-serif';

/* ------------------------------------------------------------------ */
/* COMPUTER CHIP                                                        */
/* ------------------------------------------------------------------ */
function buildChip({ texture }) {
    const object = new THREE.Group();
    const PCB = 2.4;
    const PCB_T = 0.08;
    const PKG = 1.3;
    const pcbTop = PCB_T / 2;
    const LEGS = 12;
    const pitch = (PKG - 0.26) / (LEGS - 1);

    const S = 1024;
    const [baseCanvas, b] = makeCanvas(S, S);
    const [glowCanvas, g] = makeCanvas(S, S);
    const px = (v) => (v / PCB + 0.5) * S;
    const len = (v) => (v / PCB) * S;

    const bg = b.createLinearGradient(0, 0, S, S);
    bg.addColorStop(0, "#14205a");
    bg.addColorStop(1, "#0a1030");
    b.fillStyle = bg;
    b.fillRect(0, 0, S, S);
    b.strokeStyle = "rgba(140, 160, 255, 0.07)";
    b.lineWidth = 1;
    for (let i = 0; i <= S; i += 32) {
        b.beginPath(); b.moveTo(i, 0); b.lineTo(i, S); b.stroke();
        b.beginPath(); b.moveTo(0, i); b.lineTo(S, i); b.stroke();
    }
    g.fillStyle = "#000";
    g.fillRect(0, 0, S, S);

    const rand = mulberry32(11);
    const palette = ["#3fd0ff", "#ff2d95", "#8b7bff"];

    // Traces radiate from each side of the package, some with a 45° jog away from the centre.
    for (let side = 0; side < 4; side++) {
        const angle = side * (Math.PI / 2);
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const map = (u, v) => [px(u * cos - v * sin), px(u * sin + v * cos)];

        for (let i = 0; i < LEGS; i++) {
            const v = -((LEGS - 1) / 2) * pitch + i * pitch;
            const u0 = PKG / 2 + 0.2;
            const u1 = u0 + 0.12 + rand() * 0.28;
            const pts = [[u0, v], [u1, v]];
            let vEnd = v;
            if (i % 2 === 0 && Math.abs(v) > 0.01) {
                const jog = Math.sign(v) * pitch * 0.55;
                pts.push([u1 + Math.abs(jog), v + jog]);
                vEnd = v + jog;
            }
            const uEnd = Math.min(PCB / 2 - 0.08, pts[pts.length - 1][0] + 0.05 + rand() * 0.3);
            pts.push([uEnd, vEnd]);

            const color = palette[(i + side) % palette.length];
            for (const [ctx, stroke, width, blur] of [
                [b, "rgba(214, 178, 92, 0.55)", 6, 0],
                [g, color, 5, 14]
            ]) {
                ctx.save();
                ctx.strokeStyle = stroke;
                ctx.fillStyle = stroke;
                ctx.lineWidth = width;
                ctx.lineCap = "round";
                ctx.lineJoin = "round";
                ctx.shadowColor = color;
                ctx.shadowBlur = blur;
                ctx.beginPath();
                pts.forEach(([u, w], index) => {
                    const [x, y] = map(u, w);
                    index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
                });
                ctx.stroke();
                const [ex, ey] = map(uEnd, vEnd);
                ctx.beginPath();
                ctx.arc(ex, ey, 9, 0, TAU);
                ctx.fill();
                ctx.restore();
            }

            // Solder pads under the leg feet.
            const [padX, padY] = map(PKG / 2 + 0.19, v);
            const padW = len(cos !== 0 ? 0.1 : 0.06);
            const padH = len(cos !== 0 ? 0.06 : 0.1);
            b.fillStyle = "#e3bb62";
            b.fillRect(padX - padW / 2, padY - padH / 2, padW, padH);
        }
    }

    // Silkscreen outline and label.
    b.strokeStyle = "rgba(255, 255, 255, 0.35)";
    b.lineWidth = 3;
    const silk = len(PKG + 0.52);
    b.strokeRect(S / 2 - silk / 2, S / 2 - silk / 2, silk, silk);
    b.fillStyle = "rgba(255, 255, 255, 0.55)";
    b.font = `600 26px ${SANS}`;
    b.textAlign = "center";
    b.fillText("INNOVARA · IX-24", S / 2, S / 2 + silk / 2 + 40);

    const pcbMat = new THREE.MeshStandardMaterial({
        map: texture(baseCanvas),
        emissiveMap: texture(glowCanvas),
        emissive: 0xffffff,
        emissiveIntensity: 1.1,
        roughness: 0.42,
        metalness: 0.35
    });
    const pcb = new THREE.Mesh(new RoundedBoxGeometry(PCB, PCB_T, PCB, 3, 0.035), pcbMat);
    object.add(pcb);

    // Glowing silicon die, revealed when the package lifts off.
    const [dieCanvas, d] = makeCanvas(256, 256);
    d.fillStyle = "#070a18";
    d.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 4; x++) {
            const grad = d.createLinearGradient(0, 0, 256, 256);
            grad.addColorStop(0, (x + y) % 2 ? "#3fd0ff" : "#8b7bff");
            grad.addColorStop(1, "#ff2d95");
            d.fillStyle = grad;
            d.shadowColor = "#7aa8ff";
            d.shadowBlur = 18;
            d.fillRect(18 + x * 58, 18 + y * 58, 46, 46);
        }
    }
    const dieMat = new THREE.MeshBasicMaterial({ map: texture(dieCanvas), toneMapped: false });
    const die = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.78), dieMat);
    die.rotation.x = -Math.PI / 2;
    die.position.y = pcbTop + 0.002;
    object.add(die);

    const pkgGroup = new THREE.Group();
    object.add(pkgGroup);

    const pkgMat = new THREE.MeshPhysicalMaterial({ color: 0x15171f, roughness: 0.4, metalness: 0.15, clearcoat: 0.6, clearcoatRoughness: 0.3 });
    const pkg = new THREE.Mesh(new RoundedBoxGeometry(PKG, 0.16, PKG, 4, 0.035), pkgMat);
    pkg.position.y = pcbTop + 0.03 + 0.08;
    pkgGroup.add(pkg);

    // Brushed, engraved heat spreader.
    const [ihsCanvas, h] = makeCanvas(512, 512);
    const metal = h.createLinearGradient(0, 0, 512, 512);
    metal.addColorStop(0, "#e9ebf2");
    metal.addColorStop(0.5, "#b9bfcc");
    metal.addColorStop(1, "#dfe3ec");
    h.fillStyle = metal;
    h.fillRect(0, 0, 512, 512);
    const noise = mulberry32(3);
    for (let i = 0; i < 900; i++) {
        h.strokeStyle = `rgba(${noise() > 0.5 ? "255,255,255" : "90,96,110"}, ${0.05 + noise() * 0.07})`;
        const y = noise() * 512;
        h.beginPath(); h.moveTo(0, y); h.lineTo(512, y + noise() * 4 - 2); h.stroke();
    }
    h.textAlign = "center";
    h.font = `800 64px ${SANS}`;
    h.fillStyle = "rgba(255,255,255,0.7)";
    h.fillText("INNOVARA", 258, 252);
    h.fillStyle = "#4a5063";
    h.fillText("INNOVARA", 256, 250);
    h.font = `600 26px ${MONO}`;
    h.fillText("IX-24 · 3nm · 2026", 256, 300);
    h.beginPath();
    h.moveTo(40, 40); h.lineTo(80, 40); h.lineTo(40, 80); h.closePath();
    h.fill();
    const ihsMat = new THREE.MeshStandardMaterial({ map: texture(ihsCanvas), metalness: 1, roughness: 0.3 });
    const ihs = new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.04, 1.0, 3, 0.015), ihsMat);
    ihs.position.y = pkg.position.y + 0.08 + 0.02;
    pkgGroup.add(ihs);

    // Gull-wing legs (sloped shoulder + flat foot) on all four sides.
    const legMat = new THREE.MeshStandardMaterial({ color: 0xe2b85a, metalness: 1, roughness: 0.25 });
    const legs = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), legMat, LEGS * 4 * 2);
    const dummy = new THREE.Object3D();
    const sideMatrix = new THREE.Matrix4();
    const yTop = pkg.position.y - 0.02;
    const yFoot = pcbTop + 0.012;
    const run = 0.15;
    const slope = Math.atan2(yTop - yFoot, run);
    const slopeLen = Math.hypot(yTop - yFoot, run);
    let index = 0;
    for (let side = 0; side < 4; side++) {
        sideMatrix.makeRotationY(side * (Math.PI / 2));
        for (let i = 0; i < LEGS; i++) {
            const v = -((LEGS - 1) / 2) * pitch + i * pitch;
            dummy.position.set(PKG / 2 + run / 2, (yTop + yFoot) / 2, v);
            dummy.rotation.set(0, 0, -slope);
            dummy.scale.set(slopeLen, 0.022, 0.045);
            dummy.updateMatrix();
            legs.setMatrixAt(index++, dummy.matrix.clone().premultiply(sideMatrix));

            dummy.position.set(PKG / 2 + run + 0.035, yFoot, v);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(0.08, 0.022, 0.045);
            dummy.updateMatrix();
            legs.setMatrixAt(index++, dummy.matrix.clone().premultiply(sideMatrix));
        }
    }
    legs.instanceMatrix.needsUpdate = true;
    pkgGroup.add(legs);

    return {
        object,
        fit: 0.95,
        update(pivot, p, t) {
            const explode = smooth(0.06, 0.65, p);
            pkgGroup.position.y = explode * 0.8 + Math.sin(t * 1.6) * 0.012;
            pkgGroup.rotation.x = explode * 0.22;
            pkgGroup.rotation.z = -explode * 0.16;
            pcbMat.emissiveIntensity = 0.85 + Math.sin(t * 2.2) * 0.3 + explode * 0.9;
            pivot.rotation.x = 0.62 + explode * 0.12;
            pivot.rotation.y = -0.55 + t * 0.12 + p * 1.1;
            pivot.rotation.z = 0;
        }
    };
}

/* ------------------------------------------------------------------ */
/* LAPTOP                                                               */
/* ------------------------------------------------------------------ */
const CODE = [
    [["import ", "#c084fc"], ["{ deploy } ", "#e2e8f0"], ["from ", "#c084fc"], ['"@innovara/cloud"', "#86efac"], [";", "#e2e8f0"]],
    [],
    [["const ", "#c084fc"], ["team ", "#7dd3fc"], ["= ", "#e2e8f0"], ["await ", "#c084fc"], ["hire", "#fcd34d"], ["({", "#e2e8f0"]],
    [["  role: ", "#e2e8f0"], ['"Senior Full-Stack Engineer"', "#86efac"], [",", "#e2e8f0"]],
    [["  type: ", "#e2e8f0"], ['["contract", "permanent"]', "#86efac"], [",", "#e2e8f0"]],
    [["  onboarding: ", "#e2e8f0"], ['"fast"', "#86efac"], [",", "#e2e8f0"]],
    [["});", "#e2e8f0"]],
    [],
    [["await ", "#c084fc"], ["team", "#7dd3fc"], [".", "#e2e8f0"], ["build", "#fcd34d"], ["(product, {", "#e2e8f0"]],
    [["  quality: ", "#e2e8f0"], ['"built-in"', "#86efac"], [", scale: ", "#e2e8f0"], ['"global"', "#86efac"]],
    [["});", "#e2e8f0"]],
    [],
    [["deploy", "#fcd34d"], ["(product); ", "#e2e8f0"], ["// shipped", "#64748b"]]
];
const CODE_LENGTH = CODE.reduce((sum, line) => sum + line.reduce((s, [text]) => s + text.length, 0) + 1, 0);

function drawCodeScreen(ctx, w, h, chars, blink) {
    ctx.fillStyle = "#0b1020";
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = "#131b38";
    ctx.fillRect(0, 0, w, 46);
    ["#ff5f57", "#febc2e", "#28c840"].forEach((color, i) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(26 + i * 24, 23, 7, 0, TAU);
        ctx.fill();
    });
    ctx.fillStyle = "#0b1020";
    roundRectPath(ctx, 120, 10, 190, 40, 10);
    ctx.fill();
    ctx.fillStyle = "#c7d2fe";
    ctx.font = `500 18px ${SANS}`;
    ctx.textBaseline = "middle";
    ctx.fillText("deliver.ts", 146, 31);

    ctx.fillStyle = "#0e1530";
    ctx.fillRect(0, 46, 178, h - 46);
    ["▾ src", "   team.ts", "   deliver.ts", "   cloud.ts", "▸ tests", "  README.md"].forEach((name, i) => {
        if (i === 2) {
            ctx.fillStyle = "rgba(139, 92, 246, 0.25)";
            ctx.fillRect(0, 70 + i * 32, 178, 30);
        }
        ctx.fillStyle = i === 2 ? "#e0e7ff" : "#7c87b8";
        ctx.font = `500 17px ${SANS}`;
        ctx.fillText(name, 16, 85 + i * 32);
    });

    ctx.font = `20px ${MONO}`;
    let budget = chars;
    let cursor = null;
    const x0 = 236;
    const lh = 31;
    CODE.forEach((line, row) => {
        const y = 84 + row * lh;
        ctx.fillStyle = "#3b4570";
        ctx.textAlign = "right";
        ctx.fillText(String(row + 1), 214, y);
        ctx.textAlign = "left";
        if (budget <= 0) return;
        let x = x0;
        for (const [text, color] of line) {
            if (budget <= 0) break;
            const part = text.slice(0, budget);
            ctx.fillStyle = color;
            ctx.fillText(part, x, y);
            x += ctx.measureText(part).width;
            budget -= part.length;
        }
        budget -= 1;
        cursor = [x, y];
    });

    const done = chars >= CODE_LENGTH;
    if (cursor && blink && !done) {
        ctx.fillStyle = "#c4b5fd";
        ctx.fillRect(cursor[0] + 2, cursor[1] - 12, 11, 24);
    }

    ctx.fillStyle = "#080c1a";
    ctx.fillRect(178, h - 104, w - 178, 104);
    ctx.fillStyle = "rgba(139, 92, 246, 0.4)";
    ctx.fillRect(178, h - 104, w - 178, 2);
    ctx.font = `18px ${MONO}`;
    ctx.fillStyle = "#94a3b8";
    ctx.fillText("$ innovara deploy --regions=global", 200, h - 72);
    ctx.fillStyle = done ? "#4ade80" : "#fcd34d";
    ctx.fillText(done ? "✔ Deployed to 3 regions in 42s" : "● Building…", 200, h - 38);
}

function buildLaptop({ texture, state }) {
    const object = new THREE.Group();
    const W = 2.0;
    const D = 1.4;
    const T = 0.07;

    const aluminium = new THREE.MeshStandardMaterial({ color: 0xc8ccd6, metalness: 0.92, roughness: 0.3 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x14161d, metalness: 0.3, roughness: 0.6 });

    const base = new THREE.Mesh(new RoundedBoxGeometry(W, T, D, 4, 0.03), aluminium);
    base.position.y = T / 2;
    object.add(base);

    const deck = new THREE.Mesh(new THREE.PlaneGeometry(1.76, 0.66), dark);
    deck.rotation.x = -Math.PI / 2;
    deck.position.set(0, T + 0.0015, -0.2);
    object.add(deck);

    const keyMat = new THREE.MeshStandardMaterial({ color: 0x1d2029, metalness: 0.2, roughness: 0.55 });
    const keys = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 2, 0.15), keyMat, 13 * 4 + 9);
    const dummy = new THREE.Object3D();
    let k = 0;
    const step = 0.13;
    for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 13; col++) {
            dummy.position.set(-0.78 + col * step, T + 0.008, -0.47 + row * step);
            dummy.scale.set(0.11, 0.014, 0.11);
            dummy.updateMatrix();
            keys.setMatrixAt(k++, dummy.matrix);
        }
    }
    const lastRow = [-0.78, -0.65, -0.52, -0.39, 0, 0.39, 0.52, 0.65, 0.78];
    lastRow.forEach((x) => {
        dummy.position.set(x, T + 0.008, -0.47 + 4 * step);
        dummy.scale.set(x === 0 ? 0.64 : 0.11, 0.014, 0.11);
        dummy.updateMatrix();
        keys.setMatrixAt(k++, dummy.matrix);
    });
    keys.instanceMatrix.needsUpdate = true;
    object.add(keys);

    const pad = new THREE.Mesh(new RoundedBoxGeometry(0.72, 0.006, 0.42, 2, 0.003), new THREE.MeshStandardMaterial({ color: 0xb4b8c4, metalness: 0.85, roughness: 0.22 }));
    pad.position.set(0, T + 0.001, 0.43);
    object.add(pad);

    const lid = new THREE.Group();
    lid.position.set(0, T, -D / 2 + 0.02);
    object.add(lid);

    const LH = 1.3;
    const lidBody = new THREE.Mesh(new RoundedBoxGeometry(W, LH, 0.04, 4, 0.018), aluminium);
    lidBody.position.set(0, LH / 2, -0.02);
    lid.add(lidBody);

    const bezel = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.04, LH - 0.04), new THREE.MeshPhysicalMaterial({ color: 0x050608, roughness: 0.15, clearcoat: 1 }));
    bezel.position.set(0, LH / 2, 0.0012);
    lid.add(bezel);

    const SW = 1024;
    const SH = 624;
    const [screenCanvas, sctx] = makeCanvas(SW, SH);
    drawCodeScreen(sctx, SW, SH, state.reducedMotion ? CODE_LENGTH : 0, false);
    const screenTex = texture(screenCanvas);
    const screenMat = new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false, color: 0x000000 });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.84, 1.12), screenMat);
    screen.position.set(0, LH / 2 + 0.03, 0.0025);
    lid.add(screen);

    const OPEN = -0.28;
    const CLOSED = Math.PI / 2 - 0.004;
    lid.rotation.x = OPEN;
    object.position.set(0, -0.5, 0.15);

    let typingStart = -1;
    let lastDraw = -1;

    return {
        object,
        fit: 1.2,
        update(pivot, p, t) {
            const open = easeOutCubic(smooth(0.1, 0.42, p));
            lid.rotation.x = lerp(CLOSED, OPEN, open);
            screenMat.color.setScalar(smooth(0.55, 1, open));

            pivot.rotation.x = lerp(0.55, 0.32, open);
            pivot.rotation.y = lerp(-1.05, -0.32, smooth(0.05, 0.5, p)) + smooth(0.5, 1, p) * 0.55;
            pivot.rotation.z = 0;

            if (!state.reducedMotion && open > 0.9) {
                if (typingStart < 0) typingStart = t;
                if (t - lastDraw > 0.08) {
                    lastDraw = t;
                    const cycle = (t - typingStart) % 14;
                    const chars = Math.floor(cycle * 32);
                    drawCodeScreen(sctx, SW, SH, chars, Math.floor(t * 2.5) % 2 === 0);
                    screenTex.needsUpdate = true;
                }
            }
        }
    };
}

/* ------------------------------------------------------------------ */
/* SMARTPHONE (iPhone style)                                            */
/* ------------------------------------------------------------------ */
function drawPhoneScreen(ctx, w, h) {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#1e1b4b");
    bg.addColorStop(0.55, "#312e81");
    bg.addColorStop(1, "#831843");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const orb = ctx.createRadialGradient(w * 0.85, h * 0.12, 10, w * 0.85, h * 0.12, w * 0.8);
    orb.addColorStop(0, "rgba(255, 45, 149, 0.55)");
    orb.addColorStop(1, "rgba(255, 45, 149, 0)");
    ctx.fillStyle = orb;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = "#fff";
    ctx.textBaseline = "middle";
    ctx.font = `700 26px ${SANS}`;
    ctx.fillText("9:41", 44, 52);
    ctx.fillRect(w - 110, 44, 26, 16);
    ctx.fillRect(w - 76, 44, 34, 16);

    ctx.font = `600 22px ${SANS}`;
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.fillText("Good morning", 40, 140);
    ctx.font = `800 44px ${SANS}`;
    ctx.fillStyle = "#fff";
    ctx.fillText("Delivery hub", 40, 190);

    const card = (x, y, cw, ch) => {
        ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
        roundRectPath(ctx, x, y, cw, ch, 28);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.18)";
        ctx.lineWidth = 2;
        ctx.stroke();
    };

    card(32, 240, w - 64, 300);
    ctx.font = `600 22px ${SANS}`;
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.fillText("Sprint velocity", 60, 284);
    ctx.font = `800 46px ${SANS}`;
    ctx.fillStyle = "#fff";
    ctx.fillText("+38%", 60, 336);
    const pts = [0.75, 0.62, 0.68, 0.5, 0.55, 0.36, 0.42, 0.24, 0.18];
    const gx = 60;
    const gw = w - 120;
    const gy = 380;
    const gh = 130;
    const line = ctx.createLinearGradient(gx, 0, gx + gw, 0);
    line.addColorStop(0, "#7dd3fc");
    line.addColorStop(1, "#ff6ec7");
    ctx.beginPath();
    pts.forEach((v, i) => {
        const x = gx + (i / (pts.length - 1)) * gw;
        const y = gy + v * gh;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    });
    ctx.strokeStyle = line;
    ctx.lineWidth = 6;
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.lineTo(gx + gw, gy + gh);
    ctx.lineTo(gx, gy + gh);
    const fill = ctx.createLinearGradient(0, gy, 0, gy + gh);
    fill.addColorStop(0, "rgba(255, 110, 199, 0.35)");
    fill.addColorStop(1, "rgba(255, 110, 199, 0)");
    ctx.fillStyle = fill;
    ctx.fill();

    const tile = (x, label, value) => {
        card(x, 568, (w - 88) / 2, 170);
        ctx.font = `600 20px ${SANS}`;
        ctx.fillStyle = "rgba(255,255,255,0.7)";
        ctx.fillText(label, x + 26, 610);
        ctx.font = `800 40px ${SANS}`;
        ctx.fillStyle = "#fff";
        ctx.fillText(value, x + 26, 670);
    };
    tile(32, "Uptime", "99.99%");
    tile(56 + (w - 88) / 2, "Deploys", "128");

    card(32, 766, w - 64, 200);
    ctx.font = `600 22px ${SANS}`;
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.fillText("Team capacity", 60, 808);
    [0.55, 0.8, 0.65, 0.95, 0.72, 0.88, 0.6].forEach((v, i) => {
        const bw = 36;
        const x = 60 + i * ((w - 150) / 6);
        const bh = v * 110;
        const grad = ctx.createLinearGradient(0, 940 - bh, 0, 940);
        grad.addColorStop(0, "#c4b5fd");
        grad.addColorStop(1, "#6366f1");
        ctx.fillStyle = grad;
        roundRectPath(ctx, x, 940 - bh, bw, bh, 10);
        ctx.fill();
    });

    ctx.fillStyle = "rgba(255,255,255,0.85)";
    roundRectPath(ctx, w / 2 - 80, h - 34, 160, 10, 5);
    ctx.fill();
}

function buildPhone({ texture }) {
    const object = new THREE.Group();
    const W = 0.95;
    const H = 1.96;
    const R = 0.17;
    const DEPTH = 0.09;
    const BT = 0.025;
    const front = DEPTH / 2 + BT;

    const frameMat = new THREE.MeshPhysicalMaterial({ color: 0x3a3f5c, metalness: 0.85, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15 });
    const bodyGeo = new THREE.ExtrudeGeometry(roundedRectShape(W, H, R), {
        depth: DEPTH,
        bevelEnabled: true,
        bevelThickness: BT,
        bevelSize: 0.02,
        bevelSegments: 6,
        curveSegments: 28
    });
    bodyGeo.center();
    object.add(new THREE.Mesh(bodyGeo, frameMat));

    const glass = new THREE.Mesh(
        new THREE.ShapeGeometry(roundedRectShape(W + 0.02, H + 0.02, R + 0.01), 28),
        new THREE.MeshPhysicalMaterial({ color: 0x040408, roughness: 0.05, metalness: 0.1, clearcoat: 1 })
    );
    glass.position.z = front + 0.0008;
    object.add(glass);

    const SW = 512;
    const SH = 1080;
    const [screenCanvas, sctx] = makeCanvas(SW, SH);
    drawPhoneScreen(sctx, SW, SH);
    const sw = W - 0.06;
    const sh = H - 0.06;
    const screen = new THREE.Mesh(
        planarUV(new THREE.ShapeGeometry(roundedRectShape(sw, sh, R - 0.03), 28), sw, sh),
        new THREE.MeshBasicMaterial({ map: texture(screenCanvas), toneMapped: false })
    );
    screen.position.z = front + 0.0016;
    object.add(screen);

    const island = new THREE.Mesh(new THREE.ShapeGeometry(roundedRectShape(0.27, 0.075, 0.0375), 12), new THREE.MeshBasicMaterial({ color: 0x000000 }));
    island.position.set(0, H / 2 - 0.1, front + 0.0024);
    object.add(island);

    const buttonMat = new THREE.MeshStandardMaterial({ color: 0x4a4f6a, metalness: 0.9, roughness: 0.3 });
    [[W / 2 + 0.02, 0.35, 0.22], [-W / 2 - 0.02, 0.5, 0.1], [-W / 2 - 0.02, 0.3, 0.16], [-W / 2 - 0.02, 0.1, 0.16]].forEach(([x, y, len]) => {
        const button = new THREE.Mesh(new RoundedBoxGeometry(0.025, len, 0.05, 2, 0.01), buttonMat);
        button.position.set(x, y, 0);
        object.add(button);
    });

    // Camera plateau on the back (top-left when viewed from behind).
    const backZ = -front;
    const bumpGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.44, 0.44, 0.1), {
        depth: 0.02, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 4, curveSegments: 20
    });
    bumpGeo.center();
    const bump = new THREE.Mesh(bumpGeo, new THREE.MeshPhysicalMaterial({ color: 0x343954, metalness: 0.6, roughness: 0.22, clearcoat: 1 }));
    const bumpX = W / 2 - 0.28;
    const bumpY = H / 2 - 0.3;
    bump.position.set(bumpX, bumpY, backZ - 0.012);
    object.add(bump);

    const ringMat = new THREE.MeshStandardMaterial({ color: 0x9aa0b4, metalness: 1, roughness: 0.2 });
    const lensMat = new THREE.MeshPhysicalMaterial({ color: 0x0a0f2a, metalness: 0.2, roughness: 0.02, clearcoat: 1, iridescence: 0.8 });
    const lensZ = backZ - 0.03;
    [[0.09, 0.09], [0.09, -0.09], [-0.09, 0]].forEach(([dx, dy]) => {
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.082, 0.03, 32), ringMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(bumpX + dx, bumpY + dy, lensZ - 0.01);
        object.add(ring);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.06, 32), lensMat);
        lens.rotation.y = Math.PI;
        lens.position.set(bumpX + dx, bumpY + dy, lensZ - 0.0255);
        object.add(lens);
    });
    const flash = new THREE.Mesh(new THREE.CircleGeometry(0.025, 20), new THREE.MeshBasicMaterial({ color: 0xfff3d6 }));
    flash.rotation.y = Math.PI;
    flash.position.set(bumpX - 0.1, bumpY + 0.12, backZ - 0.0335);
    object.add(flash);

    return {
        object,
        fit: 1.35,
        update(pivot, p, t) {
            const turn = easeInOut(smooth(0.12, 0.52, p));
            pivot.rotation.y = lerp(Math.PI + 0.55, 0.38, turn) - smooth(0.55, 1, p) * 0.7;
            pivot.rotation.z = lerp(0.14, -0.06, turn);
            pivot.rotation.x = 0.06 + Math.sin(t * 0.8) * 0.04;
        }
    };
}

/* ------------------------------------------------------------------ */
/* JET ENGINE (turbofan)                                                */
/* ------------------------------------------------------------------ */
function lathe(points, material, segments = 72) {
    return new THREE.Mesh(new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), segments), material);
}

function buildEngine({ state }) {
    const object = new THREE.Group();
    const axis = new THREE.Group();
    axis.rotation.x = Math.PI / 2;
    object.add(axis);
    const core = new THREE.Group();
    core.position.y = 0.34;
    axis.add(core);

    const cowlMat = new THREE.MeshPhysicalMaterial({ color: 0xeef1f8, metalness: 0.35, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12 });
    const chrome = new THREE.MeshStandardMaterial({ color: 0xdfe3ea, metalness: 1, roughness: 0.14 });
    const ductMat = new THREE.MeshStandardMaterial({ color: 0x2a2f3d, metalness: 0.6, roughness: 0.45, side: THREE.DoubleSide });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x3b4152, metalness: 0.9, roughness: 0.35 });
    const titanium = new THREE.MeshStandardMaterial({ color: 0xaab1c2, metalness: 1, roughness: 0.28, side: THREE.DoubleSide });

    core.add(lathe([[0.8, -1.0], [0.86, -0.8], [0.91, -0.5], [0.94, -0.15], [0.95, 0.2], [0.94, 0.55], [0.91, 0.8], [0.87, 0.95]], cowlMat));
    core.add(lathe([[0.87, 0.95], [0.85, 1.0], [0.82, 1.03], [0.79, 1.04], [0.765, 1.02], [0.752, 0.97], [0.75, 0.88]], chrome));
    core.add(lathe([[0.75, 0.88], [0.75, 0.4], [0.74, -0.2], [0.72, -0.7], [0.74, -0.98], [0.77, -1.01], [0.8, -1.0]], ductMat));

    // Accent stripe around the cowl.
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.952, 0.012, 12, 96), new THREE.MeshStandardMaterial({ color: 0x5b5ff0, metalness: 0.5, roughness: 0.3, emissive: 0x3b2fd0, emissiveIntensity: 0.5 }));
    stripe.rotation.x = Math.PI / 2;
    stripe.position.y = 0.2;
    core.add(stripe);

    const backDisk = new THREE.Mesh(new THREE.CircleGeometry(0.75, 64), new THREE.MeshStandardMaterial({ color: 0x0b0d14, roughness: 0.8 }));
    backDisk.rotation.x = -Math.PI / 2;
    backDisk.position.y = 0.42;
    core.add(backDisk);

    const fan = new THREE.Group();
    fan.position.y = 0.6;
    core.add(fan);

    const BLADES = 22;
    const R0 = 0.28;
    const R1 = 0.745;
    const bladeGeo = new THREE.BoxGeometry(R1 - R0, 0.012, 0.15, 10, 1, 1);
    bladeGeo.translate((R0 + R1) / 2, 0, 0);
    const bp = bladeGeo.attributes.position;
    for (let i = 0; i < bp.count; i++) {
        const x = bp.getX(i);
        const f = (x - R0) / (R1 - R0);
        const z = bp.getZ(i) * (1 + f * 0.6);
        const y = bp.getY(i);
        const a = lerp(1.05, 0.45, f);
        bp.setXYZ(i, x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a));
    }
    bladeGeo.computeVertexNormals();
    const blades = new THREE.InstancedMesh(bladeGeo, titanium, BLADES);
    const m = new THREE.Matrix4();
    for (let i = 0; i < BLADES; i++) {
        blades.setMatrixAt(i, m.makeRotationY((i / BLADES) * TAU));
    }
    blades.instanceMatrix.needsUpdate = true;
    fan.add(blades);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.14, 48), darkMetal);
    hub.position.y = -0.03;
    fan.add(hub);

    // Spinner cone with a painted spiral so rotation is visible.
    const [spiralCanvas, s] = makeCanvas(256, 256);
    s.fillStyle = "#1b1f2b";
    s.fillRect(0, 0, 256, 256);
    s.fillStyle = "#f3f4f8";
    s.beginPath();
    for (let y = 0; y <= 256; y += 4) s.lineTo(64 + (y / 256) * 128, y);
    for (let y = 256; y >= 0; y -= 4) s.lineTo(96 + (y / 256) * 128, y);
    s.fill();
    const spiralTex = new THREE.CanvasTexture(spiralCanvas);
    spiralTex.colorSpace = THREE.SRGBColorSpace;
    const spinner = lathe([[0.3, 0.04], [0.29, 0.12], [0.25, 0.25], [0.18, 0.36], [0.1, 0.43], [0.03, 0.47], [0.001, 0.48]], new THREE.MeshStandardMaterial({ map: spiralTex, metalness: 0.6, roughness: 0.3 }), 64);
    fan.add(spinner);

    core.add(lathe([[0.36, -1.42], [0.4, -1.25], [0.44, -1.05], [0.46, -0.85], [0.46, 0.42]], darkMetal));
    core.add(lathe([[0.001, -1.74], [0.06, -1.66], [0.16, -1.52], [0.24, -1.38], [0.3, -1.25]], darkMetal));

    const glowMat = new THREE.MeshBasicMaterial({ color: 0xff3fa4, toneMapped: false });
    const glow = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.018, 12, 80), glowMat);
    glow.rotation.x = Math.PI / 2;
    glow.position.y = -1.42;
    core.add(glow);
    const glowInner = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.012, 12, 80), new THREE.MeshBasicMaterial({ color: 0x8b7bff, toneMapped: false }));
    glowInner.rotation.x = Math.PI / 2;
    glowInner.position.y = -1.3;
    core.add(glowInner);

    let fanSpeed = 4;
    const glowColor = new THREE.Color();

    return {
        object,
        fit: 1.45,
        update(pivot, p, t, dt) {
            pivot.rotation.y = lerp(0.55, -1.25, easeInOut(smooth(0.08, 0.92, p)));
            pivot.rotation.x = 0.2;
            pivot.rotation.z = 0;
            if (!state.reducedMotion) {
                fanSpeed = damp(fanSpeed, 4 + Math.min(40, Math.abs(state.velocity) * 0.9), 3, dt);
                fan.rotation.y += fanSpeed * dt;
            }
            const pulse = 0.75 + Math.sin(t * 3) * 0.25;
            glowMat.color.copy(glowColor.set(0xff3fa4).multiplyScalar(0.6 + pulse * 0.8 + Math.min(1, Math.abs(state.velocity) * 0.04)));
        }
    };
}

/* ------------------------------------------------------------------ */
/* INTEGRATION HUB (isometric app icons)                                */
/* ------------------------------------------------------------------ */
const easeOutBack = (t) => {
    const c1 = 1.5;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

function iconBackground(ctx, s, stops) {
    const grad = ctx.createLinearGradient(0, 0, s, s);
    stops.forEach((color, i) => grad.addColorStop(i / (stops.length - 1), color));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);
    const shine = ctx.createRadialGradient(s * 0.3, s * 0.25, 10, s * 0.3, s * 0.25, s * 0.7);
    shine.addColorStop(0, "rgba(255,255,255,0.35)");
    shine.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = shine;
    ctx.fillRect(0, 0, s, s);
}

function buildHub({ texture, state }) {
    const object = new THREE.Group();
    const RING = 2.55;
    const TILE = 0.9;
    const TILE_TOP = 0.11;
    const PED_H = 0.3;
    const PLATFORM_HALF = 1.15;
    const glossy = (options) => new THREE.MeshPhysicalMaterial({ roughness: 0.28, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.1, ...options });
    const palette = state.theme === "dark"
        ? { slab: 0x2a3252, socket: 0x070a16, grid: "rgba(167, 139, 250, 0.6)", dot: 0x7c6fd6, pop: 0x343d63, shadow: "0, 0, 0", shadowAlpha: 0.75 }
        : { slab: 0xe3e6ee, socket: 0x23283d, grid: "rgba(120, 128, 170, 0.75)", dot: 0x8a90b4, pop: 0xf1f3f8, shadow: "20, 24, 60", shadowAlpha: 0.5 };
    const greyMat = new THREE.MeshPhysicalMaterial({ color: palette.slab, roughness: 0.42, metalness: 0.04, clearcoat: 0.5, clearcoatRoughness: 0.35 });

    // Dotted isometric floor grid fading out radially.
    const [floorCanvas, f] = makeCanvas(1024, 1024);
    const cell = 1024 / 7.2;
    f.strokeStyle = palette.grid;
    f.lineWidth = 3;
    f.setLineDash([3, 12]);
    for (let i = -4; i <= 4; i++) {
        const v = 512 + (i + 0.5) * cell;
        f.beginPath(); f.moveTo(v, 0); f.lineTo(v, 1024); f.stroke();
        f.beginPath(); f.moveTo(0, v); f.lineTo(1024, v); f.stroke();
    }
    f.globalCompositeOperation = "destination-in";
    const fade = f.createRadialGradient(512, 512, 80, 512, 512, 512);
    fade.addColorStop(0, "rgba(0,0,0,0.85)");
    fade.addColorStop(0.7, "rgba(0,0,0,0.4)");
    fade.addColorStop(1, "rgba(0,0,0,0)");
    f.fillStyle = fade;
    f.fillRect(0, 0, 1024, 1024);
    const floor = new THREE.Mesh(
        new THREE.CircleGeometry(3.6, 96),
        new THREE.MeshBasicMaterial({ map: texture(floorCanvas), transparent: true, depthWrite: false, toneMapped: false })
    );
    floor.rotation.x = -Math.PI / 2;
    object.add(floor);

    // Central grey platform with a dark socket and the floating Innovara app tile.
    const platform = new THREE.Mesh(new RoundedBoxGeometry(PLATFORM_HALF * 2, 0.36, PLATFORM_HALF * 2, 5, 0.12), greyMat);
    platform.position.y = 0.18;
    object.add(platform);
    const socket = new THREE.Mesh(new RoundedBoxGeometry(1.56, 0.05, 1.56, 4, 0.024), new THREE.MeshPhysicalMaterial({ color: palette.socket, roughness: 0.3, clearcoat: 1 }));
    socket.position.y = 0.36 - 0.012;
    object.add(socket);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x8b7bff, toneMapped: false });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.016, 12, 96), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.385;
    object.add(ring);

    const [logoCanvas, l] = makeCanvas(512, 512);
    iconBackground(l, 512, ["#ffffff", "#eef2ff"]);
    const logoTex = texture(logoCanvas);
    const logo = new Image();
    logo.onload = () => {
        const w = 330;
        const h = (w * logo.naturalHeight) / logo.naturalWidth;
        l.drawImage(logo, 256 - w / 2, 256 - h / 2, w, h);
        logoTex.needsUpdate = true;
    };
    logo.src = "logo.png";
    const hubTile = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.28, 1.1, 5, 0.14), glossy({ map: logoTex }));
    const HUB_Y = 0.38 + 0.14 + 0.22;
    hubTile.position.y = HUB_Y;
    object.add(hubTile);

    const tileGeo = new RoundedBoxGeometry(TILE, 0.22, TILE, 5, 0.11);
    const makeTile = (draw) => {
        const [c, ctx] = makeCanvas(512, 512);
        draw(ctx, 512);
        return new THREE.Mesh(tileGeo, glossy({ map: texture(c) }));
    };
    const at = (mesh, x, y, z) => {
        mesh.position.set(x, y, z);
        return mesh;
    };

    const icons = [
        // Calendar
        () => {
            const g = new THREE.Group();
            g.add(makeTile((ctx, s) => {
                iconBackground(ctx, s, ["#ffffff", "#e8ecf7"]);
                const head = ctx.createLinearGradient(0, 0, 0, 200);
                head.addColorStop(0, "#f43f5e");
                head.addColorStop(1, "#e11d48");
                ctx.fillStyle = head;
                ctx.fillRect(0, 0, s, 200);
                ctx.fillStyle = "#fff";
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.font = `800 62px ${SANS}`;
                ctx.fillText("DEC", 256, 150);
                ctx.fillStyle = "#1f2937";
                ctx.font = `900 180px ${SANS}`;
                ctx.fillText("24", 256, 318);
            }));
            const ringMetal = new THREE.MeshStandardMaterial({ color: 0xd4d8e2, metalness: 1, roughness: 0.2 });
            [-0.18, 0.18].forEach((x) => {
                const r = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.016, 10, 28), ringMetal);
                r.rotation.y = Math.PI / 2;
                g.add(at(r, x, TILE_TOP + 0.01, -0.3));
            });
            return g;
        },
        // App icon
        () => {
            const g = new THREE.Group();
            g.add(makeTile((ctx, s) => iconBackground(ctx, s, ["#6366f1", "#a855f7", "#ec4899"])));
            const block = new RoundedBoxGeometry(0.24, 0.08, 0.24, 3, 0.04);
            [[-0.14, -0.14, 0xffffff], [0.14, -0.14, 0xfcd34d], [-0.14, 0.14, 0xffffff], [0.14, 0.14, 0xffffff]].forEach(([x, z, color]) => {
                g.add(at(new THREE.Mesh(block, glossy({ color })), x, TILE_TOP + 0.04, z));
            });
            return g;
        },
        // Email
        () => {
            const g = new THREE.Group();
            g.add(makeTile((ctx, s) => iconBackground(ctx, s, ["#38bdf8", "#2563eb"])));
            const [envCanvas, e] = makeCanvas(512, 512);
            e.fillStyle = "#ffffff";
            e.fillRect(0, 0, 512, 512);
            e.strokeStyle = "#c7d2fe";
            e.lineWidth = 16;
            e.lineJoin = "round";
            e.beginPath(); e.moveTo(30, 40); e.lineTo(256, 300); e.lineTo(482, 40); e.stroke();
            e.lineWidth = 8;
            e.strokeStyle = "#e2e8f0";
            e.beginPath(); e.moveTo(30, 480); e.lineTo(200, 250); e.moveTo(482, 480); e.lineTo(312, 250); e.stroke();
            g.add(at(new THREE.Mesh(new RoundedBoxGeometry(0.58, 0.06, 0.42, 3, 0.02), glossy({ map: texture(envCanvas) })), 0, TILE_TOP + 0.03, 0.02));
            g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 32), glossy({ color: 0xef4444 })), 0.27, TILE_TOP + 0.085, -0.2));
            return g;
        },
        // Teams (stylized)
        () => {
            const g = new THREE.Group();
            g.add(makeTile((ctx, s) => iconBackground(ctx, s, ["#7b83eb", "#4b53bc"])));
            const [tCanvas, tc] = makeCanvas(256, 256);
            tc.fillStyle = "#4f58c8";
            tc.fillRect(0, 0, 256, 256);
            tc.fillStyle = "#ffffff";
            tc.textAlign = "center";
            tc.textBaseline = "middle";
            tc.font = `900 170px ${SANS}`;
            tc.fillText("T", 128, 140);
            g.add(at(new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.08, 0.38, 3, 0.05), glossy({ map: texture(tCanvas) })), -0.13, TILE_TOP + 0.06, 0.07));
            const lavender = glossy({ color: 0xc7cbff });
            g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.085, 32, 16), lavender), 0.2, TILE_TOP + 0.1, -0.2));
            g.add(at(new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.12, 0.24, 3, 0.05), lavender), 0.2, TILE_TOP + 0.06, 0.02));
            return g;
        },
        // Slack (stylized)
        () => {
            const g = new THREE.Group();
            g.add(makeTile((ctx, s) => iconBackground(ctx, s, ["#ffffff", "#f1f1f4"])));
            const pill = new THREE.CapsuleGeometry(0.055, 0.2, 6, 18);
            ["#36c5f0", "#2eb67d", "#ecb22e", "#e01e5a"].forEach((color, k) => {
                const arm = new THREE.Group();
                arm.rotation.y = k * (Math.PI / 2);
                const mesh = new THREE.Mesh(pill, glossy({ color }));
                mesh.rotation.z = Math.PI / 2;
                arm.add(at(mesh, 0.045, 0, -0.085));
                arm.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.055, 20, 12), glossy({ color })), -0.19, 0, -0.085));
                arm.position.y = TILE_TOP + 0.05;
                g.add(arm);
            });
            return g;
        },
        // Visual Studio (stylized)
        () => {
            const g = new THREE.Group();
            g.add(makeTile((ctx, s) => iconBackground(ctx, s, ["#a78bfa", "#6d28d9"])));
            const shapes = [
                [[0.12, -0.28], [0.25, -0.22], [0.25, 0.22], [0.12, 0.28]],
                [[0.12, 0.28], [0.12, 0.13], [-0.13, -0.1], [-0.22, -0.04]],
                [[0.12, -0.28], [0.12, -0.13], [-0.13, 0.1], [-0.22, 0.04]],
                [[-0.27, -0.11], [-0.21, -0.11], [-0.21, 0.11], [-0.27, 0.11]]
            ];
            const glyphMat = glossy({ color: 0xf5f3ff });
            shapes.forEach((points, i) => {
                const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
                const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.05 + i * 0.006, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 });
                const mesh = new THREE.Mesh(geo, glyphMat);
                mesh.rotation.x = -Math.PI / 2;
                g.add(at(mesh, 0, TILE_TOP, 0));
            });
            return g;
        },
        // Pen & paper
        () => {
            const g = new THREE.Group();
            g.add(makeTile((ctx, s) => iconBackground(ctx, s, ["#fef3c7", "#fbbf24"])));
            const [paperCanvas, pc] = makeCanvas(512, 512);
            pc.fillStyle = "#ffffff";
            pc.fillRect(0, 0, 512, 512);
            pc.strokeStyle = "#bfdbfe";
            pc.lineWidth = 5;
            for (let y = 110; y < 500; y += 52) {
                pc.beginPath(); pc.moveTo(0, y); pc.lineTo(512, y); pc.stroke();
            }
            pc.strokeStyle = "#fca5a5";
            pc.beginPath(); pc.moveTo(90, 0); pc.lineTo(90, 512); pc.stroke();
            pc.strokeStyle = "#475569";
            pc.lineWidth = 7;
            for (let row = 0; row < 5; row++) {
                pc.beginPath();
                const y = 95 + row * 52;
                const end = row === 4 ? 300 : 440;
                for (let x = 115; x < end; x += 6) pc.lineTo(x, y - 6 - Math.abs(Math.sin(x * 0.11 + row)) * 14);
                pc.stroke();
            }
            const paper = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.016, 0.62, 2, 0.006), glossy({ map: texture(paperCanvas), clearcoat: 0.2, roughness: 0.6 }));
            paper.rotation.y = 0.14;
            g.add(at(paper, -0.02, TILE_TOP + 0.008, 0));

            const pen = new THREE.Group();
            const body = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.46, 24), glossy({ color: 0x312e81 }));
            pen.add(body);
            const tip = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.1, 24), new THREE.MeshStandardMaterial({ color: 0xe5e7eb, metalness: 1, roughness: 0.2 }));
            pen.add(at(tip, 0, -0.28, 0));
            tip.rotation.x = Math.PI;
            const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.06, 24), new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 1, roughness: 0.25 }));
            pen.add(at(cap, 0, 0.2, 0));
            pen.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.16, 0.02), cap.material), 0.04, 0.12, 0));
            pen.rotation.set(0, -0.75, Math.PI / 2 - 0.08);
            g.add(at(pen, 0.04, TILE_TOP + 0.06, 0.02));
            return g;
        }
    ];

    // Soft contact shadow shared by all icons.
    const [shadowCanvas, sh] = makeCanvas(128, 128);
    const blob = sh.createRadialGradient(64, 64, 4, 64, 64, 62);
    blob.addColorStop(0, `rgba(${palette.shadow}, ${palette.shadowAlpha})`);
    blob.addColorStop(1, `rgba(${palette.shadow}, 0)`);
    sh.fillStyle = blob;
    sh.fillRect(0, 0, 128, 128);
    const shadowTex = texture(shadowCanvas);
    const shadowGeo = new THREE.PlaneGeometry(0.98, 0.98);

    const N = icons.length;
    const ACCENTS = [0xe11d48, 0xa855f7, 0x2563eb, 0x5b5fc7, 0x2eb67d, 0x7c3aed, 0xf59e0b];
    const slotAt = (k, radius) => {
        const angle = -Math.PI / 2 + (k / N) * TAU;
        return new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
    };
    const slots = Array.from({ length: N }, (_, k) => slotAt(k, RING));

    // Grey slab pedestals that carry the icons.
    const pedGeo = new RoundedBoxGeometry(1.08, PED_H, 1.08, 4, 0.1);
    pedGeo.translate(0, PED_H / 2, 0);
    const pedestals = slots.map((pos) => {
        const mesh = new THREE.Mesh(pedGeo, greyMat);
        mesh.position.copy(pos);
        object.add(mesh);
        return { mesh, rise: 1, impulse: 0 };
    });

    // Dotted isometric routes from every pedestal into the platform (L-shaped, axis aligned).
    const samplePath = (path, distance, target) => {
        const [a, b, c] = path.points;
        if (distance <= path.lengths[0]) return target.lerpVectors(a, b, path.lengths[0] ? distance / path.lengths[0] : 0);
        return target.lerpVectors(b, c, path.lengths[1] ? (distance - path.lengths[0]) / path.lengths[1] : 1);
    };
    const paths = slots.map((pos) => {
        const alongX = Math.abs(pos.x) >= Math.abs(pos.z);
        const corner = alongX ? new THREE.Vector3(pos.x, 0, 0) : new THREE.Vector3(0, 0, pos.z);
        const end = alongX ? new THREE.Vector3(Math.sign(pos.x) * PLATFORM_HALF, 0, 0) : new THREE.Vector3(0, 0, Math.sign(pos.z) * PLATFORM_HALF);
        const points = [pos.clone(), corner, end];
        const lengths = [points[0].distanceTo(points[1]), points[1].distanceTo(points[2])];
        return { points, lengths, total: lengths[0] + lengths[1] };
    });
    const dots = [];
    const sample = new THREE.Vector3();
    paths.forEach((path, k) => {
        for (let s = 0; s <= path.total; s += 0.13) {
            samplePath(path, s, sample);
            if (Math.abs(sample.x - slots[k].x) < 0.6 && Math.abs(sample.z - slots[k].z) < 0.6) continue;
            dots.push(sample.clone());
        }
    });
    const dotMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.01, 10), new THREE.MeshBasicMaterial({ color: palette.dot, toneMapped: false }), dots.length);
    const dummy = new THREE.Object3D();
    dots.forEach((pos, i) => {
        dummy.position.set(pos.x, 0.006, pos.z);
        dummy.updateMatrix();
        dotMesh.setMatrixAt(i, dummy.matrix);
    });
    dotMesh.instanceMatrix.needsUpdate = true;
    object.add(dotMesh);

    // Data tokens sliding along the routes.
    const tokenGeo = new RoundedBoxGeometry(0.16, 0.1, 0.16, 2, 0.035);
    const tokens = [];
    paths.forEach((_, k) => {
        [0, 0.5].forEach((offset, j) => {
            const mesh = new THREE.Mesh(tokenGeo, glossy({ color: ACCENTS[k], emissive: ACCENTS[k], emissiveIntensity: 0.25 }));
            mesh.visible = false;
            object.add(mesh);
            tokens.push({ mesh, path: k, offset: offset + k * 0.13, inbound: (k + j) % 2 === 0 });
        });
    });

    // Empty tiles that pop up in sequence carrying outline "ghost" icons.
    const popGeo = new RoundedBoxGeometry(0.62, 0.1, 0.62, 3, 0.04);
    popGeo.translate(0, 0.05, 0);
    const popMat = new THREE.MeshPhysicalMaterial({ color: palette.pop, roughness: 0.4, clearcoat: 0.6 });
    const outlineCurve = new THREE.CatmullRomCurve3(roundedRectShape(0.44, 0.44, 0.12).getSpacedPoints(48).slice(0, -1).map((v) => new THREE.Vector3(v.x, 0, v.y)), true);
    const outlineGeo = new THREE.TubeGeometry(outlineCurve, 96, 0.016, 6, true);
    const innerGeo = new THREE.TorusGeometry(0.085, 0.016, 8, 32);
    innerGeo.rotateX(Math.PI / 2);
    const pops = Array.from({ length: N }, (_, k) => {
        const angle = -Math.PI / 2 + ((k + 0.5) / N) * TAU;
        const group = new THREE.Group();
        group.position.set(Math.cos(angle) * 3.0, 0, Math.sin(angle) * 3.0);
        const tile = new THREE.Mesh(popGeo, popMat);
        group.add(tile);
        const outline = new THREE.Group();
        const lineMat = new THREE.MeshBasicMaterial({ color: ACCENTS[(k + 3) % N], toneMapped: false });
        outline.add(new THREE.Mesh(outlineGeo, lineMat), new THREE.Mesh(innerGeo, lineMat));
        group.add(outline);
        group.visible = false;
        object.add(group);
        return { group, tile, outline };
    });

    const entries = icons.map((build, i) => {
        const group = build();
        group.position.set(slots[i].x, PED_H + TILE_TOP + 0.015, slots[i].z);
        object.add(group);
        const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0 });
        const shadow = new THREE.Mesh(shadowGeo, shadowMat);
        shadow.rotation.x = -Math.PI / 2;
        object.add(shadow);
        return { group, shadow, shadowMat, prevU: 0 };
    });

    // Loop timing (seconds): icons hop to the next pedestal once per cycle; tiles pop up in between.
    const CYCLE = 5;
    const HOP_AT = 3.3;
    const HOP_DUR = 0.95;
    const STAGGER = 0.09;
    let loopClock = 0;
    // When rendering a looping video, snap idle frequencies to whole cycles of the loop length.
    const freq = (f) => (state.loop ? (Math.max(1, Math.round((f * state.loop) / TAU)) * TAU) / state.loop : f);
    const [fBob, fSpin, fRing, fIconBob, fWobbleY, fWobbleZ, fToken, fPop] = [1.4, 0.6, 2.4, 1.6, 0.9, 1.2, 0.32 * TAU, 0.8].map(freq);
    const qBase = new THREE.Quaternion();
    const qHop = new THREE.Quaternion();
    const euler = new THREE.Euler();
    const axis = new THREE.Vector3();
    const spot = new THREE.Vector3();

    return {
        object,
        radius: 3.4,
        fitBox: [0.5, 0.66],
        update(pivot, p, t, dt) {
            const still = state.reducedMotion;
            pivot.rotation.set(0.6155, lerp(0.62, 0.98, smooth(0.05, 0.95, p)), 0);

            hubTile.position.y = HUB_Y + Math.sin(t * fBob) * 0.04;
            hubTile.rotation.y = Math.sin(t * fSpin) * 0.2;
            ringMat.color.setRGB(0.55, 0.48, 1).multiplyScalar(0.85 + Math.sin(t * fRing) * 0.3);

            pedestals.forEach((ped, k) => {
                ped.rise = still ? 1 : smooth(0.03 + k * 0.015, 0.16 + k * 0.015, p);
                ped.impulse = Math.max(0, ped.impulse - dt * 2.2);
                const wobble = ped.impulse * Math.sin((1 - ped.impulse) * 14) * 0.16;
                ped.mesh.scale.set(1 + wobble * 0.3, Math.max(0.001, ped.rise * (1 - wobble)), 1 + wobble * 0.3);
                ped.mesh.visible = ped.rise > 0.002;
            });

            const lands = entries.map((_, i) => (still ? 1 : clamp((p - 0.06 - i * 0.03) / 0.16)));
            const allLanded = lands.every((v) => v >= 1);
            let cycle = Math.floor(loopClock / CYCLE);
            let phase = loopClock - cycle * CYCLE;
            const midHop = phase > HOP_AT && phase < HOP_AT + HOP_DUR + STAGGER * N;
            if (!still && (allLanded || midHop)) {
                loopClock += dt;
                cycle = Math.floor(loopClock / CYCLE);
                phase = loopClock - cycle * CYCLE;
            }

            entries.forEach((entry, i) => {
                const land = lands[i];
                const from = (i + cycle) % N;
                const to = (from + 1) % N;
                const u = still ? 0 : clamp((phase - HOP_AT - i * STAGGER) / HOP_DUR);
                if (u > 0 && entry.prevU === 0) pedestals[from].impulse = 0.6;
                if (u >= 1 && entry.prevU < 1) pedestals[to].impulse = 1;
                entry.prevU = u;

                const travel = easeInOut(u);
                spot.lerpVectors(slots[from], slots[to], travel);
                const air = Math.sin(Math.PI * u);
                const restY = PED_H * pedestals[from].rise + TILE_TOP + 0.015;
                const bob = Math.sin(t * fIconBob + i * 0.9) * 0.035 * land * (1 - air);
                entry.group.position.set(spot.x, lerp(restY + 2.6, restY, easeOutBack(land)) + air * 1.15 + bob, spot.z);

                euler.set((1 - land) * -1.3, (1 - land) * 2.6 + Math.sin(t * fWobbleY + i) * 0.06, Math.sin(t * fWobbleZ + i * 1.3) * 0.04);
                qBase.setFromEuler(euler);
                axis.subVectors(slots[to], slots[from]).normalize();
                axis.set(axis.z, 0, -axis.x);
                qHop.setFromAxisAngle(axis, travel * TAU);
                entry.group.quaternion.multiplyQuaternions(qHop, qBase);
                const size = smooth(0, 0.6, land);
                entry.group.scale.setScalar(Math.max(0.001, size));
                entry.group.visible = size > 0.001;

                entry.shadow.position.set(spot.x, PED_H * pedestals[from].rise + 0.004, spot.z);
                entry.shadowMat.opacity = smooth(0.3, 1, land) * 0.75 * (1 - air);
            });

            const linked = smooth(0.7, 1, Math.min(...lands));
            tokens.forEach((token) => {
                token.mesh.visible = !still && linked > 0.01;
                if (!token.mesh.visible) return;
                const path = paths[token.path];
                const s = ((t * fToken) / TAU + token.offset) % 1;
                samplePath(path, (token.inbound ? s : 1 - s) * path.total, token.mesh.position);
                token.mesh.position.y = 0.06;
                token.mesh.scale.setScalar(Math.max(0.001, Math.min(1, Math.sin(Math.PI * s) * 4) * linked));
            });

            pops.forEach((pop, k) => {
                const local = phase - 0.3 - k * 0.18;
                const v = still || !allLanded ? 0 : easeOutBack(clamp(local / 0.45)) * (1 - smooth(1.7, 2.1, local));
                pop.group.visible = v > 0.003;
                if (!pop.group.visible) return;
                pop.tile.scale.set(1, Math.max(0.001, v), 1);
                pop.outline.scale.setScalar(Math.max(0.001, v));
                pop.outline.position.y = 0.12 * v + 0.2 + Math.sin(t * fIconBob * 1.25 + k) * 0.03;
                pop.outline.rotation.y = t * fPop + k;
            });
        }
    };
}

/* ------------------------------------------------------------------ */
/* SCENE                                                                */
/* ------------------------------------------------------------------ */
const BUILDERS = { chip: buildChip, laptop: buildLaptop, phone: buildPhone, engine: buildEngine, hub: buildHub };

// Exposed so models can be rendered offline (e.g. the Workflow section video).
export { BUILDERS as builders };

const THEMES = {
    light: { rimA: 0x3949ab, rimB: 0xff2d95, key: 2.4, env: 0.95 },
    dark: { rimA: 0x8b5cf6, rimB: 0xc084fc, key: 2.0, env: 0.8 }
};

// Each stage gets its own transparent canvas that bleeds past the stage edges so models can "pop out".
// Keep in sync with .stage-canvas in style.css (left/top offsets and width/height).
const BLEED_X = 0.14;
const BLEED_Y = 0.2;

function createStage(el, build, { reducedMotion, pixelRatio, state, index }) {
    const canvas = document.createElement("canvas");
    canvas.className = "stage-canvas";
    canvas.setAttribute("aria-hidden", "true");
    el.appendChild(canvas);

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(pixelRatio);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    camera.position.set(0, 0, 20);
    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(4, 7, 9);
    const rimA = new THREE.DirectionalLight(0x3949ab, 3.2);
    rimA.position.set(-9, 3, -5);
    const rimB = new THREE.DirectionalLight(0xff2d95, 2.6);
    rimB.position.set(9, -2, -4);
    scene.add(key, rimA, rimB, new THREE.HemisphereLight(0xdfe6ff, 0x1a1030, 0.5));

    const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const texture = (source) => {
        const tex = new THREE.CanvasTexture(source);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = anisotropy;
        return tex;
    };

    const model = build({ texture, state });
    const holder = new THREE.Group();
    holder.add(model.object);
    const sphere = new THREE.Box3().setFromObject(model.object).getBoundingSphere(new THREE.Sphere());
    model.object.position.sub(sphere.center);
    holder.scale.setScalar(1 / (model.radius || sphere.radius));
    const pivot = new THREE.Group();
    pivot.add(holder);
    const root = new THREE.Group();
    root.add(pivot);
    scene.add(root);

    const item = {
        el, canvas, renderer, scene, camera, model, root, pivot,
        lights: { key, rimA, rimB },
        hero: el.dataset.progress === "hero",
        docTop: 0, sectionTop: 0, stageW: 0, stageH: 0, worldPerPx: 0,
        p: null, pop: 0, lastPop: -1,
        introStart: -1,
        visible: false, phase: index * 1.7
    };

    new ResizeObserver(([entry]) => {
        const { width, height } = entry.contentRect;
        if (!width || !height) return;
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        item.worldPerPx = (2 * Math.tan(THREE.MathUtils.degToRad(16)) * 20) / height;
        item.stageW = width / (1 + 2 * BLEED_X);
        item.stageH = height / (1 + 2 * BLEED_Y);
    }).observe(canvas);

    new IntersectionObserver(([entry]) => { item.visible = entry.isIntersecting; }, { rootMargin: "20% 0px" }).observe(el);
    return item;
}

export function createScene({ reducedMotion = false } = {}) {
    const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, coarsePointer ? 1.5 : 1.75);
    const state = { reducedMotion, velocity: 0 };

    const items = [];
    document.querySelectorAll(".stage[data-model]").forEach((el, index) => {
        const build = BUILDERS[el.dataset.model];
        if (build) items.push(createStage(el, build, { reducedMotion, pixelRatio, state, index }));
    });

    const measure = () => {
        const sy = window.scrollY;
        items.forEach((item) => {
            item.docTop = item.el.getBoundingClientRect().top + sy;
            const section = item.el.closest("section");
            item.sectionTop = section ? section.getBoundingClientRect().top + sy : 0;
        });
    };

    const applyTheme = () => {
        const theme = THEMES[document.body.getAttribute("data-theme") === "dark" ? "dark" : "light"];
        items.forEach(({ lights, scene }) => {
            lights.rimA.color.set(theme.rimA);
            lights.rimB.color.set(theme.rimB);
            lights.key.intensity = theme.key;
            scene.environmentIntensity = theme.env;
        });
    };
    applyTheme();
    new MutationObserver(applyTheme).observe(document.body, { attributes: true, attributeFilter: ["data-theme"] });

    measure();
    new ResizeObserver(measure).observe(document.body);
    window.addEventListener("load", measure);

    const pointer = { x: 0, y: 0 };

    return {
        measure,
        update(time, dt, input) {
            state.velocity = input.velocity;
            const t = reducedMotion ? 0 : time;
            const viewH = window.innerHeight;
            pointer.x = damp(pointer.x, reducedMotion ? 0 : input.pointer.x, 4, dt);
            pointer.y = damp(pointer.y, reducedMotion ? 0 : input.pointer.y, 4, dt);

            for (const item of items) {
                if (!item.worldPerPx) continue;
                const top = item.docTop - input.scrollY;
                const h = item.stageH;

                // Scroll progress drives the model's own animation (damped, so touch scrolling stays smooth).
                const target = item.hero
                    ? clamp((input.scrollY - item.sectionTop) / (viewH * 0.9))
                    : clamp((viewH - top) / (viewH + h));
                if (item.p === null || reducedMotion) item.p = reducedMotion ? (item.hero ? 0 : 0.5) : target;
                item.p = damp(item.p, target, 5, dt);

                // "Pop": the model grows and moves toward the viewer as its stage reaches the middle of the screen.
                const offset = (top + h / 2 - viewH / 2) / viewH;
                item.pop = damp(item.pop, reducedMotion ? 0 : 1 - smooth(0, 0.6, Math.abs(offset)), 6, dt);
                if (Math.abs(item.pop - item.lastPop) > 0.004) {
                    item.lastPop = item.pop;
                    item.el.style.setProperty("--pop", item.pop.toFixed(3));
                }

                if (!item.visible) continue;

                // Springy entrance the first time the stage scrolls into view.
                if (item.introStart < 0 && top < viewH * 0.92) item.introStart = time;
                const introT = reducedMotion ? 1 : item.introStart < 0 ? 0 : clamp((time - item.introStart) / 1.2);
                const introScale = lerp(0.4, 1, easeOutBack(introT));
                const introMove = easeOutCubic(introT);

                const { fitBox, fit } = item.model;
                const wpp = item.worldPerPx;
                const baseScale = fitBox
                    ? Math.min(item.stageW * fitBox[0], item.stageH * fitBox[1]) * wpp
                    : (Math.min(item.stageW, item.stageH) / 2) * fit * wpp;
                const size = Math.min(item.stageW, item.stageH) * wpp;

                item.root.scale.setScalar(baseScale * introScale * (1 + 0.08 * item.pop));
                item.root.position.set(0, Math.sin(t * 1.1 + item.phase) * 0.025 * size, lerp(-4, 0, introMove) + item.pop * 1.2);
                item.root.rotation.set(pointer.y * 0.18 - item.pop * 0.05, pointer.x * 0.28, 0);

                item.model.update(item.pivot, item.p, t, dt);
                item.pivot.rotation.y += (1 - introMove) * -1.6;

                item.renderer.render(item.scene, item.camera);
            }
        }
    };
}

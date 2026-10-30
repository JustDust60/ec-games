import type { Cell, Course, FlightScene } from './types';

// The classroom never fetches art from a publisher: these tiny CC0 sheets ship
// with the application. A revision invalidates cached backgrounds after decode.
let artRevision = 0;
function sprite(name: string): HTMLImageElement {
    const image = new Image();
    image.onload = () => artRevision++;
    image.src = `/art/${name}.png`;
    return image;
}
const stone = sprite('castle');
const bats = sprite('bat');
const flames = sprite('torch');
const ready = (image: HTMLImageElement) => image.complete && image.naturalWidth > 0;

// Adjacent recorded positions describe one straight movement segment. Keeping
// its corners intact avoids inventing a shortcut through a maze wall.
function flightPosition(points: Cell[], tick: number): Cell {
    const position = Math.max(0, Math.min(tick, points.length - 1));
    const step = Math.floor(position);
    const start = points[step], end = points[Math.min(step + 1, points.length - 1)];
    const fraction = position - step;
    return [start[0] + (end[0] - start[0]) * fraction, start[1] + (end[1] - start[1]) * fraction];
}

interface Scene {
    key: string;
    background: HTMLCanvasElement;
    scale: number;
    ox: number;
    oy: number;
    torches: Cell[];
}
const scenes = new WeakMap<HTMLCanvasElement, Scene>();

function makeScene(canvas: HTMLCanvasElement, course: Course, key: string): Scene {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const ratio = canvas.width / w;
    const background = document.createElement('canvas');
    background.width = canvas.width;
    background.height = canvas.height;
    const ctx = background.getContext('2d')!;
    ctx.scale(ratio, ratio);
    ctx.imageSmoothingEnabled = false;
    const scale = Math.min((w - 24) / course.width, (h - 24) / course.height);
    const ox = (w - course.width * scale) / 2, oy = (h - course.height * scale) / 2;
    const scene: Scene = { key, background, scale, ox, oy, torches: [] };
    const mapW = course.width * scale, mapH = course.height * scale;

    const ambient = ctx.createRadialGradient(w * .45, h * .4, 0, w * .5, h * .5, Math.max(w, h));
    ambient.addColorStop(0, '#251e32');
    ambient.addColorStop(1, '#100e19');
    ctx.fillStyle = ambient;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#211c29';
    ctx.fillRect(ox, oy, mapW, mapH);

    // Floor detail is deliberately quiet; the route and bats need the contrast.
    if (ready(stone)) {
        const tile = Math.max(12, Math.round(scale * 6));
        ctx.save();
        ctx.beginPath();
        ctx.rect(ox, oy, mapW, mapH);
        ctx.clip();
        ctx.globalAlpha = .24;
        for (let y = oy; y < oy + mapH; y += tile)
            for (let x = ox; x < ox + mapW; x += tile)
                ctx.drawImage(stone, 0, 0, 16, 16, x, y, tile, tile);
        ctx.restore();
    }

    if (course.hunger?.enabled) {
        for (const [x, y, width, height] of course.runes || []) {
            const px = ox + x * scale, py = oy + y * scale;
            const pw = width * scale, ph = height * scale;
            ctx.fillStyle = '#9a304b66';
            ctx.fillRect(px, py, pw, ph);
            ctx.strokeStyle = '#df6880';
            ctx.lineWidth = Math.max(1, scale * .3);
            ctx.strokeRect(px, py, pw, ph);
            const cx = px + pw / 2, cy = py + ph / 2;
            const rx = Math.max(2, Math.min(pw * .3, 4 * scale)), ry = Math.max(2, Math.min(ph * .3, 4 * scale));
            ctx.beginPath();
            ctx.moveTo(cx, cy - ry); ctx.lineTo(cx + rx, cy); ctx.lineTo(cx, cy + ry); ctx.lineTo(cx - rx, cy); ctx.closePath();
            ctx.moveTo(cx, cy - ry); ctx.lineTo(cx, cy + ry);
            ctx.stroke();
        }
    }

    const wall = (x: number, y: number, width: number, height: number, decoration: boolean) => {
        const px = ox + x * scale, py = oy + y * scale;
        const pw = width * scale, ph = height * scale;
        ctx.fillStyle = '#09071180';
        ctx.fillRect(px + 3, py + 4, pw + 2, ph + 2);
        ctx.fillStyle = '#52464f';
        ctx.fillRect(px, py, pw, ph);
        if (ready(stone)) {
            const tile = Math.max(10, Math.round(scale * 5));
            ctx.save();
            ctx.beginPath();
            ctx.rect(px, py, pw, ph);
            ctx.clip();
            for (let yy = py; yy < py + ph; yy += tile)
                for (let xx = px; xx < px + pw; xx += tile)
                    ctx.drawImage(stone, 16, 0, 16, 16, xx, yy, tile, tile);
            ctx.restore();
        }
        ctx.strokeStyle = '#8f7d80';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + .5, py + .5, pw - 1, ph - 1);
        if (decoration && height > 12) {
            // Flames sit on walls. They never imply an extra collision object.
            const count = height > 42 ? 2 : 1;
            for (let n = 0; n < count; n++)
                scene.torches.push([x + width / 2, y + height * (n + 1) / (count + 1)]);
        }
    };

    // A thin boundary marks the same world bounds used by collision detection.
    // It is kept outside the playable rectangle so it does not close a passage.
    ctx.strokeStyle = '#73616e';
    ctx.lineWidth = 3;
    ctx.strokeRect(ox - 2, oy - 2, mapW + 4, mapH + 4);
    ctx.strokeStyle = '#a78a7640';
    ctx.lineWidth = 1;
    ctx.strokeRect(ox - 5, oy - 5, mapW + 10, mapH + 10);
    for (const rect of course.walls) wall(...rect, true);

    if (course.hunger?.enabled) {
        for (const food of course.food || []) {
            const x = ox + food.position[0] * scale, y = oy + food.position[1] * scale;
            const radius = Math.max(3, food.radius * scale);
            ctx.fillStyle = '#7fe3a52b';
            ctx.beginPath(); ctx.arc(x, y, radius + 2, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#89e5a3';
            ctx.beginPath();
            ctx.moveTo(x - radius * .9, y - radius * .25); ctx.lineTo(x - radius * .5, y - radius * .7);
            ctx.lineTo(x, y - radius * .45); ctx.lineTo(x + radius * .5, y - radius * .7);
            ctx.lineTo(x + radius * .9, y - radius * .25); ctx.lineTo(x + radius * .65, y + radius * .7);
            ctx.lineTo(x - radius * .65, y + radius * .7); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = '#d1f4b1'; ctx.lineWidth = Math.max(1, scale * .3);
            ctx.beginPath(); ctx.moveTo(x, y - radius * .35); ctx.lineTo(x + radius * .2, y - radius); ctx.stroke();
        }
    }

    const [sx, sy] = course.start;
    ctx.strokeStyle = '#af8ce67a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(ox + sx * scale, oy + sy * scale, 3.5 * scale, 0, Math.PI * 2);
    ctx.stroke();

    const [tx, ty] = course.target;
    const targetX = ox + tx * scale, targetY = oy + ty * scale;
    const radius = course.target_radius * scale;
    const glow = ctx.createRadialGradient(targetX, targetY, 0, targetX, targetY, radius * 2.4);
    glow.addColorStop(0, '#f5c66b66');
    glow.addColorStop(1, '#f5c66b00');
    ctx.fillStyle = glow;
    ctx.fillRect(targetX - radius * 2.4, targetY - radius * 2.4, radius * 4.8, radius * 4.8);
    ctx.fillStyle = '#f5c978';
    ctx.beginPath();
    ctx.roundRect(targetX - radius * .72, targetY - radius, radius * 1.44, radius * 2, [radius, radius, 1, 1]);
    ctx.fill();
    ctx.fillStyle = '#5a3547';
    ctx.beginPath();
    ctx.roundRect(targetX - radius * .5, targetY - radius * .75, radius, radius * 1.75, [radius * .5, radius * .5, 0, 0]);
    ctx.fill();
    if (ready(stone))
        ctx.drawImage(stone, 48, 0, 32, 32, targetX - radius, targetY - radius, radius * 2, radius * 2);
    ctx.fillStyle = '#f8dca0';
    ctx.font = `600 ${Math.max(10, Math.min(16, scale * 4))}px -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('Выход', targetX, targetY - radius - 7);
    // A few boundary torches keep even a wide-passage map castle-like.
    scene.torches.push([4, 4], [course.width - 4, course.height - 4]);
    return scene;
}

export function drawCastle(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, replay: FlightScene & { eligible_parent_indices?: number[] }, tick: number, time: number, parents = false) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const key = `${canvas.width}:${canvas.height}:${artRevision}:${JSON.stringify(replay.course)}`;
    let scene = scenes.get(canvas);
    if (!scene || scene.key !== key) {
        scene = makeScene(canvas, replay.course, key);
        scenes.set(canvas, scene);
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(scene.background, 0, 0, w, h);
    const { scale, ox, oy } = scene;
    const point = ([x, y]: Cell): Cell => [ox + x * scale, oy + y * scale];

    for (const [index, torch] of scene.torches.entries()) {
        const [x, y] = point(torch);
        const size = Math.max(18, Math.min(42, scale * 8));
        const flicker = .88 + .12 * Math.sin(time / 113 + index * 2.3);
        const glow = ctx.createRadialGradient(x, y - size * .18, 0, x, y, size * .75);
        glow.addColorStop(0, `rgba(255, 142, 48, ${.16 * flicker})`);
        glow.addColorStop(1, 'rgba(255, 142, 48, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(x - size, y - size, size * 2, size * 2);
        if (ready(flames)) {
            const frame = (Math.floor(time / 100) + index) % 6;
            ctx.drawImage(flames, frame * 32, 0, 32, 32, x - size / 2, y - size / 2, size, size);
        }
    }

    // Only the actual leading individual leaves a route trace. Eighty trails
    // obscure the labyrinth at six-up size and add no information during play.
    const leader = replay.individuals.find(individual => individual.rank === 0);
    if (leader?.points.length) {
        ctx.beginPath();
        ctx.strokeStyle = '#e3b8ff55';
        ctx.lineWidth = Math.max(1, scale * .25);
        for (let n = 0; n <= Math.min(Math.floor(tick), leader.points.length - 1); n++) {
            const [x, y] = point(leader.points[n]);
            if (n) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        if (tick > 0) {
            const [x, y] = point(flightPosition(leader.points, tick));
            ctx.lineTo(x, y);
        }
        ctx.stroke();
    }

    const eligible = parents ? new Set(replay.eligible_parent_indices) : null;
    for (const [index, individual] of replay.individuals.entries()) {
        if (!individual.points.length) continue;
        const step = Math.max(0, Math.min(Math.floor(tick), individual.points.length - 1));
        const [x, y] = point(flightPosition(individual.points, tick));
        const finished = tick >= individual.points.length - 1;
        if (finished && !individual.arrived && (individual.exhausted || individual.stop_reason === 'hunger')) {
            const radius = Math.max(3, Math.min(6, scale * 1.2));
            ctx.fillStyle = '#593b2b';
            ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#ffd28a'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(x - radius * .45, y); ctx.lineTo(x + radius * .45, y); ctx.stroke();
            continue;
        }
        if (finished && individual.crashed) {
            ctx.fillStyle = '#a68ab04a';
            ctx.fillRect(x - 1, y - 1, 2, 2);
            continue;
        }
        if (finished && individual.arrived) {
            ctx.fillStyle = '#ffe1a0';
            ctx.beginPath();
            ctx.arc(x, y, Math.max(1.5, scale * .4), 0, Math.PI * 2);
            ctx.fill();
            continue;
        }
        const size = Math.max(13, Math.min(27, scale * 5));
        const previous = individual.points[Math.max(0, step - 1)];
        const next = individual.points[Math.min(step + 1, individual.points.length - 1)];
        const facingLeft = next[0] === individual.points[step][0]
            ? individual.points[step][0] < previous[0] : next[0] < individual.points[step][0];
        ctx.save();
        ctx.translate(x, y);
        if (facingLeft) ctx.scale(-1, 1);
        if (ready(bats)) {
            const frame = (Math.floor(time / 85) + index) % 5;
            ctx.drawImage(bats, frame * 32, 0, 32, 32, -size / 2, -size / 2, size, size);
        } else {
            ctx.fillStyle = '#d7a6f2';
            ctx.beginPath();
            ctx.moveTo(-size / 2, -size / 5);
            ctx.lineTo(-size / 7, size / 6);
            ctx.lineTo(0, -size / 6);
            ctx.lineTo(size / 7, size / 6);
            ctx.lineTo(size / 2, -size / 5);
            ctx.lineTo(0, size / 4);
            ctx.fill();
        }
        ctx.restore();
        if (individual.bumps?.some(at => tick >= at && tick - at < 3)) {
            const radius = size * .55;
            ctx.strokeStyle = '#ffbd7d';
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (let ray = 0; ray < 4; ray++) {
                const angle = Math.PI * (.25 + ray / 2);
                ctx.moveTo(x + Math.cos(angle) * radius * .65, y + Math.sin(angle) * radius * .65);
                ctx.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
            }
            ctx.stroke();
        }
        if (eligible?.has(index)) {
            ctx.strokeStyle = '#ffd477';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(x, y, size * .48, 0, Math.PI * 2);
            ctx.stroke();
        }
        const pickup = individual.pickups?.find(item => tick >= item.tick && tick - item.tick < 7);
        if (pickup) {
            ctx.strokeStyle = '#a6f0ae';
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.arc(x, y, size * .6, 0, Math.PI * 2); ctx.stroke();
        }
    }
}

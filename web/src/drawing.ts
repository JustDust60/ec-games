import type { Cell, LifeFrame, Replay } from './types';
export interface Bounds {
    left: number;
    top: number;
    size: number;
}
export function lifeBounds(frames: LifeFrame[]): Bounds {
    const cells = frames.flatMap(frame => frame.cells);
    if (!cells.length)
        return { left: -1, top: -1, size: 10 };
    const left = Math.min(0, ...cells.map(cell => cell[0])) - 2;
    const top = Math.min(0, ...cells.map(cell => cell[1])) - 2;
    const width = Math.max(7, ...cells.map(cell => cell[0])) - left + 3;
    const height = Math.max(7, ...cells.map(cell => cell[1])) - top + 3;
    return { left, top, size: Math.max(width, height) };
}
export function canvasContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D | null {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height)
        return null;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
    }
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    return ctx;
}
export function drawLife(canvas: HTMLCanvasElement, cells: Cell[], bounds: Bounds) {
    const ctx = canvasContext(canvas);
    if (!ctx)
        return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    ctx.fillStyle = '#142f2b';
    ctx.fillRect(0, 0, w, h);
    const scale = Math.min(w, h) / bounds.size;
    const ox = (w - bounds.size * scale) / 2, oy = (h - bounds.size * scale) / 2;
    ctx.strokeStyle = '#28443a';
    ctx.lineWidth = .5;
    for (let n = 0; n <= bounds.size; n++) {
        ctx.beginPath();
        ctx.moveTo(ox + n * scale, oy);
        ctx.lineTo(ox + n * scale, oy + bounds.size * scale);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(ox, oy + n * scale);
        ctx.lineTo(ox + bounds.size * scale, oy + n * scale);
        ctx.stroke();
    }
    ctx.fillStyle = '#c3e79e';
    for (const [x, y] of cells) {
        const gap = Math.max(1, scale * .08);
        ctx.fillRect(ox + (x - bounds.left) * scale + gap, oy + (y - bounds.top) * scale + gap, scale - gap * 2, scale - gap * 2);
    }
}
export function drawBats(canvas: HTMLCanvasElement, replay: Replay, tick: number, time: number, parents = false) {
    const ctx = canvasContext(canvas);
    if (!ctx)
        return;
    const w = canvas.clientWidth, h = canvas.clientHeight, course = replay.course;
    ctx.fillStyle = '#142f2b';
    ctx.fillRect(0, 0, w, h);
    const scale = Math.min((w - 24) / course.width, (h - 20) / course.height);
    const ox = (w - course.width * scale) / 2, oy = (h - course.height * scale) / 2;
    const point = (cell: Cell): Cell => [ox + cell[0] * scale, oy + cell[1] * scale];
    ctx.strokeStyle = '#253e34';
    ctx.lineWidth = .5;
    for (let x = 0; x <= course.width; x += 10) {
        ctx.beginPath();
        ctx.moveTo(ox + x * scale, oy);
        ctx.lineTo(ox + x * scale, oy + course.height * scale);
        ctx.stroke();
    }
    for (let y = 0; y <= course.height; y += 10) {
        ctx.beginPath();
        ctx.moveTo(ox, oy + y * scale);
        ctx.lineTo(ox + course.width * scale, oy + y * scale);
        ctx.stroke();
    }
    for (const [x, y, width, height] of course.walls) {
        const sx = ox + x * scale, sy = oy + y * scale, sw = width * scale, sh = height * scale;
        ctx.fillStyle = '#5a6d5b';
        ctx.fillRect(sx, sy, sw, sh);
        ctx.save();
        ctx.beginPath();
        ctx.rect(sx, sy, sw, sh);
        ctx.clip();
        ctx.strokeStyle = '#3c5143';
        ctx.lineWidth = 1;
        for (let row = 0; row < height; row += 7) {
            const yy = sy + row * scale;
            ctx.beginPath();
            ctx.moveTo(sx, yy);
            ctx.lineTo(sx + sw, yy);
            ctx.stroke();
            for (let col = (row / 7) % 2 ? -7 : 0; col < width; col += 14) {
                ctx.beginPath();
                ctx.moveTo(sx + col * scale, yy);
                ctx.lineTo(sx + col * scale, yy + 7 * scale);
                ctx.stroke();
            }
        }
        ctx.restore();
    }
    const start = point(course.start), target = point(course.target), radius = Math.max(course.target_radius * scale, 8);
    ctx.strokeStyle = '#779076';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(start[0], start[1], Math.max(4, 4 * scale), 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#c6c983';
    ctx.beginPath();
    ctx.roundRect(target[0] - radius * .65, target[1] - radius, radius * 1.3, radius * 2, [radius, radius, 2, 2]);
    ctx.fill();
    ctx.fillStyle = '#18352b';
    ctx.beginPath();
    ctx.roundRect(target[0] - radius * .4, target[1] - radius * .65, radius * .8, radius * 1.65, [radius * .5, radius * .5, 0, 0]);
    ctx.fill();
    ctx.fillStyle = '#d7dfad';
    ctx.font = `${Math.max(9, Math.min(14, scale * 5))}px -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('Выход', target[0], target[1] - radius - 5);
    for (const [index, individual] of replay.individuals.entries()) {
        if (!individual.points.length)
            continue;
        const step = Math.min(Math.floor(tick), individual.points.length - 1);
        const [x, y] = point(individual.points[step]);
        const finished = tick >= individual.points.length - 1;
        if (index < 12 || individual.rank === 0) {
            ctx.beginPath();
            ctx.strokeStyle = individual.rank === 0 ? '#c5d88a80' : '#a3cfa626';
            ctx.lineWidth = individual.rank === 0 ? 1.2 : .7;
            for (let n = 0; n <= step; n++) {
                const [px, py] = point(individual.points[n]);
                if (n === 0)
                    ctx.moveTo(px, py);
                else
                    ctx.lineTo(px, py);
            }
            ctx.stroke();
        }
        if (finished && individual.crashed) {
            ctx.strokeStyle = '#a5b59a77';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(x - 1.5, y - 1.5);
            ctx.lineTo(x + 1.5, y + 1.5);
            ctx.moveTo(x + 1.5, y - 1.5);
            ctx.lineTo(x - 1.5, y + 1.5);
            ctx.stroke();
            continue;
        }
        if (finished && individual.arrived) {
            ctx.fillStyle = '#e8d889';
            ctx.beginPath();
            ctx.arc(x, y, 2, 0, Math.PI * 2);
            ctx.fill();
            continue;
        }
        const previous = individual.points[Math.max(0, step - 1)];
        const position = individual.points[step];
        const angle = Math.atan2(position[1] - previous[1], position[0] - previous[0]);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle + Math.PI / 2);
        const size = Math.max(2.4, Math.min(5.5, scale * 1.8));
        const wing = .6 + Math.sin(time / 95 + index) * .25;
        ctx.scale(size, size);
        ctx.fillStyle = parents && replay.eligible_parent_indices?.includes(index) ? '#f0d67b' : '#b9daa0';
        ctx.beginPath();
        ctx.moveTo(0, -.65);
        ctx.lineTo(-.28, -.95);
        ctx.lineTo(-.38, -.4);
        ctx.quadraticCurveTo(-1.1, -.8 * wing, -1.8, -.8 * wing);
        ctx.quadraticCurveTo(-1.5, .75 * wing, -.7, .2);
        ctx.lineTo(-.4, .8);
        ctx.lineTo(0, .4);
        ctx.lineTo(.4, .8);
        ctx.lineTo(.7, .2);
        ctx.quadraticCurveTo(1.5, .75 * wing, 1.8, -.8 * wing);
        ctx.quadraticCurveTo(1.1, -.8 * wing, .38, -.4);
        ctx.lineTo(.28, -.95);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        if (parents && replay.eligible_parent_indices?.includes(index)) {
            ctx.strokeStyle = '#f1d37499';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(x, y, 6, 0, Math.PI * 2);
            ctx.stroke();
        }
    }
}

import { drawCastle } from './castle';
import type { Cell, FlightScene, LifeFrame } from './types';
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
export function drawBats(canvas: HTMLCanvasElement, replay: FlightScene, tick: number, time: number, parents = false) {
    const ctx = canvasContext(canvas);
    if (ctx) drawCastle(canvas, ctx, replay, tick, time, parents);
}

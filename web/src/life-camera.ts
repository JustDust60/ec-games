import { canvasContext, type Bounds } from './drawing';
import type { Cell } from './types';
export class LifeCamera {
    bounds: Bounds = { left: -2, top: -2, size: 12 };
    constructor(private canvas: HTMLCanvasElement) { }
    fit(cells: Cell[]) {
        if (!cells.length) {
            this.bounds = { left: -2, top: -2, size: 12 };
            return;
        }
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (const [x, y] of cells) {
            minX = Math.min(minX, x);
            minY = Math.min(minY, y);
            maxX = Math.max(maxX, x);
            maxY = Math.max(maxY, y);
        }
        const size = Math.max(10, maxX - minX + 5, maxY - minY + 5);
        this.bounds = { left: (minX + maxX + 1 - size) / 2, top: (minY + maxY + 1 - size) / 2, size };
    }
    geometry() {
        const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
        const scale = Math.min(w, h) / this.bounds.size;
        return { w, h, scale, ox: (w - this.bounds.size * scale) / 2, oy: (h - this.bounds.size * scale) / 2 };
    }
    cellAt(x: number, y: number): Cell {
        const { scale, ox, oy } = this.geometry();
        return [Math.floor((x - ox) / scale + this.bounds.left), Math.floor((y - oy) / scale + this.bounds.top)];
    }
    pan(dx: number, dy: number) {
        const { scale } = this.geometry();
        this.bounds.left -= dx / scale;
        this.bounds.top -= dy / scale;
    }
    zoom(factor: number, x: number, y: number) {
        const { scale, ox, oy } = this.geometry();
        const fx = (x - ox) / scale + this.bounds.left, fy = (y - oy) / scale + this.bounds.top;
        const size = Math.max(4, Math.min(10000, this.bounds.size * factor));
        const nextScale = Math.min(this.canvas.clientWidth, this.canvas.clientHeight) / size;
        const nextOx = (this.canvas.clientWidth - size * nextScale) / 2, nextOy = (this.canvas.clientHeight - size * nextScale) / 2;
        this.bounds = { left: fx - (x - nextOx) / nextScale, top: fy - (y - nextOy) / nextScale, size };
    }
    follow(cells: Cell[]) {
        if (!cells.length)
            return;
        const { scale, ox, oy, w, h } = this.geometry();
        if (cells.some(([x, y]) => { const px = ox + (x - this.bounds.left + .5) * scale, py = oy + (y - this.bounds.top + .5) * scale; return px >= 0 && px <= w && py >= 0 && py <= h; }))
            return;
        let x = 0, y = 0;
        for (const cell of cells) {
            x += cell[0];
            y += cell[1];
        }
        this.bounds.left = x / cells.length + .5 - this.bounds.size / 2;
        this.bounds.top = y / cells.length + .5 - this.bounds.size / 2;
    }
    draw(cells: Cell[], paper = false) {
        const ctx = canvasContext(this.canvas);
        if (!ctx)
            return;
        const { w, h, scale, ox, oy } = this.geometry();
        ctx.fillStyle = '#101f29';
        ctx.fillRect(0, 0, w, h);
        if (scale >= 5) {
            ctx.strokeStyle = '#253945';
            ctx.lineWidth = .5;
            const left = Math.floor(this.bounds.left - ox / scale), right = Math.ceil(this.bounds.left + (w - ox) / scale);
            const top = Math.floor(this.bounds.top - oy / scale), bottom = Math.ceil(this.bounds.top + (h - oy) / scale);
            for (let x = left; x <= right; x++) {
                const px = ox + (x - this.bounds.left) * scale;
                ctx.beginPath();
                ctx.moveTo(px, 0);
                ctx.lineTo(px, h);
                ctx.stroke();
            }
            for (let y = top; y <= bottom; y++) {
                const py = oy + (y - this.bounds.top) * scale;
                ctx.beginPath();
                ctx.moveTo(0, py);
                ctx.lineTo(w, py);
                ctx.stroke();
            }
        }
        ctx.fillStyle = '#a9f2bd';
        for (const [x, y] of cells) {
            const px = ox + (x - this.bounds.left) * scale, py = oy + (y - this.bounds.top) * scale;
            if (px + scale < 0 || py + scale < 0 || px > w || py > h)
                continue;
            const gap = scale > 4 ? Math.max(.5, scale * .07) : 0;
            ctx.fillRect(px + gap, py + gap, Math.max(.5, scale - 2 * gap), Math.max(.5, scale - 2 * gap));
        }
        if (paper) {
            ctx.strokeStyle = '#7198a6';
            ctx.lineWidth = 1;
            ctx.setLineDash([4, 4]);
            ctx.strokeRect(ox - this.bounds.left * scale, oy - this.bounds.top * scale, 8 * scale, 8 * scale);
            ctx.setLineDash([]);
        }
    }
}

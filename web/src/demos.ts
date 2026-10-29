import { api, escape, message, post } from './api';
import { canvasContext, drawBats, drawLife, lifeBounds, type Bounds } from './drawing';
import type { BatsResult, Cell, DemoState, LifeResult, Preset, Replay, Run } from './types';
export class Demos {
    readonly element = document.createElement('section');
    private presets: Preset[] = [];
    private current: Preset | null = null;
    private life: LifeResult | null = null;
    private stage = 0;
    private maxStage = 2;
    private request = 0;
    private shared: DemoState = { kind: 'life', preset: 'P1', stage: 0, motion: false, playing: false, loop: true, updated_at_ms: 0 };
    private clockOffset = 0;
    private emitting = Promise.resolve();
    private lastPaintedStage = -1;
    private lastMotionFrame = -1;
    private loadingPattern = '';
    private canvas: HTMLCanvasElement;
    private bounds: Bounds = { left: -2, top: -2, size: 12 };
    private motionBounds: Bounds = { left: -2, top: -2, size: 12 };
    private kind: 'life' | 'bats' = 'life';
    private batsRun: Run | null = null;
    private batsReplays = new Map<number, Replay>();
    private batsPending = new Set<string>();
    private genePanel: HTMLElement;
    constructor(private readOnly = false, private onChange: (change: Partial<DemoState>) => Promise<void> = async () => {}) {
        this.element.className = 'demo-view';
        this.element.hidden = true;
        this.element.innerHTML = `<div class="demo-toolbar" ${readOnly ? 'hidden' : ''}><label>Паттерны <select class="pattern-picker" aria-label="Паттерны"><option value="P1">Блок</option></select></label><button class="bats-demo-link">Показ мышей</button><button class="demo-motion" aria-pressed="false">В движении</button><button class="demo-auto" aria-pressed="false">Авто</button><label class="loop-control"><input class="demo-loop" type="checkbox" checked>Повторять</label><div class="demo-navigation"><button class="demo-back">Назад</button><button class="demo-reset" aria-label="Сначала">↺</button><span class="demo-position"></span><button class="demo-next">Дальше</button></div></div>
        <div class="demo-main"><div class="demo-board"><canvas class="demo-canvas" aria-label="Паттерн в игре Жизнь"></canvas><div class="demo-step" data-testid="demo-step">Шаг 0</div></div><div class="demo-explanation"><span class="demo-pattern-name"></span><h3 data-testid="demo-caption">Выберите паттерн</h3><p class="demo-description"></p><div class="demo-legend"><span class="legend-alive">Живые</span><span class="legend-birth">Появятся</span><span class="legend-death">Исчезнут</span></div></div></div>`;
        this.canvas = this.element.querySelector('canvas')!;
        this.genePanel = document.createElement('div');
        this.genePanel.className = 'gene-panel';
        this.genePanel.hidden = true;
        this.genePanel.dataset.testid = 'breeding-example';
        this.element.querySelector('.demo-board')!.append(this.genePanel);
        this.element.querySelector('.bats-demo-link')!.addEventListener('click', () => this.startBats());
        this.element.querySelector('.demo-next')!.addEventListener('click', () => this.next());
        this.element.querySelector('.demo-back')!.addEventListener('click', () => this.back());
        this.element.querySelector('.demo-reset')!.addEventListener('click', () => { this.stage = 0; this.emit({ stage: 0, motion: false, playing: false }); this.render(); });
        this.element.querySelector<HTMLSelectElement>('.pattern-picker')!.addEventListener('change', event => this.select((event.target as HTMLSelectElement).value));
        this.element.querySelector('.demo-motion')!.addEventListener('click', () => { this.emit({ motion: !this.shared.motion, playing: !this.shared.motion, stage: this.stage }); this.renderControls(); });
        this.element.querySelector('.demo-auto')!.addEventListener('click', () => { this.emit({ motion: false, playing: !this.shared.playing, stage: this.stage }); this.renderControls(); });
        this.element.querySelector<HTMLInputElement>('.demo-loop')!.addEventListener('change', event => this.emit({ loop: (event.target as HTMLInputElement).checked, stage: this.stage }));
        document.addEventListener('keydown', event => {
            if (this.readOnly || this.element.hidden || (event.target as HTMLElement).closest('input,select,textarea'))
                return;
            if (['ArrowRight', 'PageDown', ' '].includes(event.key)) {
                event.preventDefault();
                this.next();
            }
            if (['ArrowLeft', 'PageUp'].includes(event.key)) {
                event.preventDefault();
                this.back();
            }
        });
        new ResizeObserver(() => {
            if (this.shared.playing && this.shared.motion) {
                this.lastMotionFrame = -1;
                this.tick(performance.now());
            } else this.render();
        }).observe(this.canvas);
    }
    setPresets(presets: Preset[]) {
        this.presets = presets;
        const options = (advanced: boolean) => presets.filter(p => (p.advanced ?? Number(p.id.slice(1)) > 6) === advanced).map(p => `<option value="${escape(p.id)}">${escape(p.name)}</option>`).join('');
        this.element.querySelector<HTMLSelectElement>('.pattern-picker')!.innerHTML = `<optgroup label="Простые">${options(false)}</optgroup><optgroup label="Сложнее">${options(true)}</optgroup>`;
        if (this.shared.kind === 'life' && !this.current) this.select(this.shared.preset, false);
    }
    applyRemote(shared: DemoState, offset: number) {
        this.clockOffset = offset;
        const changed = shared.kind !== this.shared.kind || shared.preset !== this.shared.preset;
        const timelineChanged = shared.updated_at_ms !== this.shared.updated_at_ms;
        this.shared = { ...shared };
        if (changed || this.kind !== shared.kind || (shared.kind === 'life' && this.current?.id !== shared.preset)) {
            if (shared.kind === 'bats') this.startBats(false);
            else this.select(shared.preset, false);
        }
        if (timelineChanged) { this.stage = Math.min(this.maxStage, shared.stage); this.lastPaintedStage = -1; this.lastMotionFrame = -1; }
        this.renderControls();
        if (!shared.playing) this.render();
    }
    reset() { this.request++; this.loadingPattern = '';  this.current = null; this.life = null; this.batsRun = null; this.batsReplays.clear(); this.batsPending.clear(); this.lastPaintedStage = -1; this.lastMotionFrame = -1; }
    invalidateBats() { this.batsRun = null; this.batsReplays.clear(); this.batsPending.clear(); if (this.kind === 'bats') this.startBats(false); }
    private emit(change: Partial<DemoState>) {
        this.shared = { ...this.shared, ...change, updated_at_ms: Date.now() + this.clockOffset };
        this.lastPaintedStage = -1; this.lastMotionFrame = -1;
        this.emitting = this.emitting.then(() => this.onChange(change)).catch(error => { this.element.querySelector('[data-testid="demo-caption"]')!.textContent = message(error); });
        this.renderControls();
    }
    private renderControls() {
        this.element.querySelector('.demo-motion')!.setAttribute('aria-pressed', String(this.shared.motion && this.shared.playing));
        this.element.querySelector('.demo-auto')!.setAttribute('aria-pressed', String(!this.shared.motion && this.shared.playing));
        this.element.querySelector<HTMLInputElement>('.demo-loop')!.checked = this.shared.loop;
        this.element.querySelector<HTMLSelectElement>('.pattern-picker')!.value = this.shared.preset;
    }
    show(visible: boolean) {
        this.element.hidden = !visible;
        if (visible && this.shared.kind === 'life' && !this.current && this.presets.length)
            this.select(this.shared.preset, false);
        if (visible)
            requestAnimationFrame(() => this.render());
    }
    private async select(id: string, publish = true) {
        const preset = this.presets.find(p => p.id === id);
        if (!preset || (!publish && this.loadingPattern === id))
            return;
        this.loadingPattern = id;
        if (publish) this.emit({ kind: 'life', preset: id, stage: 0, motion: false, playing: false });
        const request = ++this.request;
        this.kind = 'life';
        this.canvas.hidden = false;
        this.genePanel.hidden = true;
        this.element.querySelector('.bats-demo-link')!.setAttribute('aria-pressed', 'false');
        this.element.querySelector('[data-testid="demo-caption"]')!.textContent = 'Открываем паттерн…';
        try {
            const result = await api<LifeResult>(`/api/demos/life/${encodeURIComponent(id)}`);
            if (request !== this.request)
                return;
            this.loadingPattern = '';
            this.current = preset;
            this.life = result;
            this.stage = publish ? 0 : this.shared.stage;
            const generations = ['P1', 'P2'].includes(id) ? 1 : ['P3', 'P4', 'P5'].includes(id) ? 2 : id === 'P9' ? 3 : id === 'P10' ? 15 : id === 'P12' ? 130 : id === 'P13' ? 30 : ['P8', 'P11'].includes(id) ? 20 : 4;
            this.maxStage = generations * 2;
            this.stage = Math.max(0, Math.min(this.maxStage, this.stage));
            this.bounds = lifeBounds(result.frames.slice(0, generations + 1));
            this.motionBounds = lifeBounds(result.frames);
            this.element.querySelectorAll<HTMLElement>('[data-preset]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.preset === id)));
            this.render();
        }
        catch (error) {
            if (request !== this.request) return;
            this.element.querySelector('[data-testid="demo-caption"]')!.textContent = message(error);
        }
    }
    private next() { this.stage = Math.min(this.maxStage, this.stage + 1); this.emit({ stage: this.stage, motion: false, playing: false }); this.render(); }
    private back() { this.stage = Math.max(0, this.stage - 1); this.emit({ stage: this.stage, motion: false, playing: false }); this.render(); }
    private render() {
        if (this.kind === 'bats') {
            this.renderBats();
            return;
        }
        if (!this.life || !this.current || this.element.hidden)
            return;
        const generation = Math.floor(this.stage / 2);
        const transition = this.stage % 2 === 1;
        const cells = this.life.frames[generation]?.cells || [];
        const next = this.life.frames[generation + 1]?.cells || [];
        drawLife(this.canvas, cells, this.bounds);
        let title = generation === 0 ? 'Начало' : `Шаг ${generation}`;
        let description = generation === 0 ? 'Живые клетки отмечены зелёным.' : 'Все клетки меняются одновременно.';
        const old = new Set(cells.map(cell => cell.join(','))), upcoming = new Set(next.map(cell => cell.join(',')));
        const births = next.filter(cell => !old.has(cell.join(',')));
        const deaths = cells.filter(cell => !upcoming.has(cell.join(',')));
        if (transition) {
            this.annotate(cells, births, deaths);
            if (births.length) {
                title = '3 соседа — новая клетка';
                description = 'У этой пустой клетки 3 соседа. Здесь появится клетка.';
            }
            else if (deaths.length) {
                title = 'Некоторые клетки исчезнут';
                description = 'У них мало или слишком много соседей.';
            }
            else {
                title = 'Паттерн остаётся';
                description = 'У живых клеток 2 или 3 соседа. Все остаются на месте.';
            }
        }
        else if (generation > 0) {
            const initial = new Set(this.life.frames[0].cells.map(cell => cell.join(',')));
            if (cells.length === initial.size && cells.every(cell => initial.has(cell.join(',')))) {
                const period = ['P1','P2'].includes(this.current.id) ? 1 : ['P3','P4','P5'].includes(this.current.id) ? 2 : this.current.id === 'P9' ? 3 : this.current.id === 'P10' ? 15 : null;
                description = period === 1 ? 'Ничего не изменилось. Клетки остаются на месте.' : period ? `Паттерн вернулся. Он повторяется через ${period} ${period < 5 ? 'шага' : 'шагов'}.` : 'Паттерн вернулся в начало.';
            }
            if (generation === 4 && ['P6', 'P7'].includes(this.current.id)) {
                title = 'Паттерн сдвинулся';
                description = this.current.id === 'P6' ? 'За 4 шага — на 1 клетку вправо и вниз.' : 'За 4 шага — на 2 клетки влево.';
                this.showDisplacement(this.life.frames[0].cells, cells);
            }
        }
        this.element.querySelector('.demo-pattern-name')!.textContent = this.current.name;
        this.element.querySelector('[data-testid="demo-caption"]')!.textContent = title;
        this.element.querySelector('.demo-description')!.textContent = description;
        this.element.querySelector('.demo-step')!.textContent = `Шаг ${generation}${transition ? ' → ' + (generation + 1) : ''}`;
        this.element.querySelector('.demo-position')!.textContent = `${this.stage + 1} / ${this.maxStage + 1}`;
        this.element.querySelector<HTMLButtonElement>('.demo-back')!.disabled = this.stage === 0;
        this.element.querySelector<HTMLButtonElement>('.demo-next')!.disabled = this.stage === this.maxStage;
        this.element.querySelector<HTMLElement>('.demo-legend')!.hidden = !transition;
    }
    private async startBats(publish = true) {
        if (publish) this.emit({ kind: 'bats', stage: 0, motion: false, playing: false });
        const request = ++this.request;
        this.kind = 'bats';
        this.stage = publish ? 0 : this.shared.stage;
        this.maxStage = 4;
        this.canvas.hidden = false;
        this.genePanel.hidden = true;
        this.element.querySelector('[data-testid="demo-caption"]')!.textContent = 'Готовим пример полёта…';
        this.element.querySelector('.demo-description')!.textContent = 'Считаем настоящий запуск с отдельным стартом.';
        this.element.querySelector('.bats-demo-link')!.setAttribute('aria-pressed', 'true');
        this.element.querySelectorAll('[data-preset]').forEach(button => button.setAttribute('aria-pressed', 'false'));
        canvasContext(this.canvas);
        try {
            if (!this.batsRun?.result) {
                const started = await post<{
                    run_id: string;
                }>('/api/demos/bats', {});
                for (let poll = 0; poll < 100; poll++) {
                    const run = await api<Run>(`/api/runs/${encodeURIComponent(started.run_id)}`);
                    if (request !== this.request)
                        return;
                    if (run.status === 'failed')
                        throw new Error(typeof run.error === 'string' ? run.error : run.error?.message || 'Не удалось открыть полёт');
                    if (run.status === 'complete') {
                        this.batsRun = run;
                        break;
                    }
                    await new Promise(resolve => setTimeout(resolve, 200));
                }
            }
            if (request !== this.request)
                return;
            if (!this.batsRun?.result)
                throw new Error('Не удалось открыть полёт. Попробуйте ещё раз.');
            await this.loadBatsReplay(1);
            if (request !== this.request) return;
            this.renderBats();
        }
        catch (error) {
            if (request !== this.request) return;
            this.element.querySelector('[data-testid="demo-caption"]')!.textContent = message(error);
        }
    }
    private async loadBatsReplay(generation: number) {
        if (!this.batsRun || this.batsRun.result?.kind !== 'bats' || this.batsReplays.has(generation)) return;
        const runId = this.batsRun.id, key = `${runId}:${generation}`;
        if (this.batsPending.has(key)) return;
        this.batsPending.add(key);
        try {
            const replay = await api<Replay>(`/api/runs/${encodeURIComponent(this.batsRun.id)}/replay?repeat=${this.batsRun.result.median_repeat_index}&generation=${generation}`);
            if (this.batsRun?.id !== runId) return;
            this.batsReplays.set(generation, replay);
            if (this.kind === 'bats')
                this.renderBats();
        }
        catch (error) {
            if (this.batsRun?.id !== runId) return;
            this.element.querySelector('[data-testid="demo-caption"]')!.textContent = message(error);
        }
        finally {
            this.batsPending.delete(key);
        }
    }
    tick(now: number) {
        if (this.element.hidden) return;
        const elapsed = Math.max(0, Date.now() + this.clockOffset - this.shared.updated_at_ms);
        if (this.shared.playing && this.shared.motion && this.kind === 'life' && this.life && this.current) {
            const count = this.life.frames.length;
            const raw = Math.floor(elapsed / 90);
            const index = this.shared.loop ? raw % count : Math.min(count - 1, raw);
            if (index !== this.lastMotionFrame) {
                this.lastMotionFrame = index;
                const frame = this.life.frames[index];
                drawLife(this.canvas, frame.cells, this.motionBounds);
                this.element.querySelector('.demo-step')!.textContent = `Шаг ${frame.generation}`;
                this.element.querySelector('.demo-pattern-name')!.textContent = this.current.name;
                this.element.querySelector('[data-testid="demo-caption"]')!.textContent = 'Смотрим движение';
                this.element.querySelector('.demo-description')!.textContent = this.current.id === 'P13' ? 'Новые глайдеры появляются каждые 30 шагов.' : 'Все клетки меняются одновременно.';
                this.element.querySelector<HTMLElement>('.demo-legend')!.hidden = true;
            }
            return;
        }
        if (this.shared.playing && !this.shared.motion) {
            const raw = this.shared.stage + Math.floor(elapsed / 1600);
            const stage = this.shared.loop ? raw % (this.maxStage + 2) : Math.min(this.maxStage, raw);
            this.stage = Math.min(stage, this.maxStage);
            if (this.stage !== this.lastPaintedStage) { this.lastPaintedStage = this.stage; this.render(); }
        }
        if (this.kind !== 'bats') return;
        if (this.shared.playing && this.shared.motion) {
            const segment = Math.floor(elapsed / 2100);
            const index = this.shared.loop ? segment % 5 : Math.min(4, segment);
            const generation = [1, 10, 20, 40, 60][index];
            const replay = this.batsReplays.get(generation);
            if (!replay) this.loadBatsReplay(generation);
            else {
                this.canvas.hidden = false; this.genePanel.hidden = true;
                drawBats(this.canvas, replay, !this.shared.loop && segment >= 5 ? 120 : Math.min(120, elapsed % 2100 / 15), now);
                this.element.querySelector('.demo-step')!.textContent = `Поколение ${generation}`;
                this.element.querySelector('[data-testid="demo-caption"]')!.textContent = generation === 60 ? 'Путь найден' : 'Учимся летать';
                this.element.querySelector('.demo-description')!.textContent = 'Новые поколения всё лучше находят путь к выходу.';
            }
            return;
        }
        const generation = [1, 1, 1, 20, 60][this.stage];
        const replay = this.batsReplays.get(generation);
        if (replay && this.stage !== 2) drawBats(this.canvas, replay, this.stage === 1 && !this.shared.motion ? 120 : this.shared.motion && !this.shared.loop ? Math.min(120, elapsed / 15) : now / 15 % 145, now, this.stage === 1);
    }
    private renderBats() {
        if (this.element.hidden || !this.batsRun?.result || this.batsRun.result.kind !== 'bats')
            return;
        const result: BatsResult = this.batsRun.result;
        const generation = [1, 1, 1, 20, 60][this.stage];
        const replay = this.batsReplays.get(generation);
        this.canvas.hidden = this.stage === 2 && !!replay?.breeding_example;
        this.genePanel.hidden = !this.canvas.hidden;
        const pool = replay?.parent_pool_size || 8;
        const captions = ['Первые полёты', 'Выбираем родителей', 'Собираем новый план', 'Новые поколения', 'Путь найден'];
        const descriptions = [
            'У каждой мыши свой план движений. В полёте он не меняется.',
            `Планы ${pool} лучших мышей станут родителями. Они отмечены жёлтым.`,
            replay?.breeding_example?.mutated_indices.length ? 'Два плана смешались. Некоторые шаги случайно изменились — они обведены жёлтым.' : 'Два плана смешались. В этом примере случайных изменений не было.',
            'Между поколениями появляются новые планы. Мыши всё лучше обходят стену.',
            `В этом примере у выхода ${result.median_arrivals} мышей. Это один удачный путь, а не секретный код победы.`,
        ];
        this.element.querySelector('.demo-pattern-name')!.textContent = 'Летучие мыши · один настоящий пример';
        this.element.querySelector('[data-testid="demo-caption"]')!.textContent = captions[this.stage];
        this.element.querySelector('.demo-description')!.textContent = descriptions[this.stage];
        this.element.querySelector('.demo-step')!.textContent = this.stage === 2 ? 'Как появился новый план' : `Поколение ${generation}`;
        this.element.querySelector('.demo-position')!.textContent = `${this.stage + 1} / 5`;
        this.element.querySelector<HTMLElement>('.demo-legend')!.hidden = true;
        this.element.querySelector<HTMLButtonElement>('.demo-back')!.disabled = this.stage === 0;
        this.element.querySelector<HTMLButtonElement>('.demo-next')!.disabled = this.stage === 4;
        if (!replay) {
            this.loadBatsReplay(generation);
            return;
        }
        if (this.stage === 2 && replay.breeding_example)
            this.genePanel.innerHTML = this.geneExample(replay.breeding_example);
        this.tick(performance.now());
    }
    private geneExample(example: NonNullable<Replay['breeding_example']>): string {
        const focus = example.crossover_at;
        const start = Math.max(0, Math.min(example.child_genome.length - 10, focus - 4));
        const rows = [example.parent_genomes[0], example.parent_genomes[1], example.child_genome];
        const labels = ['План 1', 'План 2', 'Новый план'];
        let svg = `<svg viewBox="0 0 650 340" role="img" aria-label="Два родительских плана и новый план"><text x="45" y="30" fill="#c5d6ba" font-size="14">Часть плана: шаги ${start + 1}–${Math.min(start + 10, example.child_genome.length)}</text>`;
        for (let row = 0; row < 3; row++) {
            const y = 78 + row * 78;
            svg += `<text x="45" y="${y + 4}" fill="#c5d6ba" font-size="14">${labels[row]}</text>`;
            for (let n = 0; n < 10; n++) {
                const index = start + n, gene = rows[row]?.[index];
                if (!gene)
                    continue;
                const x = 180 + n * 42;
                const angle = Math.atan2(gene[1], gene[0]) * 180 / Math.PI;
                const color = row === 0 ? '#9bc49c' : row === 1 ? '#91b8b3' : index < example.crossover_at ? '#9bc49c' : '#91b8b3';
                svg += `<rect x="${x - 16}" y="${y - 17}" width="33" height="33" rx="5" fill="#254238"/>`;
                if (row === 2 && example.mutated_indices.includes(index))
                    svg += `<circle cx="${x}" cy="${y}" r="18" fill="none" stroke="#f0d37c" stroke-width="2"/>`;
                svg += `<path transform="translate(${x} ${y}) rotate(${angle})" d="M-8 0H8M3-5 8 0 3 5" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round"/>`;
            }
        }
        svg += '<path d="M590 78h32v150h-32m6-5-6 5 6 5" fill="none" stroke="#9bc49c" stroke-width="2"/><path d="M590 156h20v84h-20m6-5-6 5 6 5" fill="none" stroke="#91b8b3" stroke-width="2"/>';
        const changed = example.mutated_indices[0];
        if (changed !== undefined) {
            const before = example.parent_genomes[changed < example.crossover_at ? 0 : 1][changed];
            const after = example.child_genome[changed];
            const arrow = (gene: Cell, x: number, color: string) => `<path transform="translate(${x} 304) rotate(${Math.atan2(gene[1], gene[0]) * 180 / Math.PI})" d="M-8 0H8M3-5 8 0 3 5" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round"/>`;
            svg += `<text x="45" y="309" fill="#c5d6ba" font-size="13">Случайное изменение · шаг ${changed + 1}</text>${arrow(before, 365, '#a6c6a1')}<path d="M390 304h30m-6-5 6 5-6 5" fill="none" stroke="#8da586" stroke-width="1.5"/><circle cx="450" cy="304" r="18" fill="none" stroke="#f0d37c" stroke-width="2"/>${arrow(after, 450, '#f0d37c')}`;
        }
        svg += '</svg>';
        return svg;
    }
    private geometry() {
        const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
        const scale = Math.min(w, h) / this.bounds.size;
        return { scale, ox: (w - this.bounds.size * scale) / 2, oy: (h - this.bounds.size * scale) / 2 };
    }
    private center(cell: Cell): Cell {
        const { scale, ox, oy } = this.geometry();
        return [ox + (cell[0] - this.bounds.left + .5) * scale, oy + (cell[1] - this.bounds.top + .5) * scale];
    }
    private annotate(cells: Cell[], births: Cell[], deaths: Cell[]) {
        const ctx = this.canvas.getContext('2d')!;
        const { scale } = this.geometry();
        for (const cell of births) {
            const [x, y] = this.center(cell);
            ctx.strokeStyle = '#f1d374';
            ctx.lineWidth = 2;
            ctx.strokeRect(x - scale * .36, y - scale * .36, scale * .72, scale * .72);
            ctx.beginPath();
            ctx.moveTo(x - scale * .15, y);
            ctx.lineTo(x + scale * .15, y);
            ctx.moveTo(x, y - scale * .15);
            ctx.lineTo(x, y + scale * .15);
            ctx.stroke();
        }
        for (const cell of deaths) {
            const [x, y] = this.center(cell);
            ctx.strokeStyle = '#e9a078';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x - scale * .27, y - scale * .27);
            ctx.lineTo(x + scale * .27, y + scale * .27);
            ctx.moveTo(x + scale * .27, y - scale * .27);
            ctx.lineTo(x - scale * .27, y + scale * .27);
            ctx.stroke();
        }
        const focus = births[0];
        if (focus) {
            const neighbors = cells.filter(cell => Math.abs(cell[0] - focus[0]) <= 1 && Math.abs(cell[1] - focus[1]) <= 1);
            const end = this.center(focus);
            for (const neighbor of neighbors) {
                const start = this.center(neighbor);
                this.arrow(start, end, '#f1d374', 1.5);
            }
        }
    }
    private showDisplacement(initial: Cell[], current: Cell[]) {
        const ctx = this.canvas.getContext('2d')!;
        const { scale } = this.geometry();
        ctx.strokeStyle = '#c6d5bb99';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        for (const cell of initial) {
            const [x, y] = this.center(cell);
            ctx.strokeRect(x - scale * .38, y - scale * .38, scale * .76, scale * .76);
        }
        ctx.setLineDash([]);
        const average = (cells: Cell[]): Cell => [cells.reduce((s, c) => s + c[0], 0) / cells.length, cells.reduce((s, c) => s + c[1], 0) / cells.length];
        this.arrow(this.center(average(initial)), this.center(average(current)), '#f1d374', 3);
    }
    private arrow(from: Cell, to: Cell, color: string, width: number) {
        const ctx = this.canvas.getContext('2d')!;
        const angle = Math.atan2(to[1] - from[1], to[0] - from[0]);
        const distance = Math.hypot(to[0] - from[0], to[1] - from[1]);
        if (distance < 1)
            return;
        const trim = Math.min(distance * .2, 10);
        const x = to[0] - Math.cos(angle) * trim, y = to[1] - Math.sin(angle) * trim;
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(from[0] + Math.cos(angle) * trim, from[1] + Math.sin(angle) * trim);
        ctx.lineTo(x, y);
        ctx.lineTo(x - Math.cos(angle - .5) * 7, y - Math.sin(angle - .5) * 7);
        ctx.moveTo(x, y);
        ctx.lineTo(x - Math.cos(angle + .5) * 7, y - Math.sin(angle + .5) * 7);
        ctx.stroke();
    }
}

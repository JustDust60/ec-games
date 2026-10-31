import './demos.css';
import { api, escape, message, post } from './api';
import { canvasContext, drawBats, drawLife, lifeBounds, type Bounds } from './drawing';
import type { Cell, DemoState, LifeResult, Preset, Replay, Run, BatsController } from './types';
import { batsNumber, flightHorizon, teachingGenerations, calculationCaption } from './bats-metadata';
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
    private geneKey = '';
    constructor(private readOnly = false, private onChange: (change: Partial<DemoState>) => Promise<void> = async () => {}) {
        this.element.className = `demo-view classic-demo${readOnly ? ' classic-projection' : ''}`;
        this.element.hidden = true;
        this.element.innerHTML = `<aside class="demo-side" ${readOnly ? 'hidden' : ''}><h2>Паттерны</h2><div class="pattern-list"></div><button class="bats-demo-link">Показ мышей <span aria-hidden="true">→</span></button></aside>
        <div class="demo-main"><div class="demo-board"><canvas class="demo-canvas" aria-label="Паттерн в игре Жизнь"></canvas><div class="demo-step" data-testid="demo-step">Шаг 0</div><div class="demo-senses" aria-label="Что слышит мышь" hidden></div><div class="demo-hunger" role="meter" aria-label="Голод ведущей мыши" aria-valuemin="0" hidden><span>Голод</span><output></output><div class="demo-hunger-track"><i></i></div></div><progress class="calculation-progress" aria-label="Расчёт учебного полёта" hidden></progress></div><div class="demo-explanation"><span class="demo-pattern-name"></span><h3 data-testid="demo-caption">Выберите паттерн</h3><p class="demo-description"></p><div class="demo-teaching-notes" hidden></div><div class="demo-legend"><span class="legend-alive">Живые</span><span class="legend-birth">Появятся</span><span class="legend-death">Исчезнут</span></div></div><nav class="demo-navigation" aria-label="Шаги показа" ${readOnly ? 'hidden' : ''}><button class="demo-back">Назад</button><button class="demo-reset" aria-label="Сначала">↺</button><span class="demo-position"></span><button class="demo-loop" aria-pressed="false"><span aria-hidden="true">▶</span> Повторять</button><button class="demo-next">Дальше <span aria-hidden="true">→</span></button></nav></div>`;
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
        this.element.querySelector('.pattern-list')!.addEventListener('click', event => {
            const card = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-preset]');
            if (card) this.select(card.dataset.preset!);
        });
        this.element.querySelector('.demo-loop')!.addEventListener('click', () => {
            const playing = !(this.shared.playing && this.shared.motion);
            this.emit({ motion: playing, playing, loop: true, stage: this.stage });
            this.render();
        });
        document.addEventListener('keydown', event => {
            if (this.readOnly || this.element.hidden || (event.target as HTMLElement).closest('input,select,textarea'))
                return;
            if (event.key === ' ' && (event.target as HTMLElement).closest('button,a,[role="button"]'))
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
        const cards = (advanced: boolean) => presets.filter(p => (p.advanced ?? Number(p.id.slice(1)) > 6) === advanced).map(p => {
            const xs = p.cells.map(cell => cell[0]), ys = p.cells.map(cell => cell[1]);
            const left = Math.min(...xs) - 1, top = Math.min(...ys) - 1;
            const width = Math.max(...xs) - left + 2, height = Math.max(...ys) - top + 2;
            const picture = `<svg class="mini-pattern" viewBox="${left} ${top} ${width} ${height}" aria-hidden="true">${p.cells.map(([x,y]) => `<rect x="${x}" y="${y}" width=".85" height=".85"/>`).join('')}</svg>`;
            return `<button class="demo-preset" data-preset="${escape(p.id)}" aria-label="${escape(p.name)}" aria-pressed="false">${picture}<span>${escape(p.name)}</span><span class="preset-arrow" aria-hidden="true">↗</span></button>`;
        }).join('');
        this.element.querySelector('.pattern-list')!.innerHTML = `<section><h3>Простые</h3>${cards(false)}</section><section><h3>Сложнее</h3>${cards(true)}</section>`;
        this.renderControls();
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
        if (timelineChanged) { this.stage = Math.min(this.maxStage, shared.stage); this.lastMotionFrame = -1; }
        this.renderControls();
        this.render();
    }
    reset() { this.request++; this.loadingPattern = '';  this.current = null; this.life = null; this.batsRun = null; this.batsReplays.clear(); this.batsPending.clear(); this.lastMotionFrame = -1; }
    invalidateBats() { this.batsRun = null; this.batsReplays.clear(); this.batsPending.clear(); if (this.kind === 'bats') this.startBats(false); }
    private emit(change: Partial<DemoState>) {
        this.shared = { ...this.shared, ...change, updated_at_ms: Date.now() + this.clockOffset };
        this.lastMotionFrame = -1;
        this.emitting = this.emitting.then(() => this.onChange(change)).catch(error => { this.element.querySelector('[data-testid="demo-caption"]')!.textContent = message(error); });
        this.renderControls();
    }
    private renderControls() {
        const loop = this.element.querySelector<HTMLButtonElement>('.demo-loop')!;
        loop.setAttribute('aria-pressed', String(this.shared.motion && this.shared.playing));
        loop.disabled = this.kind === 'bats' && this.stage === 2;
        this.element.querySelectorAll<HTMLElement>('[data-preset]').forEach(button => button.setAttribute('aria-pressed', String(this.shared.kind === 'life' && button.dataset.preset === this.shared.preset)));
        this.element.querySelector('.bats-demo-link')!.setAttribute('aria-pressed', String(this.shared.kind === 'bats'));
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
        this.element.querySelector<HTMLElement>('.demo-teaching-notes')!.hidden = true;
        this.element.querySelector<HTMLElement>('.demo-hunger')!.hidden = true;
        this.element.querySelector<HTMLElement>('.calculation-progress')!.hidden = true;
        this.canvas.setAttribute('aria-label', 'Паттерн в игре Жизнь');
        this.element.querySelector<HTMLElement>('.demo-senses')!.hidden = true;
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
            this.loadingPattern = '';
            this.element.querySelector('[data-testid="demo-caption"]')!.textContent = message(error);
        }
    }
    private next() { this.stage = Math.min(this.maxStage, this.stage + 1); this.emit({ stage: this.stage, motion: false, playing: false }); this.render(); }
    private back() { this.stage = Math.max(0, this.stage - 1); this.emit({ stage: this.stage, motion: false, playing: false }); this.render(); }
    private render() {
        if (this.shared.playing && this.shared.motion && this.kind === 'life' && this.life) { this.lastMotionFrame = -1; this.tick(performance.now()); return; }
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
        this.canvas.setAttribute('aria-label', 'Летучие мыши слышат и выбирают путь');
        this.element.querySelector<HTMLElement>('.demo-senses')!.hidden = true;
        this.maxStage = 4;
        this.stage = publish ? 0 : Math.max(0, Math.min(this.maxStage, this.shared.stage));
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
                    const bar = this.element.querySelector<HTMLProgressElement>('.calculation-progress')!;
                    bar.hidden = run.status !== 'running' || !run.calculation_progress;
                    if (run.calculation_progress && run.status === 'running') {
                        bar.max = run.calculation_progress.total;
                        bar.value = run.calculation_progress.completed;
                        this.element.querySelector('.demo-step')!.textContent = calculationCaption(run.calculation_progress);
                    }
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
            this.element.querySelector<HTMLElement>('.calculation-progress')!.hidden = true;
            if (this.batsRun.result.kind !== 'bats' || !this.batsRun.result.controller) throw new Error('Учебный пример ещё не обновлён. Перезапустите игру.');
            await this.loadBatsReplay(teachingGenerations(this.batsRun.result)[0]);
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
        if (this.element.hidden || !this.shared.playing || !this.shared.motion) return;
        const elapsed = Math.max(0, Date.now() + this.clockOffset - this.shared.updated_at_ms);
        if (this.kind === 'life' && this.life && this.current) {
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
        if (this.kind !== 'bats' || this.stage === 2 || this.batsRun?.result?.kind !== 'bats') return;
        const generation = teachingGenerations(this.batsRun.result)[this.stage];
        const replay = this.batsReplays.get(generation);
        if (!replay) this.loadBatsReplay(generation);
        else {
            const phase = this.shared.loop ? elapsed % 8000 / 8000 : Math.min(1, elapsed / 8000);
            const tick = Math.min(1, phase * 1.2) * flightHorizon(replay, this.batsRun.result);
            this.drawFlight(replay, tick, now);
        }
    }
    private renderBats() {
        if (this.element.hidden || !this.batsRun?.result || this.batsRun.result.kind !== 'bats') return;
        const result = this.batsRun.result;
        if (!result.controller) return;
        const generation = teachingGenerations(result)[this.stage];
        const replay = this.batsReplays.get(generation);
        this.canvas.hidden = this.stage === 2 && !!replay?.breeding_example;
        this.genePanel.hidden = !this.canvas.hidden;
        this.element.querySelector<HTMLElement>('.demo-senses')!.hidden = true;
        const pool = replay?.parent_pool_size;
        const captions = ['Первые полёты', 'Выбираем родителей', 'Собираем новые правила', 'Новые поколения', result.median_arrivals >= (result.target_arrivals || 1) ? 'Путь найден' : 'Итог полёта'];
        const descriptions = [
            `Мышь слышит стены и еду. Помнит места${result.controller.hidden_units ? ` и меняет ${result.controller.hidden_units} числа в памяти` : ''}. После удара может лететь дальше.`,
            pool === undefined ? 'Выбираем лучших мышей. Их правила помогут новому поколению.' : `Лучшие ${pool} мышей станут родителями. Они отмечены жёлтым.`,
            replay?.breeding_example?.mutated_indices.length ? 'Часть правил от одного родителя, часть — от другого. Случайные изменения обведены жёлтым.' : 'Часть правил от одного родителя, часть — от другого. В этом примере случайных изменений не было.',
            'Между поколениями правила меняются. Во время полёта мышь слышит и помнит, но не меняет свои правила.',
            `В этом примере у выхода ${result.median_arrivals} из ${result.budgets.population} мышей. Это настоящий запуск на простой учебной карте.`,
        ];
        this.element.querySelector('.demo-pattern-name')!.textContent = 'Летучие мыши · слышим, помним, выбираем';
        this.element.querySelector('[data-testid="demo-caption"]')!.textContent = captions[this.stage];
        this.element.querySelector('.demo-description')!.textContent = descriptions[this.stage];
        const teachingNotes = [
            [['echo', 'Эхо', 'Близко — слышим рядом. Далеко — слышим дальше, но голод растёт быстрее.'], ['pace', 'Темп', 'Быстро — длиннее шаг, но голод растёт быстрее. Это не скорость показа.']],
            [['parents', 'Родители', 'Сколько лучших мышей дадут правила детям. Много — больше, Мало — меньше.']],
            [['mutation', 'Изменения', 'Мягкие — меняем правила чуть-чуть. Средние — больше. Смелые — сильнее всего.']],
            [['hunger', 'Голод', 'В полёте голод растёт. Слишком большой голод — мышь остановится.'], ['food', 'Еда', 'Еда снижает голод и помогает лететь дальше.'], ['danger', 'Опасные плитки', 'Здесь голод растёт быстрее.']],
            [],
        ][this.stage];
        const notes = this.element.querySelector<HTMLElement>('.demo-teaching-notes')!;
        const noteHtml = teachingNotes.map(([key, title, text]) => `<p data-demo-explanation="${key}"><strong>${title}.</strong> ${text}</p>`).join('');
        if (notes.innerHTML !== noteHtml) notes.innerHTML = noteHtml;
        notes.hidden = !teachingNotes.length;
        this.element.querySelector<HTMLElement>('.demo-hunger')!.hidden = this.stage === 2;
        this.element.querySelector('.demo-step')!.textContent = this.stage === 2 ? 'Как появились новые правила' : `Поколение ${generation}`;
        this.element.querySelector('.demo-position')!.textContent = `${this.stage + 1} / 5`;
        this.element.querySelector<HTMLElement>('.demo-legend')!.hidden = true;
        this.element.querySelector<HTMLButtonElement>('.demo-back')!.disabled = this.stage === 0;
        this.element.querySelector<HTMLButtonElement>('.demo-next')!.disabled = this.stage === 4;
        if (!replay) { this.loadBatsReplay(generation); return; }
        const board = this.element.querySelector<HTMLElement>('.demo-board')!;
        const compact = board.clientWidth < 760 || board.clientHeight < 430;
        const narrow = board.clientWidth < 460;
        this.genePanel.classList.toggle('low-board', board.clientHeight < 430);
        const key = `${this.batsRun.id}:${generation}:${compact}:${narrow}`;
        if (this.stage === 2 && replay.breeding_example && this.geneKey !== key) {
            this.genePanel.innerHTML = this.geneExample(replay.breeding_example, replay.controller || result.controller, compact, narrow);
            this.geneKey = key;
        }
        this.renderControls();
        if (this.shared.playing && this.shared.motion) this.tick(performance.now());
        else if (this.stage !== 2) this.drawFlight(replay, this.stage === 0 ? 0 : flightHorizon(replay, result), Date.now() + this.clockOffset);
    }
    private drawFlight(replay: Replay, tick: number, now: number) {
        drawBats(this.canvas, replay, tick, now, this.stage === 1);
        const meter = this.element.querySelector<HTMLElement>('.demo-hunger')!;
        const leader = replay.individuals.find(individual => individual.rank === 0);
        const hunger = leader?.hunger;
        const rules = replay.course.hunger;
        meter.hidden = !rules?.enabled || !hunger?.length || this.stage === 2;
        if (!meter.hidden && hunger && rules) {
            const value = hunger[Math.max(0, Math.min(Math.floor(tick), hunger.length - 1))];
            meter.setAttribute('aria-valuenow', String(value));
            meter.setAttribute('aria-valuemax', String(rules.limit));
            meter.setAttribute('aria-valuetext', `${batsNumber(value)} из ${batsNumber(rules.limit)}`);
            meter.querySelector('output')!.textContent = `${batsNumber(value)} / ${batsNumber(rules.limit)}`;
            meter.querySelector<HTMLElement>('i')!.style.width = `${Math.min(100, value / rules.limit * 100)}%`;
        }
        if (this.stage >= 3) this.drawResourceLabels(replay);
        const badge = this.element.querySelector<HTMLElement>('.demo-senses')!;
        const observations = replay.leader_trace?.observations;
        const observation = observations?.find(candidate => candidate.tick === Math.floor(tick));
        badge.hidden = this.stage > 1 || !observation;
        if (badge.hidden || !observation) return;
        badge.textContent = `Эхо ${batsNumber(observation.echo_range)} · Мест в памяти ${observation.memory_cells} / ${observation.memory_limit}${observation.controller_state?.length ? ` · Память: ${observation.controller_state.map(batsNumber).join(' · ')}` : ''}`;
        badge.dataset.echoRange = String(observation.echo_range);
        badge.dataset.memoryCells = String(observation.memory_cells);
        const ctx = this.canvas.getContext('2d')!;
        const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
        const scale = Math.min((w - 24) / replay.course.width, (h - 24) / replay.course.height);
        const ox = (w - replay.course.width * scale) / 2, oy = (h - replay.course.height * scale) / 2;
        const [px, py] = observation.position;
        const x = ox + px * scale, y = oy + py * scale;
        const directions = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
        ctx.save();
        ctx.beginPath(); ctx.rect(ox, oy, replay.course.width * scale, replay.course.height * scale); ctx.clip();
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 4]);
        for (const [index, distance] of observation.wall_distances.entries()) {
            const direction = directions[index];
            if (!direction) continue;
            ctx.strokeStyle = observation.danger[index] > 0 ? '#ffc08b' : '#8ee4d5';
            ctx.beginPath(); ctx.moveTo(x, y);
            ctx.lineTo(x + direction[0] * distance * scale, y + direction[1] * distance * scale); ctx.stroke();
        }
        ctx.setLineDash([]);
        if (observation.food) {
            ctx.strokeStyle = '#b4f788'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(ox + observation.food[0] * scale, oy + observation.food[1] * scale, 5, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();
    }
    private drawResourceLabels(replay: Replay) {
        const ctx = this.canvas.getContext('2d');
        if (!ctx) return;
        const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
        const scale = Math.min((w - 24) / replay.course.width, (h - 24) / replay.course.height);
        const ox = (w - replay.course.width * scale) / 2, oy = (h - replay.course.height * scale) / 2;
        const food = replay.course.food?.[0], danger = replay.course.runes?.[0];
        const labels: { text: string; point: Cell; offset: Cell; color: string }[] = [];
        if (food) labels.push({ text: 'Еда', point: food.position, offset: [-55, 42], color: '#b4f788' });
        if (danger) labels.push({ text: 'Опасная зона', point: [danger[0] + danger[2] / 2, danger[1] + danger[3] / 2], offset: [62, -42], color: '#ffc08b' });
        ctx.save();
        ctx.font = `600 ${Math.max(12, Math.min(16, w / 65))}px -apple-system, sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 2;
        for (const label of labels) {
            const x = ox + label.point[0] * scale, y = oy + label.point[1] * scale;
            const width = ctx.measureText(label.text).width + 16;
            const lx = Math.max(width / 2 + 6, Math.min(w - width / 2 - 6, x + label.offset[0]));
            const ly = Math.max(72, Math.min(h - 16, y + label.offset[1]));
            ctx.strokeStyle = label.color;
            ctx.beginPath(); ctx.moveTo(lx, ly - 7); ctx.lineTo(x, y); ctx.stroke();
            const angle = Math.atan2(y - (ly - 7), x - lx);
            ctx.beginPath(); ctx.moveTo(x - Math.cos(angle - .45) * 9, y - Math.sin(angle - .45) * 9); ctx.lineTo(x, y); ctx.lineTo(x - Math.cos(angle + .45) * 9, y - Math.sin(angle + .45) * 9); ctx.stroke();
            ctx.fillStyle = '#102c27ee'; ctx.fillRect(lx - width / 2, ly - 21, width, 28);
            ctx.fillStyle = label.color; ctx.fillText(label.text, lx, ly - 2);
        }
        ctx.restore();
    }
    private geneExample(example: NonNullable<Replay['breeding_example']>, controller: BatsController, compact: boolean, narrow: boolean): string {
        const child = example.child_genome;
        if (!child?.values?.length) return '<p>Ждём пример новых правил…</p>';
        const count = Math.min(compact ? 4 : 8, child.values.length);
        const focus = Math.min(example.crossover_at, example.mutated_indices[0] ?? example.crossover_at);
        const start = Math.max(0, Math.min(child.values.length - count, focus - Math.floor(count / 2)));
        const genomes = [example.parent_genomes[0], example.parent_genomes[1], child];
        const rowLabels = ['Родитель 1', 'Родитель 2', 'Новая мышь'];
        const maximum = Math.max(1, ...genomes.flatMap(genome => genome.values.map(value => Math.abs(value))));
        const width = narrow ? 400 : 650;
        const step = narrow ? 60 : 400 / count;
        const first = narrow ? 154 : 190, labelX = compact ? 12 : 32;
        const font = compact ? 18 : 14;
        const label = (index: number) => controller.full_labels[index] || child.labels[index] || `Связь ${index + 1}`;
        let html = `<div class="gene-intro"><strong>Наследуем ${child.values.length} связей</strong><p>${controller.hidden_units ? 'Сигналы меняют память. Память помогает выбрать путь.' : 'Сигналы помогают выбрать путь.'} В полёте связи не меняются.</p><div class="controller-groups">${controller.layout.map(group => `<span data-controller-group="${escape(group.key)}">${escape(group.label)}: ${group.indices.length}</span>`).join('')}</div></div>`;
        let svg = `<svg viewBox="0 0 ${width} 260" role="img" aria-label="Настоящие связи родителей и новой мыши">`;
        for (let n = 0; n < count; n++) svg += `<text x="${first + n * step}" y="20" text-anchor="middle" fill="#c5d6ba" font-size="${font}">№ ${start + n + 1}</text>`;
        for (let row = 0; row < genomes.length; row++) {
            const y = 62 + row * 78;
            svg += `<text x="${labelX}" y="${y + 5}" fill="#c5d6ba" font-size="${font}">${rowLabels[row]}</text>`;
            for (let n = 0; n < count; n++) {
                const index = start + n, value = genomes[row].values[index];
                const x = first + n * step;
                const color = row === 0 ? '#9bc49c' : row === 1 ? '#91b8b3' : index < example.crossover_at ? '#9bc49c' : '#91b8b3';
                const height = value / maximum * 22;
                svg += `<g data-row="${row}" data-gene-index="${index}" data-gene-value="${escape(value)}"><title>${escape(label(index))}: ${escape(batsNumber(value))}</title><rect x="${x - 17}" y="${y - 26}" width="34" height="52" rx="5" fill="#254238"/><path d="M${x - 12} ${y}H${x + 12}" stroke="#789389"/><rect x="${x - 10}" y="${Math.min(y, y - height)}" width="20" height="${Math.max(1, Math.abs(height))}" fill="${color}"/>`;
                if (row === 2 && example.mutated_indices.includes(index)) svg += `<rect x="${x - 21}" y="${y - 30}" width="42" height="60" rx="8" fill="none" stroke="#f0d37c" stroke-width="2"/>`;
                svg += '</g>';
            }
        }
        const connector = narrow ? 366 : 598;
        svg += `<path d="M${connector} 62h24v150h-24m6-5-6 5 6 5" fill="none" stroke="#9bc49c" stroke-width="2"/><path d="M${connector} 140h12v84h-12m6-5-6 5 6 5" fill="none" stroke="#91b8b3" stroke-width="2"/>`;
        html += svg + '</svg>';
        html += `<div class="gene-keys">${Array.from({ length: count }, (_, n) => `<span data-connection-label="${start + n}"><b>№ ${start + n + 1}</b> ${escape(label(start + n))}</span>`).join('')}</div>`;
        const changed = example.mutated_indices[0];
        if (changed !== undefined) {
            const before = example.parent_genomes[changed < example.crossover_at ? 0 : 1].values[changed];
            const after = child.values[changed];
            const from = batsNumber(before), to = batsNumber(after);
            const change = from === to ? before === after ? 'без изменения' : 'немного изменилось' : `${from} → ${to}`;
            html += `<p class="gene-change">Случайное изменение: ${escape(label(changed))} · ${escape(change)}</p>`;
        } else html += '<p class="gene-change">Без случайных изменений в этом примере.</p>';
        return html;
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

import { api, escape, message, post } from './api';
import { drawBats, drawLife, lifeBounds, type Bounds } from './drawing';
import type { Cell, Draft, Game, Preset, Replay, Run, Slot, Submission } from './types';
export class Runner {
    readonly element: HTMLElement;
    game: Game = 'life';
    private cells = new Set<string>();
    private attempts: Record<Game, number> = { life: 1, bats: 1 };
    private mutation = 2;
    private selection = 2;
    private draft: Draft | null = null;
    private lifeEditor: HTMLElement;
    private batsEditor: HTMLElement;
    private count: HTMLElement;
    private status: HTMLElement;
    private warning: HTMLElement;
    private attempt: HTMLSelectElement;
    private preset: HTMLSelectElement;
    private start: HTMLButtonElement;
    private presets: Preset[] = [];
    private run: Run | null = null;
    private loading = false;
    private fetchingRun = false;
    private showingResult = false;
    private paused = false;
    private cursor = 0;
    private lastTick = 0;
    private speed = 1;
    private canvas: HTMLCanvasElement;
    private playback: HTMLElement;
    private metrics: HTMLElement;
    private playControls: HTMLElement;
    private repeat = 0;
    private replayCache = new Map<string, Replay>();
    private replayPending = new Set<string>();
    private replayFailures = new Map<string, number>();
    private error = '';
    private bounds: Bounds = { left: -2, top: -2, size: 12 };
    private lastDrawing = '';
    private consumedDrafts = new Set<string>();
    private edited: Record<Game, boolean> = { life: false, bats: false };
    constructor(readonly team: number, private session: () => string = () => 'Пи1') {
        this.element = document.createElement('article');
        this.element.className = 'runner';
        this.element.dataset.testid = 'runner';
        this.element.setAttribute('aria-label', `Команда ${team}`);
        this.element.innerHTML = `<header class="runner-heading"><span class="team-number">${team}</span><h2>Команда ${team}</h2><a class="expand-link" href="/team/${team}" target="_blank" aria-label="Открыть команду ${team}" title="Открыть крупно">↗</a><span class="status-pill">Новый узор</span></header>
      <div class="runner-stage"><div class="life-editor"><div class="seed-grid" role="grid" aria-label="Поле команды ${team}"></div><div class="seed-tools"><span class="small-label">Стартовый узор</span><p class="cell-count">0 из 12 клеток</p><select class="preset-select" aria-label="Образец команды ${team}"><option value="">Образец…</option></select><button class="quiet clear-seed">Очистить</button><span class="edit-hint">Нажмите на клетки</span></div></div>
      <div class="bats-editor" hidden><div class="bats-intro"><svg viewBox="0 0 100 45" aria-hidden="true"><path d="M50 19 45 9 40 16C24 5 9 10 2 3c2 21 13 29 23 22l8 13 12-9 5 9 5-9 12 9 8-13c10 7 21-1 23-22-7 7-22 2-38 13L55 9Z"/></svg><span>Найдём путь к выходу</span></div>${this.options('mutation', 'Изменения', ['Редкие', 'Средние', 'Частые'])}${this.options('selection', 'Родители', ['Из 40 лучших', 'Из 20 лучших', 'Из 8 лучших'])}</div></div>
      <div class="run-metrics" hidden></div><div class="runner-warning" role="status" hidden></div><footer class="runner-bottom"><label class="draft-team" hidden>Команда <select aria-label="Команда бланка команды ${team}">${[1, 2, 3, 4, 5, 6].map(n => `<option value="${n}" ${n === team ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label class="attempt-label">Попытка <select class="attempt-select" aria-label="Попытка команды ${team}"></select></label><div class="play-controls" hidden><button class="icon-button pause-button" aria-label="Пауза">Ⅱ</button><button class="icon-button replay-button" aria-label="Повтор">↺</button><select class="speed-select" aria-label="Скорость команды ${team}"><option value="0.5">½×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select></div><button class="quiet edit-button" hidden>Изменить</button><button class="start-button" disabled>Старт <span aria-hidden="true">→</span></button></footer>`;
        const find = <T extends Element>(selector: string) => this.element.querySelector<T>(selector)!;
        this.lifeEditor = find('.life-editor');
        this.batsEditor = find('.bats-editor');
        this.count = find('.cell-count');
        this.status = find('.status-pill');
        this.warning = find('.runner-warning');
        this.attempt = find('.attempt-select');
        this.preset = find('.preset-select');
        this.start = find('.start-button');
        this.metrics = find('.run-metrics');
        this.playControls = find('.play-controls');
        this.playback = document.createElement('div');
        this.playback.className = 'playback-panel';
        this.playback.hidden = true;
        this.playback.innerHTML = `<canvas class="simulation-canvas" aria-label="Игра команды ${team}"></canvas><span class="playback-caption"></span>`;
        find('.runner-stage').append(this.playback);
        this.canvas = this.playback.querySelector('canvas')!;
        const grid = find<HTMLElement>('.seed-grid');
        grid.innerHTML = '<span></span>' + '12345678'.split('').map(n => `<span class="axis">${n}</span>`).join('') + 'ABCDEFGH'.split('').map((letter, y) => `<span class="axis">${letter}</span>` + Array.from({ length: 8 }, (_, x) => `<button type="button" class="seed-cell" data-x="${x}" data-y="${y}" aria-label="${letter}${x + 1}" aria-pressed="false"></button>`).join('')).join('');
        grid.addEventListener('click', event => {
            const cell = (event.target as HTMLElement).closest<HTMLButtonElement>('.seed-cell');
            if (!cell)
                return;
            const key = `${cell.dataset.x},${cell.dataset.y}`;
            if (this.cells.has(key))
                this.cells.delete(key);
            else
                this.cells.add(key);
            this.edited.life = true;
            this.error = '';
            this.updateEditor();
        });
        find<HTMLButtonElement>('.clear-seed').addEventListener('click', () => { this.cells.clear(); this.edited.life = true; this.error = ''; this.updateEditor(); });
        this.attempt.addEventListener('change', () => { this.attempts[this.game] = Number(this.attempt.value); this.edited[this.game] = true; this.error = ''; this.updateEditor(); });
        find<HTMLSelectElement>('.draft-team select').addEventListener('change', async (event) => {
            const select = event.target as HTMLSelectElement;
            const team = Number(select.value);
            if (!this.draft || team === this.team)
                return;
            select.disabled = true;
            try {
                await post('/api/drafts/assign', { session: this.session(), draft_id: this.draft.id, team });
                this.draft = null;
                this.cells.clear();
                this.showingResult = !!this.run?.result;
                this.error = '';
                this.updateEditor();
                this.presentation();
                this.status.textContent = `Передан команде ${team}`;
            }
            catch (error) {
                this.error = message(error);
                this.updateEditor();
            }
            finally {
                select.disabled = false;
                select.value = String(this.team);
            }
        });
        this.preset.addEventListener('change', () => {
            const selected = this.presets.find(p => p.id === this.preset.value);
            if (selected) {
                this.cells = new Set(selected.cells.map(cell => cell.join(',')));
                this.edited.life = true;
                this.error = '';
                this.updateEditor();
            }
        });
        this.element.querySelectorAll<HTMLButtonElement>('.choice-button').forEach(button => button.addEventListener('click', () => {
            if (button.dataset.option === 'mutation')
                this.mutation = Number(button.dataset.value);
            else
                this.selection = Number(button.dataset.value);
            this.edited.bats = true;
            this.error = '';
            this.updateEditor();
        }));
        this.metrics.addEventListener('change', event => {
            const select = event.target as HTMLSelectElement;
            if (select.classList.contains('repeat-select')) {
                this.repeat = Number(select.value);
                this.cursor = 0;
                this.lastTick = 0;
                this.paused = false;
            }
            if (select.classList.contains('generation-select')) {
                this.cursor = [1, 10, 20, 40, 60].indexOf(Number(select.value)) * 7;
                this.lastTick = 0;
                this.paused = false;
            }
            this.draw();
            this.updatePause();
        });
        this.start.addEventListener('click', () => this.startRun());
        find<HTMLButtonElement>('.edit-button').addEventListener('click', () => { this.showingResult = false; this.edited[this.game] = true; this.paused = true; this.presentation(); });
        find<HTMLButtonElement>('.pause-button').addEventListener('click', () => {
            this.paused = !this.paused;
            this.lastTick = 0;
            this.updatePause();
        });
        find<HTMLButtonElement>('.replay-button').addEventListener('click', () => { this.cursor = 0; this.paused = false; this.lastTick = 0; this.updatePause(); this.draw(); });
        find<HTMLSelectElement>('.speed-select').addEventListener('change', event => { this.speed = Number((event.target as HTMLSelectElement).value); });
        this.setGame('life');
    }
    private options(field: string, label: string, choices: string[]): string {
        return `<fieldset class="choices"><legend>${label}</legend><div>${choices.map((choice, index) => `<button type="button" class="choice-button" data-option="${field}" data-value="${index + 1}" aria-pressed="${index === 1}">${choice}</button>`).join('')}</div></fieldset>`;
    }
    setPresets(presets: Preset[]) {
        this.presets = presets;
        this.preset.innerHTML = '<option value="">Образец…</option>' + presets.filter(p => Number(p.id.slice(1)) <= 6).map(p => `<option value="${escape(p.id)}">${escape(p.name)}</option>`).join('');
    }
    setGame(game: Game) {
        this.game = game;
        this.showingResult = !!this.run?.result && this.run.submission.game === game && !this.edited[game] && (!this.draft || this.draft.game !== game);
        this.element.dataset.game = game;
        this.lifeEditor.hidden = game !== 'life';
        this.batsEditor.hidden = game !== 'bats';
        this.attempt.innerHTML = '<option value="" disabled>—</option>' + Array.from({ length: game === 'life' ? 3 : 2 }, (_, index) => `<option value="${index + 1}">${index + 1}</option>`).join('');
        this.attempt.value = this.attempts[game] ? String(this.attempts[game]) : '';
        this.status.textContent = this.showingResult ? 'Готово' : game === 'life' ? 'Новый узор' : 'Выберите план';
        this.updateEditor();
        this.presentation();
    }
    applySlot(slot: Slot) {
        if (slot.draft && slot.draft.id !== this.draft?.id && !this.consumedDrafts.has(slot.draft.id)) {
            this.draft = slot.draft;
            this.error = '';
            this.edited[slot.draft.game] = true;
            this.cells = new Set(slot.draft.cells.map(cell => cell.join(',')));
            this.attempts[slot.draft.game] = slot.draft.attempt || 0;
            this.mutation = slot.draft.mutation || 0;
            this.selection = slot.draft.selection || 0;
            this.setGame(slot.draft.game);
            this.showingResult = false;
            this.presentation();
            this.status.textContent = slot.draft.source === 'scan' ? 'Бланк готов' : 'Проверьте узор';
        }
        if (slot.run && (slot.run.id !== this.run?.id || slot.run.status !== this.run?.status))
            this.fetchRun(slot.run.id);
    }
    private updateEditor() {
        this.element.querySelectorAll<HTMLButtonElement>('.seed-cell').forEach(button => {
            const selected = this.cells.has(`${button.dataset.x},${button.dataset.y}`);
            button.setAttribute('aria-pressed', String(selected));
            const field = button.getAttribute('aria-label');
            button.classList.toggle('uncertain', !!this.draft?.warnings.some(w => w.field === field));
        });
        this.element.querySelectorAll<HTMLButtonElement>('.choice-button').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.value) === (button.dataset.option === 'mutation' ? this.mutation : this.selection))));
        this.count.textContent = `${this.cells.size} из 12 клеток`;
        this.count.classList.toggle('invalid', this.cells.size > 12);
        const valid = this.attempts[this.game] > 0 && (this.game === 'life' ? this.cells.size >= 1 && this.cells.size <= 12 : this.mutation > 0 && this.selection > 0);
        this.start.disabled = !valid || this.loading || this.run?.status === 'running';
        this.warning.textContent = this.error || this.draft?.warnings.map(w => w.message).join(' ') || '';
        this.warning.hidden = !this.warning.textContent;
    }
    getCells(): Cell[] { return Array.from(this.cells, key => key.split(',').map(Number) as Cell); }
    acceptDraft(draft: Draft) { this.applySlot({ team: this.team, draft, run: null }); }
    private async startRun() {
        if (this.loading)
            return;
        this.loading = true;
        this.updateEditor();
        this.error = '';
        this.start.textContent = 'Запускаем…';
        const submission: Submission = { team: this.team, game: this.game, attempt: this.attempts[this.game], cells: this.game === 'life' ? this.getCells() : [], mutation: this.game === 'bats' ? this.mutation : null, selection: this.game === 'bats' ? this.selection : null };
        try {
            if (!this.draft || this.draft.game !== this.game || this.draft.session !== this.session()) {
                const preview = await post<{
                    draft: Draft;
                }>('/api/preview', { session: this.session(), submission });
                this.draft = preview.draft;
            }
            const started = await post<{
                run_id: string;
            }>('/api/run', { session: this.session(), draft_id: this.draft.id, submission });
            this.consumedDrafts.add(this.draft.id);
            this.draft = null;
            this.edited[submission.game] = false;
            this.status.textContent = 'Считаем…';
            this.warning.hidden = true;
            await this.fetchRun(started.run_id);
        }
        catch (error) {
            this.error = message(error);
            this.warning.textContent = this.error;
            this.warning.hidden = false;
        }
        finally {
            this.loading = false;
            this.start.innerHTML = 'Старт <span aria-hidden="true">→</span>';
            this.updateEditor();
        }
    }
    private async fetchRun(id: string) {
        if (this.fetchingRun)
            return;
        this.fetchingRun = true;
        try {
            const run = await api<Run>(`/api/runs/${encodeURIComponent(id)}`);
            const newResult = run.status === 'complete' && (this.run?.id !== run.id || this.run?.status !== 'complete');
            this.run = run;
            if (this.game === run.submission.game && !this.draft)
                this.status.textContent = run.status === 'running' ? 'Считаем…' : run.status === 'failed' ? 'Не получилось' : 'Готово';
            if (newResult) {
                this.showingResult = !this.draft && this.game === run.submission.game && !this.edited[this.game];
                this.cursor = 0;
                this.paused = false;
                this.lastTick = 0;
                this.lastDrawing = '';
                this.replayCache.clear();
                this.replayPending.clear();
                if (run.result?.kind === 'life')
                    this.bounds = lifeBounds(run.result.frames);
                if (run.result?.kind === 'bats')
                    this.repeat = run.result.median_repeat_index;
            }
            if (run.status === 'failed') {
                this.error = typeof run.error === 'string' ? run.error : run.error?.message || 'Не удалось закончить игру';
                this.warning.textContent = this.error;
                this.warning.hidden = false;
            }
            this.presentation();
            this.updateEditor();
            this.draw();
        }
        catch (error) {
            this.warning.textContent = message(error);
            this.warning.hidden = false;
        }
        finally {
            this.fetchingRun = false;
        }
    }
    private presentation() {
        const display = this.showingResult && this.run?.result && this.run.submission.game === this.game;
        this.lifeEditor.hidden = !!display || this.game !== 'life';
        this.batsEditor.hidden = !!display || this.game !== 'bats';
        this.playback.hidden = !display;
        this.playControls.hidden = !display;
        this.metrics.hidden = !display;
        this.element.querySelector<HTMLElement>('.edit-button')!.hidden = !display;
        this.element.querySelector<HTMLElement>('.draft-team')!.hidden = !!display || !this.draft;
        this.start.hidden = !!display;
        if (display && this.run?.result?.kind === 'life') {
            this.metrics.classList.remove('bats-metrics');
            const result = this.run.result;
            this.metrics.innerHTML = `<div><small>Нашествие</small><strong data-metric="peak">${result.peak_population}</strong><span>шаг ${result.first_peak_generation}</span></div><div><small>Пульс</small><strong data-metric="pulse">${result.pulse_period ?? '—'}</strong><span>шагов в круге</span></div><div><small>Беглец</small><strong data-metric="travel">${result.travel?.score ?? '—'}</strong><span>клеток</span></div>`;
        }
        if (display && this.run?.result?.kind === 'bats') {
            const result = this.run.result;
            this.metrics.classList.add('bats-metrics');
            this.metrics.innerHTML = `<div class="median-tile"><small>У выхода · итог</small><strong data-metric="median">${result.median_arrivals}</strong><span>из 80 мышей</span></div><div class="repeat-data"><span>Три старта: ${result.repeats.map(repeat => repeat.arrivals).join(' · ')}</span><div><select class="repeat-select" aria-label="Повтор команды ${this.team}">${result.repeats.map((repeat, index) => `<option value="${index}">Старт ${index + 1} — ${repeat.arrivals}</option>`).join('')}</select><select class="generation-select" aria-label="Поколение команды ${this.team}">${[1, 10, 20, 40, 60].map(generation => `<option value="${generation}">${generation} пок.</option>`).join('')}</select></div></div>`;
            this.metrics.querySelector<HTMLSelectElement>('.repeat-select')!.value = String(this.repeat);
        }
        this.updatePause();
    }
    private updatePause() {
        const button = this.element.querySelector<HTMLButtonElement>('.pause-button')!;
        button.textContent = this.paused ? '▶' : 'Ⅱ';
        button.setAttribute('aria-label', this.paused ? 'Продолжить' : 'Пауза');
    }
    tick(now: number) {
        if (!this.showingResult || !this.run?.result || this.playback.hidden || this.element.closest('[hidden]')) {
            this.lastTick = 0;
            return;
        }
        if (this.lastTick && !this.paused && this.run.result.kind === 'life') {
            this.cursor += (now - this.lastTick) * this.speed / 750;
            if (this.cursor >= 40) {
                this.cursor = 40;
                this.paused = true;
                this.updatePause();
            }
        }
        if (this.lastTick && !this.paused && this.run.result.kind === 'bats') {
            this.cursor += (now - this.lastTick) * this.speed / 1000;
            if (this.cursor >= 35) {
                this.cursor = 35;
                this.paused = true;
                this.updatePause();
            }
        }
        this.lastTick = now;
        this.draw();
    }
    private draw() {
        if (this.run?.result?.kind === 'life' && this.showingResult) {
            const frames = this.run.result.frames;
            const frame = frames[Math.min(Math.floor(this.cursor), frames.length - 1)];
            if (!frame)
                return;
            const drawing = `${this.run.id}:${frame.generation}:${this.canvas.clientWidth}:${this.canvas.clientHeight}`;
            if (drawing === this.lastDrawing)
                return;
            this.lastDrawing = drawing;
            drawLife(this.canvas, frame.cells, this.bounds);
            this.playback.querySelector('.playback-caption')!.textContent = `Шаг ${frame.generation} из 40 · клеток ${frame.cells.length}`;
        }
        if (this.run?.result?.kind === 'bats' && this.showingResult) {
            const index = Math.min(4, Math.floor(this.cursor / 7));
            const generation = [1, 10, 20, 40, 60][index];
            const key = `${this.run.id}:${this.repeat}:${generation}`;
            const replay = this.replayCache.get(key);
            if (!replay) {
                this.loadReplay(key, generation);
                this.playback.querySelector('.playback-caption')!.textContent = 'Открываем полёт…';
                return;
            }
            const tick = this.cursor >= 35 ? 120 : (this.cursor % 7) / 7 * 120;
            drawBats(this.canvas, replay, tick, performance.now());
            this.playback.querySelector('.playback-caption')!.textContent = `Поколение ${generation} · старт ${this.repeat + 1}`;
            const selector = this.metrics.querySelector<HTMLSelectElement>('.generation-select');
            if (selector && document.activeElement !== selector)
                selector.value = String(generation);
        }
    }
    private async loadReplay(key: string, generation: number) {
        if (!this.run || this.replayPending.has(key) || (this.replayFailures.get(key) || 0) > performance.now())
            return;
        this.replayPending.add(key);
        const id = this.run.id, repeat = this.repeat;
        try {
            const replay = await api<Replay>(`/api/runs/${encodeURIComponent(id)}/replay?repeat=${repeat}&generation=${generation}`);
            if (this.run?.id !== id)
                return;
            this.replayCache.set(key, replay);
            if (this.replayCache.size > 6)
                this.replayCache.delete(this.replayCache.keys().next().value!);
            this.draw();
        }
        catch (error) {
            this.error = message(error);
            this.warning.textContent = this.error;
            this.warning.hidden = false;
            this.replayFailures.set(key, performance.now() + 3000);
        }
        finally {
            this.replayPending.delete(key);
        }
    }
}

import { api, escape, message, post } from './api';
import { drawBats, lifeBounds } from './drawing';
import { LifeCamera } from './life-camera';
import { batsNumber, familyName, flightHorizon, teamGenerations, calculationCaption } from './bats-metadata';
import type { Cell, Draft, Game, LifeMode, Playback, Preset, Replay, Run, Settings, Slot, Submission, Course, BatsChoice, BatsBenchmarks, TeamBenchmarks } from './types';
export class Runner {
    readonly element = document.createElement('article');
    game: Game = 'life';
    private lifeMode: LifeMode = 'finite';
    private cells = new Set<string>();
    private mutation: number | null = null;
    private selection: number | null = null;
    private echo: number | null = null;
    private pace: number | null = null;
    private draft: Draft | null = null;
    private reviewed = new Set<string>();
    private presets: Preset[] = [];
    private run: Run | null = null;
    private runTarget: string | null = null;
    private fetching = false;
    private busy = false;
    private moving = false;
    private editing: boolean;
    private dirty = false;
    private batsTouched = false;
    private defaultContext = '';
    private benchmarks: BatsBenchmarks | null = null;
    private canvas: HTMLCanvasElement;
    private camera: LifeCamera;
    private error = '';
    private nowOffset = 0;
    private repeat = -1;
    private replays = new Map<string, Replay>();
    private pending = new Set<string>();
    private prefetchAttempted = new Set<string>();
    private failedReplay = new Map<string, number>();
    private settings: Settings | null = null;
    private lastFrame = '';
    private lastMetrics = '';
    private consumed = new Set<string>();
    private mapBusy = false;
    private mapWriteBusy = false;
    constructor(readonly team: number, private readonly readOnly = false, onFocus?: () => void, onNewMap?: () => void,
        private readonly onStartBusy?: (busy: boolean) => void) {
        this.editing = !readOnly;
        this.element.className = readOnly ? 'wall-pane' : 'runner';
        this.element.dataset.testid = readOnly ? 'wall-pane' : 'runner';
        this.element.setAttribute('aria-label', `Команда ${team}`);
        this.element.innerHTML = `<div class="scene"><canvas aria-label="Игра команды ${team}"></canvas><div class="team-tag">${team}</div><button class="expand-button" aria-label="Развернуть команду ${team}" title="Развернуть">⛶</button><div class="run-metrics" hidden></div><div class="scene-status" role="status"></div><progress class="calculation-progress" aria-label="Расчёт команды ${team}" hidden></progress><div class="hunger-meter" role="meter" aria-label="Голод ведущей мыши" aria-valuemin="0" aria-valuenow="0" hidden><span>Голод</span><output></output><div class="hunger-track"><i></i></div></div><div class="camera-tools" hidden><button class="fit-button">Вместить</button></div></div>${readOnly ? '' : `<div class="editor"><div class="editor-heading"><h2>Команда ${team}</h2><span class="run-status"></span><label class="draft-team" hidden>Команда <select aria-label="Команда бланка команды ${team}">${[1, 2, 3, 4, 5, 6].map(n => `<option value="${n}" ${n === team ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div><div class="seed-options"><select class="life-mode" aria-label="Режим Жизни команды ${team}"><option value="finite">40 шагов</option><option value="endless">Без конца</option></select><select class="preset-select" aria-label="Паттерн команды ${team}"><option value="">Паттерны…</option></select><button class="clear-seed">Очистить</button><span class="cell-count"></span></div><div class="life-editor"><div class="seed-grid" role="grid" aria-label="Поле команды ${team}"></div><p class="free-hint" hidden>Нажмите — клетка. Потяните с Shift — двигать. Колесо — масштаб.</p></div><div class="bats-editor" hidden>${this.choices('mutation', 'Изменения', ['Мягкие', 'Средние', 'Смелые'])}${this.choices('selection', 'Родители', ['Много', 'Средне', 'Мало'])}${this.choices('echo', 'Эхо', ['Близко', 'Средне', 'Далеко'])}${this.choices('pace', 'Темп', ['Медленно', 'Обычно', 'Быстро'])}</div><details class="course-details" hidden><summary>Карта</summary><div class="course-description"></div><button type="button" class="new-team-map" aria-label="Новая карта для команды ${team}">Новая карта</button></details><div class="scan-review" hidden><span></span><button type="button">Оставить пустыми</button></div><div class="runner-warning" role="alert" hidden></div><div class="runner-actions"><button class="start-button primary">Старт</button><button class="edit-button" hidden>Изменить</button><div class="play-controls" hidden><button class="pause-button">Пауза</button><button class="reset-button">Сначала</button><button class="stop-button">Стоп</button><button class="finish-button">Результат</button><select class="speed-select" aria-label="Скорость команды ${team}"><option value=".5">½×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option><option value="8">8×</option></select></div></div></div>`}`;
        this.canvas = this.find('canvas');
        this.camera = new LifeCamera(this.canvas);
        this.find<HTMLButtonElement>('.expand-button').addEventListener('click', () => onFocus?.());
        this.find<HTMLButtonElement>('.fit-button').addEventListener('click', () => { this.camera.fit(this.currentCells()); this.lastFrame = ''; this.draw(); });
        this.installCamera();
        if (!readOnly)
            this.installEditor();
        this.element.querySelector('.new-team-map')?.addEventListener('click', () => onNewMap?.());
        new ResizeObserver(() => { this.lastFrame = ''; this.draw(); }).observe(this.canvas);
        this.updateEditor();
    }
    private find<T extends Element>(selector: string): T { return this.element.querySelector<T>(selector)!; }
    private choices(key: string, label: string, options: string[]) {
        return `<fieldset><legend>${label}</legend>${options.map((text, i) => `<button type="button" class="choice-button" data-option="${key}" data-value="${i + 1}" aria-pressed="${i === 1}">${text}</button>`).join('')}</fieldset>`;
    }
    private installEditor() {
        this.find('.seed-grid').innerHTML = '<span></span>' + '12345678'.split('').map(n => `<span class="axis">${n}</span>`).join('') + 'ABCDEFGH'.split('').map((letter, y) => `<span class="axis">${letter}</span>` + Array.from({ length: 8 }, (_, x) => `<button class="seed-cell" data-x="${x}" data-y="${y}" aria-label="${letter}${x + 1}" aria-pressed="false"></button>`).join('')).join('');
        this.find('.seed-grid').addEventListener('click', event => { const cell = (event.target as HTMLElement).closest<HTMLButtonElement>('.seed-cell'); if (cell)
            this.toggle([Number(cell.dataset.x), Number(cell.dataset.y)]); });
        this.find('.clear-seed').addEventListener('click', () => { this.cells.clear(); this.reviewCells(); this.dirty = true; this.updateEditor(); });
        this.find<HTMLSelectElement>('.life-mode').addEventListener('change', event => { this.lifeMode = (event.target as HTMLSelectElement).value as LifeMode; this.dirty = true; this.updatePresets(); this.camera.fit(this.seedCells()); this.updateEditor(); });
        this.find<HTMLSelectElement>('.preset-select').addEventListener('change', event => { const selected = this.presets.find(p => p.id === (event.target as HTMLSelectElement).value); if (selected) {
            this.cells = new Set(selected.cells.map(c => c.join(',')));
            this.reviewCells();
            this.dirty = true;
            this.camera.fit(this.seedCells());
            this.updateEditor();
        } });
        this.element.querySelectorAll<HTMLButtonElement>('.choice-button').forEach(button => button.addEventListener('click', () => {
            const key = button.dataset.option;
            if (key !== 'mutation' && key !== 'selection' && key !== 'echo' && key !== 'pace') return;
            this[key] = Number(button.dataset.value);
            this.batsTouched = true;
            this.review(key);
            this.dirty = true;
            this.updateEditor();
        }));
        this.find('.scan-review button').addEventListener('click', () => {
            for (const field of this.unreviewed().filter(field => /^[A-H][1-8]$/.test(field))) this.review(field);
            this.updateEditor();
        });
        this.find('.start-button').addEventListener('click', () => this.start());
        this.find('.edit-button').addEventListener('click', () => {
            this.editing = true;
            this.dirty = true;
            if (this.game === 'bats') this.batsTouched = true;
            if (!this.draft && this.game === 'bats' && this.run?.submission.game === 'bats') {
                this.mutation = this.run.submission.mutation;
                this.selection = this.run.submission.selection;
                this.echo = this.run.submission.echo;
                this.pace = this.run.submission.pace;
            }
            this.cells = new Set((this.run?.submission.game === 'life' ? this.run.submission.cells : this.seedCells()).map(c => c.join(',')));
            this.camera.fit(this.seedCells());
            this.updateEditor();
        });
        this.find('.pause-button').addEventListener('click', () => this.control(this.run?.playback.paused ? 'resume' : 'pause'));
        this.find('.reset-button').addEventListener('click', () => this.control('reset'));
        this.find('.stop-button').addEventListener('click', () => this.control('stop'));
        this.find('.finish-button').addEventListener('click', () => this.control('finish'));
        this.find<HTMLSelectElement>('.speed-select').addEventListener('change', event => this.control('speed', Number((event.target as HTMLSelectElement).value)));
        this.find<HTMLSelectElement>('.draft-team select').addEventListener('change', async (event) => {
            const select = event.target as HTMLSelectElement;
            if (!this.draft || this.busy || Number(select.value) === this.team)
                return;
            const draftId = this.draft.id;
            const submission = { ...this.submission(), team: Number(select.value) };
            this.busy = this.moving = true;
            this.updateEditor();
            try {
                await post('/api/drafts/assign', { draft_id: draftId, team: submission.team, submission, reviewed_fields: [...this.reviewed] });
                if (this.draft?.id === draftId) {
                    this.draft = null;
                    this.cells.clear();
                    this.reviewed.clear();
                    this.dirty = false;
                }
            }
            catch (error) {
                this.showError(error);
            }
            finally {
                this.busy = this.moving = false;
                select.value = String(this.team);
                this.updateEditor();
            }
        });
    }
    private installCamera() {
        let pointer: {
            x: number;
            y: number;
            startX: number;
            startY: number;
            drag: boolean;
        } | null = null;
        this.canvas.addEventListener('contextmenu', event => event.preventDefault());
        this.canvas.addEventListener('pointerdown', event => { if (!this.isFreeView())
            return; this.canvas.setPointerCapture(event.pointerId); pointer = { x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY, drag: event.shiftKey || event.button !== 0 || !this.editing || this.readOnly }; });
        this.canvas.addEventListener('pointermove', event => { if (!pointer)
            return; if (Math.hypot(event.clientX - pointer.startX, event.clientY - pointer.startY) > 4)
            pointer.drag = true; if (pointer.drag) {
            this.camera.pan(event.clientX - pointer.x, event.clientY - pointer.y);
            this.lastFrame = '';
            this.draw();
        } pointer.x = event.clientX; pointer.y = event.clientY; });
        this.canvas.addEventListener('pointerup', event => { if (pointer && !pointer.drag && this.editing && !this.readOnly && this.lifeMode === 'endless') {
            const box = this.canvas.getBoundingClientRect();
            this.toggle(this.camera.cellAt(event.clientX - box.left, event.clientY - box.top));
        } pointer = null; });
        this.canvas.addEventListener('pointercancel', () => { pointer = null; });
        this.canvas.addEventListener('wheel', event => { if (!this.isFreeView())
            return; event.preventDefault(); const box = this.canvas.getBoundingClientRect(); this.camera.zoom(Math.exp(Math.max(-1, Math.min(1, event.deltaY / 500))), event.clientX - box.left, event.clientY - box.top); this.lastFrame = ''; this.draw(); }, { passive: false });
    }
    private unreviewed() { return (this.draft?.unresolved_fields || []).filter(field => !this.reviewed.has(field)); }
    private review(field: string) {
        this.reviewed.add(field);
        if (this.draft) this.draft.warnings = this.draft.warnings.filter(w => w.field !== field);
    }
    private reviewCells() { for (const field of this.unreviewed().filter(field => /^[A-H][1-8]$/.test(field))) this.review(field); this.review('cells'); }
    private toggle(cell: Cell) {
    if (this.moving) return;
    if (cell[0] >= 0 && cell[0] < 8 && cell[1] >= 0 && cell[1] < 8) this.review(`${String.fromCharCode(65+cell[1])}${cell[0]+1}`);
    this.review('cells'); const key = cell.join(','); if (this.cells.has(key))
        this.cells.delete(key);
    else
        this.cells.add(key); this.dirty = true; this.error = ''; this.updateEditor(); }
    private seedCells(): Cell[] { return [...this.cells].map(key => key.split(',').map(Number) as Cell); }
    private currentCells(): Cell[] { return !this.editing && this.run?.result?.kind === 'life' ? (this.run.result.frames.at(-1)?.cells || []) : this.seedCells(); }
    private isFreeView() { return this.game === 'life' && (this.editing ? this.lifeMode === 'endless' : this.run?.submission.life_mode === 'endless'); }
    setPresets(presets: Preset[]) { this.presets = presets; if (!this.readOnly)
        this.updatePresets(); }
    private updatePresets() { const select = this.find<HTMLSelectElement>('.preset-select'); const value = select.value; const group = (advanced: boolean) => this.presets.filter(p => (p.advanced ?? Number(p.id.slice(1)) > 6) === advanced).map(p => { const allowed = this.lifeMode === 'endless' || p.cells.every(([x, y]) => x >= 0 && x < 8 && y >= 0 && y < 8); return `<option value="${escape(p.id)}" ${allowed ? '' : 'disabled'}>${escape(p.name)}${allowed ? '' : ' · Без конца'}</option>`; }).join(''); select.innerHTML = `<option value="">Паттерны…</option><optgroup label="Простые">${group(false)}</optgroup><optgroup label="Сложнее">${group(true)}</optgroup>`; select.value = value; }
    setGame(game: Game) { if (this.game === game || this.readOnly && !!this.run?.result)
        return; this.game = game; this.editing = !this.readOnly; this.lastFrame = ''; this.updateEditor(); }
    private settingsContext() {
        const course = this.assignedCourse();
        return JSON.stringify([course?.id, course?.qualification?.fingerprint, this.settings?.seeds, this.settings?.hunger, this.settings?.target]);
    }
    setSettings(settings: Settings) {
        this.settings = settings;
        if (!this.readOnly && !this.batsTouched && this.defaultContext !== this.settingsContext()) {
            this.mutation = this.selection = this.echo = this.pace = null;
            this.defaultContext = '';
        }
        this.applyDefault();
        this.updateEditor();
    }
    setBenchmarks(benchmarks: BatsBenchmarks | null) {
        this.benchmarks = benchmarks;
        this.applyDefault();
        this.updateEditor();
    }
    private currentBenchmarks(): TeamBenchmarks | null {
        const evidence = this.benchmarks, course = this.assignedCourse();
        if (this.readOnly || !evidence || !course || !this.settings || evidence.engine_fingerprint !== course.qualification?.fingerprint ||
            JSON.stringify(evidence.starts) !== JSON.stringify(this.settings.seeds) || this.settings.hunger !== 'normal' ||
            this.settings.target !== evidence.checked_target || !course.hunger ||
            Object.entries(evidence.checked_hunger).some(([key, value]) => course.hunger![key as keyof typeof course.hunger] !== value)) return null;
        return evidence.teams.find(team => team.team === this.team && team.course_id === course.id && team.certified && team.profile_matches_current) || null;
    }
    private applyDefault() {
        if (this.readOnly || this.batsTouched || this.busy || this.draft?.game === 'bats' || this.run?.submission.game === 'bats') return;
        const recipe = this.currentBenchmarks()?.default_recipe;
        if (!recipe || !['mutation', 'selection', 'echo', 'pace'].every(key => [1, 2, 3].includes(recipe[key as BatsChoice]))) return;
        this.mutation = recipe.mutation; this.selection = recipe.selection; this.echo = recipe.echo; this.pace = recipe.pace;
        this.defaultContext = this.settingsContext();
    }
    setMapBusy(busy: boolean, writeBusy = busy) { if (this.mapBusy === busy && this.mapWriteBusy === writeBusy) return; this.mapBusy = busy; this.mapWriteBusy = writeBusy; this.updateEditor(); }
    setClock(offset: number) { this.nowOffset = offset; }
    reset() { this.runTarget = null; this.run = null; this.draft = null; this.reviewed.clear(); this.cells.clear(); this.replays.clear(); this.pending.clear(); this.prefetchAttempted.clear(); this.consumed.clear(); this.dirty = false; this.batsTouched = false; this.defaultContext = ''; this.benchmarks = null; this.mutation = this.selection = this.echo = this.pace = null; this.editing = !this.readOnly; this.lastFrame = ''; this.updateEditor(); }
    acceptDraft(draft: Draft) { if (this.readOnly || this.consumed.has(draft.id) || this.draft?.id === draft.id)
        return; this.draft = draft; this.reviewed.clear(); this.game = draft.game; this.lifeMode = draft.life_mode || 'finite'; this.cells = new Set(draft.cells.map(c => c.join(','))); if (draft.game === 'bats') { this.batsTouched = true; this.mutation = draft.mutation; this.selection = draft.selection; this.echo = draft.echo ?? null; this.pace = draft.pace ?? null; } this.editing = true; this.dirty = false; this.error = ''; this.camera.fit(this.seedCells()); this.updatePresets(); this.updateEditor(); }
    applySlot(slot: Slot) {
        if (slot.draft)
            this.acceptDraft(slot.draft);
        else if (this.draft && !this.busy) {
            this.draft = null;
            if (!this.dirty) {
                this.cells.clear();
                this.updateEditor();
            }
        }
        if (slot.run) {
            const changed = this.runTarget !== slot.run.id;
            this.runTarget = slot.run.id;
            if (this.run?.id === slot.run.id) {
                this.run.playback = slot.run.playback;
                this.run.calculation_progress = slot.run.calculation_progress;
            }
            if (changed || !this.run || this.run.status === 'running' || this.run?.submission.life_mode === 'endless')
                this.fetchRun(slot.run.id);
        }
    }
    private updateEditor() {
        this.element.classList.toggle('editing', this.editing && !this.readOnly);
        this.element.dataset.game = this.game;
        this.find<HTMLElement>('.camera-tools').hidden = !this.isFreeView();
        if (this.readOnly) {
            this.draw();
            return;
        }
        this.element.querySelectorAll<HTMLButtonElement | HTMLSelectElement>('.editor button, .editor select').forEach(control => { control.disabled = this.moving; });
        this.find<HTMLSelectElement>('.draft-team select').disabled = this.busy;
        this.find<HTMLElement>('.editor').hidden = false;
        this.find<HTMLElement>('.seed-options').hidden = this.game !== 'life' || !this.editing;
        this.find<HTMLElement>('.life-editor').hidden = this.game !== 'life' || !this.editing;
        this.find<HTMLElement>('.bats-editor').hidden = this.game !== 'bats' || !this.editing;
        this.updateMapDetails();
        this.find<HTMLElement>('.seed-grid').hidden = this.lifeMode === 'endless';
        this.find<HTMLElement>('.free-hint').hidden = this.lifeMode !== 'endless';
        this.find<HTMLSelectElement>('.life-mode').value = this.lifeMode;
        this.find<HTMLElement>('.cell-count').textContent = String(this.cells.size);
        const unresolved = this.unreviewed();
        this.element.querySelectorAll<HTMLButtonElement>('.seed-cell').forEach(button => {
            button.setAttribute('aria-pressed', String(this.cells.has(`${button.dataset.x},${button.dataset.y}`)));
            button.dataset.unresolved = String(unresolved.includes(button.getAttribute('aria-label')!));
        });
        for (const key of ['mutation', 'selection', 'echo', 'pace']) {
            const group = this.element.querySelector(`[data-option="${key}"]`)?.closest('fieldset');
            if (group) group.dataset.unresolved = String(unresolved.includes(key));
        }
        const review = this.find<HTMLElement>('.scan-review');
        const uncertainCells = unresolved.filter(field => /^[A-H][1-8]$/.test(field));
        review.hidden = !this.editing || !uncertainCells.length;
        review.querySelector('span')!.textContent = `Проверьте: ${uncertainCells.join(', ')}`;
        this.element.querySelectorAll<HTMLButtonElement>('.choice-button').forEach(button => {
            const key = button.dataset.option;
            const value = key === 'mutation' || key === 'selection' || key === 'echo' || key === 'pace' ? this[key] : null;
            button.setAttribute('aria-pressed', String(Number(button.dataset.value) === value));
        });
        const valid = this.game === 'bats' ? [this.mutation, this.selection, this.echo, this.pace].every(value => [1, 2, 3].includes(value ?? 0)) : this.cells.size > 0 && (this.lifeMode === 'endless' || this.seedCells().every(([x, y]) => x >= 0 && x < 8 && y >= 0 && y < 8));
        this.find<HTMLButtonElement>('.start-button').disabled = this.busy || !valid || unresolved.length > 0 || this.game === 'bats' && this.mapBusy;
        this.find<HTMLElement>('.start-button').hidden = !this.editing;
        this.find<HTMLElement>('.edit-button').hidden = this.editing || !this.run;
        this.find<HTMLElement>('.play-controls').hidden = this.editing || !this.run?.result;
        this.find<HTMLElement>('.draft-team').hidden = !this.draft || !this.editing;
        this.find<HTMLElement>('.run-status').textContent = this.busy || !this.editing && this.run?.status === 'running' && !this.run.result ? 'Считаем…' : this.draft ? 'Бланк готов' : '';
        const endlessRun = this.run?.submission.game === 'life' && this.run.submission.life_mode === 'endless';
        this.find<HTMLElement>('.finish-button').hidden = endlessRun;
        this.find<HTMLElement>('.stop-button').hidden = !endlessRun;
        const warning = this.find<HTMLElement>('.runner-warning');
        warning.textContent = this.error || (!this.editing ? this.runError() : '') || this.draft?.warnings.filter(w => !(w.code === 'uncertain_mark' && /^[A-H][1-8]$/.test(w.field || ''))).map(w => w.message).join(' ') || '';
        warning.hidden = !warning.textContent;
        this.lastFrame = '';
        this.draw();
    }
    private showError(error: unknown) { this.error = message(error); if (!this.readOnly) {
        const warning = this.find<HTMLElement>('.runner-warning');
        warning.textContent = this.error;
        warning.hidden = false;
    }
    else
        this.find<HTMLElement>('.scene-status').textContent = this.error; }
    private runError() { const error = this.run?.error; return typeof error === 'string' ? error : error?.message || ''; }
    private submission(): Submission { return { team: this.team, game: this.game, life_mode: this.game === 'life' ? this.lifeMode : 'finite', cells: this.game === 'life' ? this.seedCells() : [], mutation: this.game === 'bats' ? this.mutation : null, selection: this.game === 'bats' ? this.selection : null, echo: this.game === 'bats' ? this.echo : null, pace: this.game === 'bats' ? this.pace : null }; }
    private assignedCourse(): Course | null {
        return this.settings?.courses?.[this.team - 1] || (this.team === 1 ? this.settings?.course : null) || null;
    }
    private updateMapDetails() {
        if (this.readOnly) return;
        const details = this.find<HTMLDetailsElement>('.course-details');
        details.hidden = this.game !== 'bats';
        const current = !this.editing && this.run?.result?.kind === 'bats' ? this.run.result.course : null;
        const assigned = this.assignedCourse();
        const course = current || assigned;
        const values: Record<BatsChoice, number | null> = current ? this.run!.submission : {
            mutation: this.mutation, selection: this.selection, echo: this.echo, pace: this.pace,
        };
        const descriptions = (['mutation', 'selection', 'echo', 'pace'] as BatsChoice[]).map(key => {
            const level = this.settings?.levels?.[key]?.find(level => level.level === values[key]);
            if (!level) return '';
            const name = { mutation: 'Изменения', selection: 'Родители', echo: 'Эхо', pace: 'Темп' }[key];
            return `<div><dt>${name}</dt><dd>${escape(level.description)}</dd></div>`;
        }).join('');
        let html = course ? `<p>${current ? 'Карта этого запуска' : 'Карта для старта'}: <strong>${escape(familyName(course))}</strong>${course.seed === undefined ? '' : ` · № ${escape(course.seed)}`}</p>` : '<p>Ждём карту…</p>';
        if (course?.qualification) {
            const q = course.qualification;
            html += `<p>${q.status === 'qualified' ? 'Проверена' : q.status === 'teaching' ? 'Учебная карта' : 'Пробная карта'}${q.hunger === 'normal' ? ' с голодом' : q.hunger === 'off' ? ' без голода' : ''}: цель ${escape(q.target)} · удачных настроек ${escape(q.passing_recipes)}.</p>`;
            if ((this.settings?.target || 0) > q.target && !current) html += `<p>Для цели ${escape(this.settings!.target!)} карта ещё не проверена.</p>`;
        }
        if (course?.hunger && !course.hunger.enabled) html += '<p>Голод выключен: расход не учитываем.</p>';
        if (current && assigned && assigned.id !== current.id) html += `<p>Для следующего запуска: ${escape(familyName(assigned))} · № ${escape(assigned.seed ?? '—')}.</p>`;
        const evidence = this.currentBenchmarks();
        if (evidence) {
            const labels: Record<BatsChoice, string> = { mutation: 'Изменения', selection: 'Родители', echo: 'Эхо', pace: 'Темп' };
            const bands = { passing: 'Прошли', middle: 'Хорошо', strong: 'Очень хорошо' };
            const examples = [...evidence.benchmarks];
            for (const passing of evidence.passing_recipes) {
                if (examples.length >= 3) break;
                if (!examples.some(example => (['mutation', 'selection', 'echo', 'pace'] as BatsChoice[]).every(key => example.recipe[key] === passing.recipe[key]))) examples.push(passing);
            }
            html += `<section class="teacher-benchmarks"><h3>Только учителю · карта для старта</h3><p>Проверенные настройки. Результат — середина трёх полётов.</p><table><thead><tr><th>У выхода</th><th>Настройки</th></tr></thead><tbody>${examples.map(benchmark => `<tr data-benchmark-band="${escape(benchmark.band || '')}"><td>${escape(bands[benchmark.band!] || 'Прошли')}<br><strong>${benchmark.median_arrivals} / ${this.benchmarks!.budgets.population}</strong><br><small>${benchmark.repeats.map(repeat => repeat.arrivals).join(' · ')}</small></td><td>${(['mutation', 'selection', 'echo', 'pace'] as BatsChoice[]).map(key => `${labels[key]}: ${escape(this.settings?.levels?.[key]?.find(level => level.level === benchmark.recipe[key])?.label || benchmark.recipe[key])}`).join('<br>')}</td></tr>`).join('')}</tbody></table><p>Старты: ${this.benchmarks!.starts.join(' · ')}.</p></section>`;
        }
        if (current && this.run?.result?.kind === 'bats') {
            const result = this.run.result;
            html += `<p>Этот запуск: ${result.budgets.generations} поколений · до ${result.budgets.horizon} шагов · ${result.controller.full_labels.length} связей.</p>`;
        }
        if (descriptions) html += `<dl class="parameter-details">${descriptions}</dl>`;
        const body = this.find<HTMLElement>('.course-description');
        if (body.innerHTML !== html) body.innerHTML = html;
        this.find<HTMLButtonElement>('.new-team-map').disabled = this.busy || this.mapWriteBusy || !assigned;
        for (const key of ['mutation', 'selection', 'echo', 'pace'] as BatsChoice[]) {
            for (const level of this.settings?.levels?.[key] || []) {
                const button = this.element.querySelector<HTMLButtonElement>(`[data-option="${key}"][data-value="${level.level}"]`);
                if (button && button.textContent !== level.label) button.textContent = level.label;
            }
        }
    }
    private async start() {
        if (this.busy || this.unreviewed().length > 0 || this.game === 'bats' && this.mapBusy)
            return;
        this.busy = true;
        if (this.game === 'bats') this.batsTouched = true;
        const reservesSettings = this.game === 'bats';
        if (reservesSettings) this.onStartBusy?.(true);
        this.error = '';
        this.updateEditor();
        const submission = this.submission();
        try {
            if (!this.draft || this.draft.game !== submission.game) {
                const preview = await post<{
                    draft: Draft;
                }>('/api/preview', { submission });
                this.draft = preview.draft;
            }
            const started = await post<{
                run_id: string;
            }>('/api/run', { draft_id: this.draft.id, submission, reviewed_fields: [...this.reviewed] });
            this.consumed.add(this.draft.id);
            if (this.consumed.size > 8)
                this.consumed.delete(this.consumed.values().next().value!);
            this.draft = null;
            this.dirty = false;
            this.editing = false;
            this.runTarget = started.run_id;
            await this.fetchRun(started.run_id);
        }
        catch (error) {
            this.showError(error);
        }
        finally {
            this.busy = false;
            if (reservesSettings) this.onStartBusy?.(false);
            this.updateEditor();
        }
    }
    private async fetchRun(id: string) {
        if (this.fetching)
            return;
        this.fetching = true;
        try {
            const run = await api<Run>(`/api/runs/${encodeURIComponent(id)}`);
            if (this.runTarget !== id)
                return;
            const fresh = this.run?.id !== id;
            this.run = run;
            if (this.readOnly) {
                this.game = run.submission.game;
                this.editing = false;
            }
            else if (fresh && !this.draft && !this.dirty && this.game === run.submission.game) {
                this.lifeMode = run.submission.life_mode;
                this.editing = false;
            }
            if (fresh) {
                this.replays.clear();
                this.prefetchAttempted.clear();
                this.repeat = -1;
                this.lastMetrics = '';
                if (run.result?.kind === 'life') {
                    if (run.submission.life_mode === 'endless')
                        this.camera.fit(run.submission.cells);
                    else
                        this.camera.bounds = lifeBounds(run.result.frames);
                }
            }
            if (run.result?.kind === 'life' && run.submission.life_mode !== 'endless')
                this.camera.bounds = lifeBounds(run.result.frames);
            if (run.status === 'failed')
                this.showError(typeof run.error === 'string' ? new Error(run.error) : new Error(run.error?.message || 'Не удалось закончить игру.'));
            this.updateEditor();
        }
        catch (error) {
            this.showError(error);
        }
        finally {
            this.fetching = false;
        }
    }
    private async control(action: string, speed?: number) { if (!this.run)
        return; try {
        await post(`/api/runs/${encodeURIComponent(this.run.id)}/control`, { action, speed });
        await this.fetchRun(this.run.id);
    }
    catch (error) {
        this.showError(error);
    } }
    private position(playback: Playback) { return Math.min(playback.duration_ms, playback.position_ms + (playback.paused ? 0 : Math.max(0, Date.now() + this.nowOffset - playback.updated_at_ms) * playback.speed)); }
    tick() { this.draw(); }
    private draw() {
        if (!this.canvas.clientWidth || !this.canvas.clientHeight)
            return;
        const progress = !this.editing && this.run?.status === 'running' && !this.run.result ? this.run.calculation_progress : null;
        const bar = this.find<HTMLProgressElement>('.calculation-progress');
        bar.hidden = !progress;
        if (progress) { bar.max = progress.total; bar.value = progress.completed; }
        if (this.editing || !this.run?.result) {
            if (this.game === 'life')
                this.camera.draw(this.seedCells(), this.editing && this.lifeMode === 'finite');
            else if (this.assignedCourse())
                drawBats(this.canvas, { course: this.assignedCourse()!, individuals: [] }, 0, performance.now());
            this.find<HTMLElement>('.run-metrics').hidden = true;
            this.find<HTMLElement>('.scene-status').textContent = this.runError() || (progress ? calculationCaption(progress) : '');
            this.find<HTMLElement>('.hunger-meter').hidden = true;
            return;
        }
        const run = this.run, result = run.result!;
        const pos = this.position(run.playback);
        const endless = result.kind === 'life' && run.submission.life_mode === 'endless';
        const finished = !endless && (run.playback.finished || pos >= run.playback.duration_ms);
        if (!this.readOnly) {
            this.find<HTMLButtonElement>('.pause-button').textContent = run.playback.paused ? 'Продолжить' : 'Пауза';
            this.find<HTMLSelectElement>('.speed-select').value = String(run.playback.speed);
        }
        const metrics = this.find<HTMLElement>('.run-metrics');
        metrics.hidden = !finished;
        if (finished && this.lastMetrics !== run.id) {
            delete metrics.dataset.outcome;
            if (result.kind === 'life') {
                metrics.innerHTML = `<div><small>Нашествие</small><strong data-metric="peak">${result.peak_population}</strong><span class="metric-detail">шаг ${result.first_peak_generation}</span></div><div><small>Пульс</small><strong data-metric="pulse">${result.pulse_period ?? '—'}</strong></div><div><small>Беглец</small><strong data-metric="travel">${result.travel?.score ?? '—'}</strong></div>`;
            } else {
                const target = result.target_arrivals ?? result.course.target_arrivals;
                if (target !== undefined) metrics.dataset.outcome = result.median_arrivals >= target ? 'reached' : result.median_arrivals > 0 ? 'partial' : 'none';
                metrics.innerHTML = `<div><small>У выхода</small><strong data-metric="median">${result.median_arrivals}</strong>${target === undefined ? '' : `<span class="metric-target">Цель <b data-metric="target">${target}</b> / ${result.budgets.population}</span>`}<span class="metric-detail">${result.repeats.map(repeat => repeat.arrivals).join(' · ')}</span></div>`;
            }
            this.lastMetrics = run.id;
        }
        this.find<HTMLElement>('.hunger-meter').hidden = true;
        if (result.kind === 'life') {
            const index = endless ? result.frames.length - 1 : Math.min(result.frames.length - 1, Math.floor(pos / Math.max(1, run.playback.duration_ms) * 40));
            const frame = result.frames[index];
            if (!frame)
                return;
            const key = `${run.id}:${frame.generation}:${this.canvas.clientWidth}:${this.canvas.clientHeight}:${JSON.stringify(this.camera.bounds)}`;
            if (key !== this.lastFrame) {
                if (endless)
                    this.camera.follow(frame.cells);
                this.camera.draw(frame.cells);
                this.lastFrame = key;
            }
            this.find<HTMLElement>('.scene-status').textContent = this.runError() || (endless ? `Шаг ${frame.generation} · Клеток ${frame.cells.length} · Больше всего ${result.peak_population}` : finished ? '' : `Шаг ${frame.generation}`);
        }
        else {
            const generations = teamGenerations(result);
            const segment = Math.min(generations.length - 1, Math.floor(pos / Math.max(1, run.playback.duration_ms) * generations.length));
            const generation = generations[segment];
            const repeat = this.repeat < 0 ? result.median_repeat_index : this.repeat;
            const key = `${run.id}:${repeat}:${generation}`;
            const replay = this.replays.get(key);
            if (replay) {
                const horizon = flightHorizon(replay, result);
                const portion = finished ? horizon : (pos / (run.playback.duration_ms / generations.length) % 1) * horizon;
                drawBats(this.canvas, replay, portion, Date.now() + this.nowOffset);
                this.updateHunger(replay, portion, finished);
                this.find<HTMLElement>('.scene-status').textContent = this.runError() || (finished ? '' : `Поколение ${generation}`);
                const nextGeneration = generations[segment + 1];
                if (!finished && nextGeneration !== undefined) {
                    const nextKey = `${run.id}:${repeat}:${nextGeneration}`;
                    if (!this.replays.has(nextKey) && !this.prefetchAttempted.has(nextKey)) {
                        this.prefetchAttempted.add(nextKey);
                        void this.loadReplay(nextKey, repeat, nextGeneration, true);
                    }
                }
            }
            else
                this.loadReplay(key, repeat, generation);
        }
    }
    private updateHunger(replay: Replay, tick: number, finished: boolean) {
        const meter = this.find<HTMLElement>('.hunger-meter');
        const rules = replay.course.hunger;
        const leader = replay.individuals.find(individual => individual.rank === 0);
        const step = leader ? Math.max(0, Math.min(Math.floor(tick), leader.points.length - 1)) : 0;
        const hunger = leader?.hunger?.[step];
        meter.hidden = finished || !rules?.enabled || hunger === undefined;
        if (meter.hidden || !rules || hunger === undefined) return;
        meter.setAttribute('aria-valuemax', String(rules.limit));
        meter.setAttribute('aria-valuenow', String(hunger));
        meter.querySelector('output')!.textContent = `${batsNumber(hunger)} / ${batsNumber(rules.limit)}`;
        meter.style.setProperty('--hunger', `${Math.max(0, Math.min(100, hunger / Math.max(1, rules.limit) * 100))}%`);
        meter.classList.toggle('hungry', hunger >= rules.limit * .8);
    }
    private async loadReplay(key: string, repeat: number, generation: number, prefetch = false) { if (!this.run || this.pending.has(key) || (this.failedReplay.get(key) || 0) > performance.now())
        return; this.pending.add(key); const id = this.run.id; try {
        const replay = await api<Replay>(`/api/runs/${encodeURIComponent(id)}/replay?repeat=${repeat}&generation=${generation}`);
        if (this.run?.id !== id)
            return;
        this.replays.set(key, replay);
        if (this.replays.size > 6)
            this.replays.delete(this.replays.keys().next().value!);
    }
    catch (error) {
        // A speculative failure must not interrupt the current real flight.
        // Its ordinary request will retry when that generation becomes active.
        if (!prefetch) {
            this.failedReplay.set(key, performance.now() + 3000);
            this.showError(error);
        }
    }
    finally {
        this.pending.delete(key);
    } }
}

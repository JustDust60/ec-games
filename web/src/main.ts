import './style.css';
import { api, message, post, stateWriteEpoch } from './api';
import { Runner } from './runner';
import { Demos } from './demos';
import { renderCapture } from './capture';
import { Imports } from './imports';
import { MapControls, type AssignmentScope } from './maps';
import type { ClassroomState, DemoState, DisplayState, Draft, Game, Preset, Settings, BatsBenchmarks } from './types';
const root = document.getElementById('app')!;
const defaultDisplay: DisplayState = { view: 'teams', game: 'life', focus_team: null, demo: { kind: 'life', preset: 'P1', stage: 0, motion: false, loop: true, playing: false, updated_at_ms: 0 } };
function classroom() {
    const dedicated = Number(location.pathname.match(/^\/team\/([1-6])\/?$/)?.[1] || 0);
    const wall = location.pathname.startsWith('/wall') || !!dedicated;
    const demoOnly = location.pathname.startsWith('/demo');
    document.body.className = wall ? 'projection-page' : 'teacher-page';
    let display = { ...defaultDisplay };
    let focusTeam: number | null = dedicated || null;
    root.innerHTML = wall ? `<main class="wall-grid" aria-label="Команды"></main><div class="wall-tools"><button class="restore-all" hidden>Все 6</button>${dedicated ? '' : '<button class="equal-panes" aria-label="Сделать все окна равными">Поровну</button>'}<button class="fullscreen-button" aria-label="На весь экран" title="На весь экран">⛶</button></div><div class="connection-error" role="status" hidden></div>` : `<header class="teacher-toolbar"><nav aria-label="Режим"><button data-mode="life" aria-pressed="true">Жизнь</button><button data-mode="bats" aria-pressed="false">Летучие мыши</button><button data-mode="demo" aria-pressed="false">Показ</button></nav><div class="toolbar-links"><button class="restore-all teacher-restore" hidden>Все 6</button><a href="/wall" target="_blank" rel="noopener">Экран команд</a><a class="capture-link" href="/capture" target="_blank" rel="noopener">Снять бланк</a></div></header><main class="teacher-workspace"><div class="operator-tools"><form class="fast-input"><input id="fast-input" aria-label="Быстрый ввод" placeholder="3 L P6" autocomplete="off" spellcheck="false"><button>Показать</button></form><div class="bats-global" hidden><label class="hunger-control">Голод <select aria-label="Голод"><option value="off">Без голода</option><option value="normal">С голодом</option></select></label><details class="bats-target"><summary>Цель</summary><form class="target-form"><label>У выхода <input type="number" min="1" max="80" aria-label="Цель: мышей у выхода"></label><button type="submit">Задать</button></form></details><button class="shuffle-seeds">Новые старты</button></div></div><div class="global-notice" role="alert" hidden></div><div class="team-grid" aria-label="Команды"></div></main>`;
    const grid = root.querySelector<HTMLElement>(wall ? '.wall-grid' : '.team-grid')!;
    const runners = new Map<number, Runner>();
    // A Start reserves its team's settings until preview and launch finish.
    const startingTeams = new Set<number>();
    let maps: MapControls | null = null;
    const demos = new Demos(wall, change => changeDisplay({ demo: change }));
    root.append(demos.element);
    for (let team = 1; team <= 6; team++) {
        if (dedicated && dedicated !== team)
            continue;
        const runner = new Runner(team, wall, () => setFocus(team), () => { maps?.replace(team); }, busy => {
            if (busy) startingTeams.add(team); else startingTeams.delete(team);
            updateSettingsControls();
        });
        runners.set(team, runner);
        grid.append(runner.element);
    }
    const notice = root.querySelector<HTMLElement>('.global-notice,.connection-error')!;
    let connectionFailed = false;
    const showError = (error: unknown) => { notice.textContent = message(error); notice.hidden = false; };
    async function changeDisplay(patch: {
        view?: DisplayState['view'];
        game?: Game;
        focus_team?: number | null;
        demo?: Partial<DemoState>;
    }) { try {
        await post('/api/display', patch);
    }
    catch (error) {
        showError(error);
    } }
    function setFocus(team: number | null) { focusTeam = team; applyFocus(); if (!dedicated)
        changeDisplay({ focus_team: team }); }
    function applyFocus() { grid.classList.toggle('has-focus', !!focusTeam); for (const [team, runner] of runners) {
        runner.element.classList.toggle('focused', team === focusTeam);
        runner.element.hidden = !!focusTeam && team !== focusTeam;
    } const restore = root.querySelector<HTMLButtonElement>('.restore-all'); if (restore)
        restore.hidden = !focusTeam || demoOnly || display.view === 'demo'; }
    root.querySelector('.restore-all')?.addEventListener('click', () => { if (dedicated)
        location.href = '/wall';
    else
        setFocus(null); });
    root.querySelector('.fullscreen-button')?.addEventListener('click', async () => { try {
        if (document.fullscreenElement)
            await document.exitFullscreen();
        else
            await document.documentElement.requestFullscreen();
    }
    catch {
        notice.textContent = 'Полный экран недоступен. Разверните окно браузера.';
        notice.hidden = false;
    } });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && focusTeam && !dedicated)
        setFocus(null); });
    if (wall && !dedicated) {
        const resetDividers = installDividers(grid);
        root.querySelector('.equal-panes')!.addEventListener('click', () => {
            resetDividers();
            setFocus(null);
        });
    }
    let sharedSettings: Settings | undefined;
    let settingsBusy = false, targetDirty = false, mapsBusy = false;
    let assignmentScope: AssignmentScope = null;
    function updateSettingsControls() {
        root.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLButtonElement>('.hunger-control select, .target-form input, .target-form button').forEach(control => { control.disabled = settingsBusy || mapsBusy || startingTeams.size > 0 || !sharedSettings; });
        maps?.setBlocked(settingsBusy || !sharedSettings, startingTeams);
        for (const [team, runner] of runners) runner.setMapBusy(
            settingsBusy || !sharedSettings || mapsBusy && (assignmentScope === 'all' || assignmentScope === team),
            settingsBusy || mapsBusy || !sharedSettings,
        );
    }
    let benchmarkContext = '', benchmarkRequest = 0, benchmarkRetryAt = 0;
    function refreshBenchmarks(settings: Settings) {
        if (wall || demoOnly || display.view === 'demo') return;
        const context = JSON.stringify([settings.courses?.map(course => [course.id, course.qualification?.fingerprint]), settings.seeds, settings.hunger, settings.target]);
        if (context === benchmarkContext || Date.now() < benchmarkRetryAt) return;
        benchmarkContext = context;
        const request = ++benchmarkRequest;
        for (const runner of runners.values()) runner.setBenchmarks(null);
        api<BatsBenchmarks>('/api/bats/benchmarks').then(benchmarks => {
            if (request !== benchmarkRequest || context !== benchmarkContext) return;
            for (const runner of runners.values()) runner.setBenchmarks(benchmarks);
        }).catch(() => {
            if (request !== benchmarkRequest) return;
            benchmarkContext = '';
            benchmarkRetryAt = Date.now() + 3000;
        });
    }
    function applySettings(settings: Settings, acceptedMapAction = false) {
        if (mapsBusy && !acceptedMapAction) {
            if (assignmentScope === 'all') return;
            if (typeof assignmentScope === 'number' && sharedSettings) {
                // Polling may update other slots, but must not reveal this pending assignment early.
                const pendingTeam = assignmentScope;
                settings = { ...settings, courses: settings.courses?.map((course, index) => index === pendingTeam - 1 ? sharedSettings!.courses![index] : course),
                    course: pendingTeam === 1 ? sharedSettings.course : settings.course };
            }
        }
        sharedSettings = settings;
        const hunger = root.querySelector<HTMLSelectElement>('.hunger-control select');
        const target = root.querySelector<HTMLInputElement>('.target-form input');
        if (hunger && !settingsBusy) hunger.value = settings.hunger || 'off';
        if (target && !settingsBusy && !targetDirty) target.value = String(settings.target ?? settings.courses?.[0]?.target_arrivals ?? settings.course?.target_arrivals ?? 1);
        updateSettingsControls();
        for (const runner of runners.values()) runner.setSettings(settings);
        refreshBenchmarks(settings);
    }
    async function saveBatsSettings(update: Partial<Pick<Settings, 'hunger' | 'target'>>) {
        if (settingsBusy || mapsBusy || startingTeams.size > 0) return;
        settingsBusy = true;
        updateSettingsControls();
        try {
            const response = await post<{ settings: Settings }>('/api/settings/bats', update);
            sharedSettings = response.settings;
            if (update.target !== undefined) targetDirty = false;
            notice.hidden = true;
        } catch (error) { showError(error); }
        finally {
            settingsBusy = false;
            if (sharedSettings) applySettings(sharedSettings);
            updateSettingsControls();
        }
    }
    updateSettingsControls();
    let imports: Imports | null = null;
    if (!wall) {
        imports = new Imports(root.querySelector('.toolbar-links')!, draft => { if (draft.team)
            runners.get(draft.team)?.acceptDraft(draft); });
        root.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(button => button.addEventListener('click', () => { const mode = button.dataset.mode!; display = { ...display, view: mode === 'demo' ? 'demo' : 'teams', game: mode === 'demo' ? display.game : mode as Game }; applyDisplay(); changeDisplay({ view: display.view, game: display.game }); }));
        root.querySelector<HTMLSelectElement>('.hunger-control select')?.addEventListener('change', async event => {
            const select = event.target as HTMLSelectElement;
            await saveBatsSettings({ hunger: select.value as Settings['hunger'] });
        });
        root.querySelector<HTMLInputElement>('.target-form input')?.addEventListener('input', () => { targetDirty = true; });
        root.querySelector<HTMLFormElement>('.target-form')?.addEventListener('submit', async event => {
            event.preventDefault();
            if (settingsBusy || mapsBusy || startingTeams.size > 0) return;
            const input = root.querySelector<HTMLInputElement>('.target-form input')!;
            const target = Number(input.value);
            if (!Number.isInteger(target) || target < 1 || target > 80) { showError(new Error('Выберите цель от 1 до 80.')); return; }
            await saveBatsSettings({ target });
        });
        maps = new MapControls(root.querySelector<HTMLElement>('.bats-global')!, settings => applySettings(settings, true), (busy, scope) => {
            mapsBusy = busy;
            assignmentScope = scope;
            if (busy) notice.hidden = true;
            updateSettingsControls();
        }, showError);
        updateSettingsControls();
        root.querySelector<HTMLFormElement>('.fast-input')!.addEventListener('submit', async (event) => { event.preventDefault(); const input = root.querySelector<HTMLInputElement>('#fast-input')!, button = root.querySelector<HTMLButtonElement>('.fast-input button')!; button.disabled = true; notice.hidden = true; try {
            const response = await post<{
                draft: Draft;
            }>('/api/preview', { input: input.value });
            if (response.draft.team)
                runners.get(response.draft.team)?.acceptDraft(response.draft);
            input.value = '';
        }
        catch (error) {
            showError(error);
        }
        finally {
            button.disabled = false;
        } });
    }
    function applyDisplay() { const showingDemo = demoOnly || display.view === 'demo'; if (showingDemo) { benchmarkRequest++; benchmarkContext = ''; for (const runner of runners.values()) runner.setBenchmarks(null); } root.classList.toggle('showing-demo', showingDemo); grid.hidden = showingDemo; const workspace = root.querySelector<HTMLElement>('.teacher-workspace'); if (workspace) workspace.hidden = showingDemo; demos.show(showingDemo); root.querySelector<HTMLElement>('.operator-tools')?.toggleAttribute('hidden', showingDemo); root.querySelector<HTMLElement>('.wall-tools')?.toggleAttribute('hidden', showingDemo); root.querySelectorAll<HTMLElement>('[data-mode]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mode === (showingDemo ? 'demo' : display.game)))); if (!showingDemo) {
        for (const runner of runners.values())
            runner.setGame(display.game);
    } const bats = root.querySelector<HTMLElement>('.bats-global'); if (bats)
        bats.hidden = showingDemo || display.game !== 'bats'; applyFocus(); }
    let appliedRevision = -1, boot = '';
    async function poll() {
        const epoch = stateWriteEpoch();
        try {
            const state = await api<ClassroomState>('/api/state');
            if (epoch !== stateWriteEpoch())
                return;
            if (boot !== state.boot_id) {
                boot = state.boot_id;
                appliedRevision = -1;
                benchmarkRequest++; benchmarkContext = ''; benchmarkRetryAt = 0;
                runners.forEach(runner => runner.reset());
                demos.reset();
                maps?.reset();
            }
            if (state.revision < appliedRevision)
                return;
            appliedRevision = state.revision;
            const offset = state.server_time_ms - Date.now();
            if (state.display) {
                const modeChanged = display.game !== state.display.game || display.view !== state.display.view;
                display = state.display;
                if (modeChanged)
                    applyDisplay();
                if (!dedicated && focusTeam !== display.focus_team) {
                    focusTeam = display.focus_team;
                    applyFocus();
                }
            }
            if (state.settings) applySettings(state.settings);
            if (state.display)
                demos.applyRemote(state.display.demo, offset);
            for (const slot of state.teams) {
                const runner = runners.get(slot.team);
                if (runner) {
                    runner.setClock(offset);
                    runner.applySlot(slot);
                }
            }
            imports?.update(state.unassigned);
            if (connectionFailed) {
                notice.hidden = true;
                connectionFailed = false;
            }
            if (maps && display.view === 'teams' && display.game === 'bats' && state.settings?.courses?.length) await maps.refresh();
        }
        catch (error) {
            connectionFailed = true;
            showError(error);
        }
        finally {
            window.setTimeout(poll, 400);
        }
    }
    api<{
        presets: Preset[];
    }>('/api/presets').then(({ presets }) => { runners.forEach(runner => runner.setPresets(presets)); demos.setPresets(presets); }).catch(showError);
    applyFocus();
    applyDisplay();
    if (demoOnly)
        changeDisplay({ view: 'demo' });
    let lastPaint = 0;
    function animate(now: number) { if (now - lastPaint > 32) {
        runners.forEach(runner => runner.tick());
        demos.tick(now);
        lastPaint = now;
    } requestAnimationFrame(animate); }
    requestAnimationFrame(animate);
    poll();
}
function installDividers(grid: HTMLElement) {
    let columns = [1 / 3, 2 / 3], row = .5;
    const handles = [['column', 0], ['column', 1], ['row', 0]] as const;
    const apply = () => { grid.style.gridTemplateColumns = `${columns[0]}fr ${columns[1] - columns[0]}fr ${1 - columns[1]}fr`; grid.style.gridTemplateRows = `${row}fr ${1 - row}fr`; grid.querySelectorAll<HTMLElement>('.divider-column').forEach((item, i) => item.style.left = `${columns[i] * 100}%`); grid.querySelector<HTMLElement>('.divider-row')!.style.top = `${row * 100}%`; };
    for (const [axis, index] of handles) {
        const handle = document.createElement('div');
        handle.className = `divider divider-${axis}`;
        handle.setAttribute('role', 'separator');
        handle.setAttribute('tabindex', '0');
        handle.setAttribute('aria-label', axis === 'row' ? 'Высота экранов' : `Ширина экранов ${index + 1}`);
        handle.setAttribute('aria-orientation', axis === 'row' ? 'horizontal' : 'vertical');
        grid.append(handle);
        let dragging = false;
        handle.addEventListener('pointerdown', event => { dragging = true; handle.setPointerCapture(event.pointerId); });
        handle.addEventListener('pointermove', event => { if (!dragging)
            return; const rect = grid.getBoundingClientRect(); if (axis === 'row')
            row = Math.max(.2, Math.min(.8, (event.clientY - rect.top) / rect.height));
        else
            columns[index] = Math.max(index === 0 ? .15 : columns[0] + .15, Math.min(index === 0 ? columns[1] - .15 : .85, (event.clientX - rect.left) / rect.width)); apply(); });
        handle.addEventListener('pointerup', () => { dragging = false; });
        handle.addEventListener('pointercancel', () => { dragging = false; });
        handle.addEventListener('keydown', event => { if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key))
            return; event.preventDefault(); const delta = ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -.025 : .025; if (axis === 'row')
            row = Math.max(.2, Math.min(.8, row + delta));
        else
            columns[index] = Math.max(index === 0 ? .15 : columns[0] + .15, Math.min(index === 0 ? columns[1] - .15 : .85, columns[index] + delta)); apply(); });
    }
    apply();
    return () => {
        columns = [1 / 3, 2 / 3];
        row = .5;
        apply();
    };
}
if (/^\/capture\/?$/.test(location.pathname))
    renderCapture(root);
else
    classroom();

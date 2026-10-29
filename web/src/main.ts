import './style.css';
import { api, message, post, stateWriteEpoch } from './api';
import { Runner } from './runner';
import { Demos } from './demos';
import { renderCapture } from './capture';
import { Imports } from './imports';
import type { ClassroomState, Draft, Game, Preset } from './types';
const root = document.getElementById('app')!;
function classroom() {
    const dedicated = Number(location.pathname.match(/^\/team\/([1-6])\/?$/)?.[1] || 0);
    let mode: Game = localStorage.getItem('db2-mode') === 'bats' ? 'bats' : 'life';
    let session = localStorage.getItem('db2-session') === 'Пи2' ? 'Пи2' : 'Пи1';
    root.innerHTML = `<header class="topbar"><a class="brand-link" href="/" aria-label="Все команды"><div class="brand-mark" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div><span class="eyebrow">ЦИФРОВАЯ БИОЛОГИЯ</span><h1>Лаборатория игр</h1></div></a><nav class="mode-tabs" aria-label="Игра"><button data-mode="life" aria-pressed="true">Жизнь</button><button data-mode="bats" aria-pressed="false">Летучие мыши</button><button data-mode="demo" aria-pressed="false">Показ</button></nav><div class="header-end"><label class="group-label">Группа <select id="session" aria-label="Группа"><option>Пи1</option><option>Пи2</option></select></label><span class="connection" role="status">Подключаемся…</span></div></header>
  <main class="workspace ${dedicated ? 'dedicated' : ''}"><div class="workspace-caption"><div><span class="section-label">${dedicated ? `КОМАНДА ${dedicated}` : 'ШЕСТЬ КОМАНД · ОДИН ЭКРАН'}</span><p>Проверьте бланк. Нажмите «Старт».</p></div><a class="capture-link" href="/capture" target="_blank">Снять бланк <span aria-hidden="true">↗</span></a></div><div class="global-notice" role="alert" hidden></div><div class="runners" aria-label="Команды"></div><form class="fast-input"><label for="fast-input">Быстрый ввод</label><input id="fast-input" aria-label="Быстрый ввод" placeholder="3 L 2 C4 D5 E3 E4 E5" autocomplete="off" spellcheck="false"><button type="submit">Показать</button><span>Сначала проверка — потом «Старт»</span></form></main>`;
    const runners = new Map<number, Runner>();
    const grid = document.querySelector('.runners')!;
    const demos = new Demos();
    document.querySelector('.workspace')!.append(demos.element);
    for (let team = 1; team <= 6; team++) {
        if (dedicated && dedicated !== team)
            continue;
        const runner = new Runner(team, () => session);
        runner.setGame(mode);
        runners.set(team, runner);
        grid.append(runner.element);
    }
    const imports = new Imports(document.querySelector('.workspace-caption')!, () => session, draft => {
        if (draft.team)
            runners.get(draft.team)?.acceptDraft(draft);
    });
    const sessionSelect = document.getElementById('session') as HTMLSelectElement;
    sessionSelect.value = session;
    sessionSelect.addEventListener('change', () => { session = sessionSelect.value; localStorage.setItem('db2-session', session); location.reload(); });
    document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(button => button.addEventListener('click', () => {
        const next = button.dataset.mode;
        if (next === 'demo') {
            document.querySelectorAll('[data-mode]').forEach(tab => tab.setAttribute('aria-pressed', String((tab as HTMLElement).dataset.mode === 'demo')));
            (grid as HTMLElement).hidden = true;
            document.querySelector<HTMLElement>('.fast-input')!.hidden = true;
            document.querySelector<HTMLElement>('.workspace-caption')!.hidden = true;
            demos.show(true);
            return;
        }
        if (next !== 'life' && next !== 'bats')
            return;
        demos.show(false);
        (grid as HTMLElement).hidden = false;
        document.querySelector<HTMLElement>('.fast-input')!.hidden = false;
        document.querySelector<HTMLElement>('.workspace-caption')!.hidden = false;
        mode = next;
        localStorage.setItem('db2-mode', mode);
        document.querySelectorAll('[data-mode]').forEach(tab => tab.setAttribute('aria-pressed', String((tab as HTMLElement).dataset.mode === mode)));
        runners.forEach(runner => runner.setGame(mode));
    }));
    document.querySelectorAll('[data-mode]').forEach(tab => tab.setAttribute('aria-pressed', String((tab as HTMLElement).dataset.mode === mode)));
    let appliedRevision = -1;
    async function poll() {
        const epoch = stateWriteEpoch();
        try {
            const state = await api<ClassroomState>(`/api/state?session=${encodeURIComponent(session)}`);
            if (epoch !== stateWriteEpoch() || state.revision < appliedRevision) return;
            appliedRevision = state.revision;
            for (const slot of state.teams)
                runners.get(slot.team)?.applySlot(slot);
            imports.update(state.unassigned);
            const connection = document.querySelector<HTMLElement>('.connection')!;
            connection.textContent = 'Всё готово';
            connection.classList.remove('disconnected');
        }
        catch {
            const connection = document.querySelector<HTMLElement>('.connection')!;
            connection.textContent = 'Нет связи · пробуем снова';
            connection.classList.add('disconnected');
        }
        finally {
            window.setTimeout(poll, 500);
        }
    }
    api<{
        presets: Preset[];
    }>('/api/presets').then(data => { runners.forEach(runner => runner.setPresets(data.presets)); demos.setPresets(data.presets); }).catch(() => { });
    document.querySelector<HTMLFormElement>('.fast-input')!.addEventListener('submit', async (event) => {
        event.preventDefault();
        const input = document.getElementById('fast-input') as HTMLInputElement;
        const button = document.querySelector<HTMLButtonElement>('.fast-input button')!;
        const notice = document.querySelector<HTMLElement>('.global-notice')!;
        button.disabled = true;
        notice.hidden = true;
        try {
            const response = await post<{
                draft: Draft;
            }>('/api/preview', { session, input: input.value });
            if (response.draft.team)
                runners.get(response.draft.team)?.acceptDraft(response.draft);
            input.value = '';
        }
        catch (error) {
            notice.textContent = message(error);
            notice.hidden = false;
        }
        finally {
            button.disabled = false;
        }
    });
    let lastPaint = 0;
    function animate(now: number) {
        if (now - lastPaint > 30) {
            runners.forEach(runner => runner.tick(now));
            demos.tick(now);
            lastPaint = now;
        }
        requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
    poll();
}
if (/^\/capture\/?$/.test(location.pathname))
    renderCapture(root);
else
    classroom();

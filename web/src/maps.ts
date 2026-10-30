import { api, post, stateWriteEpoch } from './api';
import type { PreparationJob, PreparationState, Settings } from './types';
export type AssignmentScope = number | 'all' | null;

export class MapControls {
    private element = document.createElement('details');
    private busy = false;
    private blocked = true;
    private startingTeams: ReadonlySet<number> = new Set();
    private epoch = 0;
    private changingStarts = false;
    private state: PreparationState = { job: null, pool: {} };
    private shuffle: HTMLButtonElement;
    constructor(
        host: HTMLElement,
        private readonly onSettings: (settings: Settings) => void,
        private readonly onBusy: (busy: boolean, scope: AssignmentScope) => void,
        private readonly onError: (error: unknown) => void,
    ) {
        this.element.className = 'map-tools';
        this.element.innerHTML = '<summary>Карты</summary><div class="map-tool-actions"><button type="button" class="replace-all-maps">Новые карты всем</button><button type="button" class="prepare-maps">Подготовить карты</button><button type="button" class="cancel-maps" hidden disabled>Отменить подготовку</button></div><p class="map-pool"></p><div class="map-job" role="status" hidden></div><progress class="map-progress" hidden></progress>';
        host.append(this.element);
        this.shuffle = host.querySelector<HTMLButtonElement>('.shuffle-seeds')!;
        this.shuffle.addEventListener('click', () => this.changeStarts());
        this.element.querySelector('.replace-all-maps')!.addEventListener('click', () => this.replace());
        this.element.querySelector('.prepare-maps')!.addEventListener('click', () => this.prepare());
        this.element.querySelector('.cancel-maps')!.addEventListener('click', () => this.cancel());
        this.render();
    }
    setBlocked(blocked: boolean, startingTeams: ReadonlySet<number> = new Set()) {
        this.blocked = blocked;
        this.startingTeams = startingTeams;
        this.render();
    }
    reset() {
        this.epoch++;
        this.busy = false;
        this.changingStarts = false;
        this.state = { job: null, pool: {} };
        this.onBusy(false, null);
        this.render();
    }
    async refresh() {
        const epoch = this.epoch, writes = stateWriteEpoch();
        try {
            const state = await api<PreparationState>('/api/settings/maps/prepare');
            if (epoch !== this.epoch || writes !== stateWriteEpoch()) return;
            this.state = state;
            this.render();
        } catch (error) { if (epoch === this.epoch) this.onError(error); }
    }
    async replace(team?: number) {
        await this.action(() => post<{ settings: Settings }>('/api/settings/maze', team ? { team } : {}),
            response => { if (response.settings) this.onSettings(response.settings); }, false, team ?? 'all');
    }
    private async prepare() {
        await this.action(() => post<{ job: PreparationJob }>('/api/settings/maps/prepare', { count: 6 }),
            ({ job }) => { this.state = { ...this.state, job }; });
    }
    private async cancel() {
        await this.action(() => post<{ job: PreparationJob | null }>('/api/settings/maps/cancel', {}),
            ({ job }) => { this.state = { ...this.state, job }; });
    }
    private async changeStarts() {
        await this.action(() => post<{ settings: Settings }>('/api/settings/shuffle', {}),
            response => { if (response.settings) this.onSettings(response.settings); }, true, 'all');
    }
    private async action<T>(work: () => Promise<T>, apply: (result: T) => void, changingStarts = false, scope: AssignmentScope = null) {
        if (this.busy || this.blocked) return;
        if (scope === 'all' ? this.startingTeams.size > 0 : typeof scope === 'number' && this.startingTeams.has(scope)) return;
        const epoch = this.epoch;
        this.busy = true;
        this.changingStarts = changingStarts;
        this.onBusy(true, scope);
        this.render();
        try {
            const result = await work();
            if (epoch === this.epoch) apply(result);
        }
        catch (error) { if (epoch === this.epoch) this.onError(error); }
        finally {
            if (epoch === this.epoch) {
                this.busy = false;
                this.changingStarts = false;
                this.onBusy(false, null);
                this.render();
            }
        }
    }
    private render() {
        const job = this.state.job;
        const cancelling = job?.status === 'cancelling';
        const active = job?.status === 'queued' || job?.status === 'running' || cancelling;
        const disabled = this.busy || this.blocked;
        const sharedDisabled = disabled || this.startingTeams.size > 0;
        this.shuffle.textContent = this.changingStarts ? 'Проверяем старты…' : 'Новые старты';
        this.shuffle.disabled = sharedDisabled;
        this.element.querySelector<HTMLButtonElement>('.replace-all-maps')!.disabled = sharedDisabled;
        this.element.querySelector<HTMLButtonElement>('.prepare-maps')!.disabled = disabled || active;
        const cancel = this.element.querySelector<HTMLButtonElement>('.cancel-maps')!;
        cancel.hidden = !active;
        cancel.disabled = disabled || !active || cancelling;
        const summary = this.element.querySelector('summary')!;
        summary.textContent = active ? `Карты · ${job.completed} / ${job.total}` : 'Карты';
        const pool = this.element.querySelector<HTMLElement>('.map-pool')!;
        const available = this.state.pool.available ?? this.state.pool.total;
        pool.textContent = available === undefined ? '' : `Готовых карт: ${available}`;
        const status = this.element.querySelector<HTMLElement>('.map-job')!;
        status.hidden = !job;
        if (job) {
            const fallback = cancelling ? 'Останавливаем подготовку…' : active ? 'Готовим новые карты…' : job.status === 'complete' ? 'Карты готовы. Теперь можно выбрать новые.' : job.status === 'cancelled' ? 'Подготовка отменена.' : 'Не удалось подготовить карты. Попробуйте ещё раз.';
            status.textContent = job.message && /[А-Яа-яЁё]/.test(job.message) ? job.message : fallback;
            status.dataset.status = job.status;
        }
        const progress = this.element.querySelector<HTMLProgressElement>('.map-progress')!;
        progress.hidden = !active;
        progress.max = Math.max(1, job?.total || 1);
        progress.value = job?.completed || 0;
    }
}

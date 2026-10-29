import { ApiError, message, post } from './api';
import { uploadImage } from './capture';
import type { Draft } from './types';
export class Imports {
    private inbox = document.createElement('div');
    private notice = document.createElement('div');
    private input = document.createElement('input');
    private upload = document.createElement('button');
    private signature = '';
    private selected: File | null = null;
    private busy = false;
    constructor(caption: HTMLElement, private session: () => string, private accept: (draft: Draft) => void) {
        const actions = document.createElement('div');
        actions.className = 'import-actions';
        this.upload.className = 'capture-link';
        this.upload.textContent = 'Загрузить бланк';
        this.upload.type = 'button';
        this.input.type = 'file';
        this.input.accept = 'image/*';
        this.input.hidden = true;
        this.input.id = 'desktop-photo';
        this.upload.addEventListener('click', () => { this.input.value = ''; this.input.click(); });
        actions.append(this.upload, this.input, caption.querySelector('.capture-link')!);
        caption.append(actions);
        this.notice.className = 'import-notice';
        this.notice.hidden = true;
        this.notice.setAttribute('role', 'status');
        this.inbox.className = 'unassigned-inbox';
        this.inbox.hidden = true;
        caption.after(this.notice, this.inbox);
        this.input.addEventListener('change', () => { const file = this.input.files?.[0]; if (file) {
            this.selected = file;
            this.send();
        } });
    }
    async send(template = '', rotation = '0') {
        if (!this.selected || this.busy)
            return;
        this.busy = true;
        this.upload.disabled = true;
        this.notice.textContent = 'Читаем бланк…';
        this.notice.hidden = false;
        try {
            const response = await uploadImage(this.selected, this.session(), template, rotation);
            this.accept(response.draft);
            this.notice.textContent = response.draft.team ? `Бланк команды ${response.draft.team} готов. Проверьте его и нажмите «Старт».` : 'Бланк прочитан. Выберите команду ниже.';
        }
        catch (error) {
            this.notice.textContent = message(error);
            if (error instanceof ApiError && ['qr_unreadable', 'orientation_required'].includes(error.code))
                this.fallback();
        }
        finally {
            this.busy = false;
            this.upload.disabled = false;
        }
    }
    private fallback() {
        const form = document.createElement('form');
        form.className = 'desktop-fallback';
        form.innerHTML = '<label>Бланк <select aria-label="Тип загруженного бланка"><option value="">Выберите…</option><option value="DB2-L">Жизнь</option><option value="DB2-E">Летучие мыши</option></select></label><label>Повернуть <select aria-label="Поворот загруженного бланка"><option value="0">Не поворачивать</option><option value="90">90° вправо</option><option value="180">180°</option><option value="270">90° влево</option></select></label><button type="submit">Прочитать ещё раз</button>';
        form.addEventListener('submit', event => { event.preventDefault(); const selects = form.querySelectorAll('select'); if (selects[0].value)
            this.send(selects[0].value, selects[1].value); });
        this.notice.append(form);
    }
    update(drafts: Draft[]) {
        const signature = drafts.map(draft => draft.id).join(',');
        if (signature === this.signature)
            return;
        this.signature = signature;
        this.inbox.hidden = !drafts.length;
        this.inbox.innerHTML = '<div class="inbox-heading">Нужно выбрать команду</div><div class="inbox-items"></div>';
        const items = this.inbox.querySelector('.inbox-items')!;
        for (const draft of drafts) {
            const entry = document.createElement('div');
            entry.className = 'unassigned-entry';
            entry.innerHTML = `<span>${draft.game === 'life' ? 'Жизнь' : 'Мыши'} · попытка ${draft.attempt ?? '—'}</span><select aria-label="Команда для бланка"><option value="">Команда…</option>${[1, 2, 3, 4, 5, 6].map(team => `<option value="${team}">${team}</option>`).join('')}</select><button disabled>Передать</button>`;
            const select = entry.querySelector('select')!, button = entry.querySelector('button')!;
            select.addEventListener('change', () => { button.disabled = !select.value; });
            button.addEventListener('click', async () => {
                button.disabled = true;
                try {
                    const response = await post<{
                        draft: Draft;
                    }>('/api/drafts/assign', { session: this.session(), draft_id: draft.id, team: Number(select.value) });
                    this.accept(response.draft);
                    entry.remove();
                    if (!items.children.length)
                        this.inbox.hidden = true;
                }
                catch (error) {
                    this.notice.textContent = message(error);
                    this.notice.hidden = false;
                    button.disabled = false;
                }
            });
            items.append(entry);
        }
    }
}

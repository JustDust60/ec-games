import { api, ApiError, message } from './api';
import type { Draft } from './types';
export async function uploadImage(file: File, template = '', rotation = '0') {
    if (file.size > 15 * 1024 * 1024)
        throw new Error('Файл слишком большой. Выберите файл не больше 15 МБ.');
    if (!file.type.startsWith('image/') && file.type !== 'application/pdf' && !/\.(heic|heif|jpe?g|png|webp|pdf)$/i.test(file.name))
        throw new Error('Выберите фото или PDF с одним бланком.');
    const data = new FormData();
    if (template) {
        data.append('template', template);
        data.append('rotation', rotation);
    }
    data.append('image', file);
    return api<{
        draft: Draft;
    }>('/api/scans', { method: 'POST', body: data });
}
export function renderCapture(root: HTMLElement) {
    root.innerHTML = `<header class="capture-header"><a href="/" class="capture-brand"><span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i><i></i></span>Лаборатория игр</a></header><main class="capture-main"><span class="section-label">С БУМАГИ — В ИГРУ</span><h1>Снимите весь бланк</h1><p class="capture-subtitle">В кадре должны быть все четыре уголка.</p><div class="photo-window"><img class="photo-preview" alt="Снимок бланка" hidden><div class="photo-placeholder"><svg viewBox="0 0 140 175" aria-hidden="true"><rect x="25" y="10" width="90" height="150" rx="3" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M18 29V4h25M97 4h25v25M18 142v25h25M97 167h25v-25" fill="none" stroke="currentColor" stroke-width="3"/><path d="M43 48h54M43 57h37M43 86h54v54H43Z" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M61 86v54M79 86v54M43 104h54M43 122h54" fill="none" stroke="currentColor" stroke-width="1"/></svg><span>Один лист целиком</span></div></div><input id="photo-file" type="file" accept="image/*" capture="environment" aria-label="Фото бланка" hidden><input id="document-file" type="file" accept="image/*,application/pdf,.pdf" aria-label="Фото или скан бланка" hidden><button class="take-photo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h4l2-3h6l2 3h4v13H3Z" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="13" r="4" fill="none" stroke="currentColor" stroke-width="1.7"/></svg><span>Снять бланк</span></button><button class="choose-scan" type="button">Выбрать фото или скан</button><div class="capture-status" role="status" aria-live="polite">Проверка и «Старт» — на компьютере.</div><details class="capture-fallback"><summary>Если код не читается</summary><div><label>Бланк <select id="capture-template" aria-label="Тип бланка"><option value="">Определить по коду</option><option value="DB2-L">Жизнь</option><option value="DB2-E4">Мыши · 4 выбора</option><option value="DB2-E">Мыши · старый бланк</option></select></label><label>Повернуть фото <select id="capture-rotation" aria-label="Повернуть фото"><option value="0">Не поворачивать</option><option value="90">На 90° вправо</option><option value="180">На 180°</option><option value="270">На 90° влево</option></select></label><button class="retry-photo" disabled>Прочитать ещё раз</button></div></details><p class="capture-footnote">Снимок отправляется только на ваш компьютер.</p></main>`;
    const input = document.getElementById('photo-file') as HTMLInputElement;
    const documents = document.getElementById('document-file') as HTMLInputElement;
    const template = document.getElementById('capture-template') as HTMLSelectElement;
    const rotation = document.getElementById('capture-rotation') as HTMLSelectElement;
    const take = root.querySelector<HTMLButtonElement>('.take-photo')!;
    const choose = root.querySelector<HTMLButtonElement>('.choose-scan')!;
    const retry = root.querySelector<HTMLButtonElement>('.retry-photo')!;
    const status = root.querySelector<HTMLElement>('.capture-status')!;
    const preview = root.querySelector<HTMLImageElement>('.photo-preview')!;
    const fallback = root.querySelector<HTMLDetailsElement>('.capture-fallback')!;
    let selected: File | null = null;
    let objectUrl = '';
    let busy = false;
    take.addEventListener('click', () => { input.value = ''; input.click(); });
    choose.addEventListener('click', () => { documents.value = ''; documents.click(); });
    const send = async () => {
        if (!selected || busy)
            return;
        busy = true;
        take.disabled = true;
        choose.disabled = true;
        input.disabled = true;
        documents.disabled = true;
        retry.disabled = true;
        status.textContent = 'Читаем и отправляем…';
        status.className = 'capture-status sending';
        try {
            const response = await uploadImage(selected, template.value, rotation.value);
            status.textContent = response.draft.team ? `Готово · команда ${response.draft.team}. Проверьте бланк на компьютере.` : 'Отправлено. Выберите команду на компьютере.';
            status.className = 'capture-status success';
            take.querySelector('span')!.textContent = 'Следующий бланк';
        }
        catch (error) {
            status.textContent = message(error);
            status.className = 'capture-status error';
            if (error instanceof ApiError && ['qr_unreadable', 'orientation_required'].includes(error.code))
                fallback.open = true;
        }
        finally {
            busy = false;
            take.disabled = false;
            choose.disabled = false;
            input.disabled = false;
            documents.disabled = false;
            retry.disabled = false;
        }
    };
    const select = (file: File | undefined) => {
        if (!file || busy)
            return;
        selected = file;
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        objectUrl = '';
        const placeholder = root.querySelector<HTMLElement>('.photo-placeholder')!;
        if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
            preview.hidden = true;
            preview.removeAttribute('src');
            placeholder.hidden = false;
            placeholder.querySelector('span')!.textContent = 'Скан выбран';
        } else {
            objectUrl = URL.createObjectURL(file);
            preview.src = objectUrl;
            preview.hidden = false;
            placeholder.hidden = true;
            preview.onerror = () => {
                preview.hidden = true;
                placeholder.hidden = false;
                placeholder.querySelector('span')!.textContent = 'Снимок выбран';
            };
        }
        send();
    };
    input.addEventListener('change', () => select(input.files?.[0]));
    documents.addEventListener('change', () => select(documents.files?.[0]));
    retry.addEventListener('click', send);
}

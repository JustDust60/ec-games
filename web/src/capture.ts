import { api, ApiError, message } from './api';
import type { Draft } from './types';
export async function uploadImage(file: File, session: string, template = '', rotation = '0') {
    if (file.size > 15 * 1024 * 1024)
        throw new Error('Снимок слишком большой. Выберите фото не больше 15 МБ.');
    if (!file.type.startsWith('image/') && !/\.(heic|heif|jpe?g|png|webp)$/i.test(file.name))
        throw new Error('Нужна фотография бланка. Выберите изображение.');
    const data = new FormData();
    data.append('session', session);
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
    root.innerHTML = `<header class="capture-header"><a href="/" class="capture-brand"><span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i><i></i></span>Лаборатория игр</a><label>Группа <select id="capture-session" aria-label="Группа"><option>Пи1</option><option>Пи2</option></select></label></header><main class="capture-main"><span class="section-label">С БУМАГИ — В ИГРУ</span><h1>Снимите весь бланк</h1><p class="capture-subtitle">В кадре должны быть все четыре уголка.</p><div class="photo-window"><img class="photo-preview" alt="Снимок бланка" hidden><div class="photo-placeholder"><svg viewBox="0 0 140 175" aria-hidden="true"><rect x="25" y="10" width="90" height="150" rx="3" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M18 29V4h25M97 4h25v25M18 142v25h25M97 167h25v-25" fill="none" stroke="currentColor" stroke-width="3"/><path d="M43 48h54M43 57h37M43 86h54v54H43Z" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M61 86v54M79 86v54M43 104h54M43 122h54" fill="none" stroke="currentColor" stroke-width="1"/></svg><span>Один лист целиком</span></div></div><input id="photo-file" type="file" accept="image/*" capture="environment" aria-label="Фото бланка" hidden><button class="take-photo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h4l2-3h6l2 3h4v13H3Z" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="13" r="4" fill="none" stroke="currentColor" stroke-width="1.7"/></svg><span>Снять бланк</span></button><div class="capture-status" role="status" aria-live="polite">Проверка и «Старт» — на компьютере.</div><details class="capture-fallback"><summary>Если код не читается</summary><div><label>Бланк <select id="capture-template" aria-label="Тип бланка"><option value="">Определить по коду</option><option value="DB2-L">Жизнь</option><option value="DB2-E">Летучие мыши</option></select></label><label>Повернуть фото <select id="capture-rotation" aria-label="Повернуть фото"><option value="0">Не поворачивать</option><option value="90">На 90° вправо</option><option value="180">На 180°</option><option value="270">На 90° влево</option></select></label><button class="retry-photo" disabled>Прочитать ещё раз</button></div></details><p class="capture-footnote">Снимок отправляется только на ваш компьютер.</p></main>`;
    const input = document.getElementById('photo-file') as HTMLInputElement;
    const group = document.getElementById('capture-session') as HTMLSelectElement;
    const template = document.getElementById('capture-template') as HTMLSelectElement;
    const rotation = document.getElementById('capture-rotation') as HTMLSelectElement;
    const take = root.querySelector<HTMLButtonElement>('.take-photo')!;
    const retry = root.querySelector<HTMLButtonElement>('.retry-photo')!;
    const status = root.querySelector<HTMLElement>('.capture-status')!;
    const preview = root.querySelector<HTMLImageElement>('.photo-preview')!;
    const fallback = root.querySelector<HTMLDetailsElement>('.capture-fallback')!;
    let selected: File | null = null;
    let objectUrl = '';
    let busy = false;
    group.value = localStorage.getItem('db2-session') === 'Пи2' ? 'Пи2' : 'Пи1';
    group.addEventListener('change', () => localStorage.setItem('db2-session', group.value));
    take.addEventListener('click', () => { input.value = ''; input.click(); });
    const send = async () => {
        if (!selected || busy)
            return;
        busy = true;
        take.disabled = true;
        retry.disabled = true;
        group.disabled = true;
        status.textContent = 'Читаем и отправляем…';
        status.className = 'capture-status sending';
        try {
            const response = await uploadImage(selected, group.value, template.value, rotation.value);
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
            retry.disabled = false;
            group.disabled = false;
        }
    };
    input.addEventListener('change', () => {
        const file = input.files?.[0];
        if (!file)
            return;
        selected = file;
        if (objectUrl)
            URL.revokeObjectURL(objectUrl);
        objectUrl = URL.createObjectURL(file);
        preview.src = objectUrl;
        preview.hidden = false;
        preview.onerror = () => { preview.hidden = true; };
        root.querySelector<HTMLElement>('.photo-placeholder')!.hidden = true;
        send();
    });
    retry.addEventListener('click', send);
}

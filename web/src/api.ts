export function message(error: unknown): string {
    if (error instanceof Error && /[А-Яа-яЁё]/.test(error.message))
        return error.message;
    return 'Не получилось. Попробуйте ещё раз.';
}
export class ApiError extends Error {
    constructor(readonly code: string, text: string) { super(text); }
}
let writeEpoch = 0;
export function stateWriteEpoch(): number { return writeEpoch; }
export async function api<T>(path: string, options?: RequestInit): Promise<T> {
    const mutating = !['GET', 'HEAD'].includes((options?.method || 'GET').toUpperCase());
    if (mutating) writeEpoch++;
    try {
        const response = await fetch(path, options);
        const body = await response.json().catch(() => null);
        if (!response.ok)
            throw new ApiError(body?.error?.code || 'connection', body?.error?.message || 'Нет связи с игрой. Попробуйте ещё раз.');
        return body as T;
    } finally {
        // Any state snapshot spanning a write may predate its direct UI result.
        if (mutating) writeEpoch++;
    }
}
export function post<T>(path: string, body: unknown): Promise<T> {
    return api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}
export function escape(value: string | number): string {
    return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!));
}

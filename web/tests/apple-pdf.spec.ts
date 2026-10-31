import { expect, test } from './support/isolated-runtime';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

test.skip(process.platform !== 'darwin', 'Native PDF rendering uses macOS CoreGraphics');

let fixtures: string;
test.beforeAll(() => {
    fixtures = mkdtempSync(tmpdir() + '/ec-games-apple-pdf-browser-');
    execFileSync(process.env.DB2_TEST_PYTHON || '/private/tmp/ec-games-model-evaluation/venv/bin/python',
        [resolve('../tools/tests/pdf_fixtures.py'), fixtures]);
});
test.afterAll(() => { if (fixtures) rmSync(fixtures, { recursive: true, force: true }); });

test('the optional PDF picker publishes an editable exact preview without starting a team', async ({ page, context, request }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/capture');
    await expect(page.locator('#photo-file')).toHaveAttribute('capture', 'environment');
    const picker = page.getByRole('button', { name: 'Выбрать фото или скан', exact: true });
    await expect(picker).toBeVisible();
    const uploaded = page.waitForResponse(response => response.url().endsWith('/api/scans'));
    const fileChooser = page.waitForEvent('filechooser');
    await picker.click();
    await (await fileChooser).setFiles(resolve(fixtures, 'life.pdf'));
    const response = await uploaded;
    expect(response.status()).toBe(200);
    const { draft } = await response.json();
    expect(draft.team).toBe(3);
    expect(draft.cells).toEqual([[3, 2], [4, 3], [2, 4], [3, 4], [4, 4]]);
    expect(draft.warnings).toEqual([]);
    expect(draft.unresolved_fields).toEqual([]);
    await expect(page.locator('.capture-status')).toContainText('Готово');
    await expect(page.locator('.photo-preview')).toBeHidden();
    await expect(page.locator('.photo-placeholder')).toBeVisible();
    await page.screenshot({ path: '/private/tmp/ec-games-apple-pdf-capture.png' });
    const state = await (await request.get('/api/state')).json();
    expect(state.teams.every((team: any) => !team.run)).toBe(true);
    const teacher = await context.newPage();
    await teacher.goto('/');
    const runner = teacher.getByTestId('runner').nth(2);
    await expect(runner.locator('.seed-cell[aria-pressed="true"]')).toHaveCount(5);
    const start = runner.getByRole('button', { name: 'Старт', exact: true });
    await expect(start).toBeEnabled();
    const started = teacher.waitForResponse(response => response.url().endsWith('/api/run'));
    await start.click();
    expect((await started).status()).toBe(202);
});

test('bad and multiple-page PDFs preserve the existing draft and running result', async ({ page, request }) => {
    const beforeDraft = (await (await request.post('/api/preview', { data: { input: '2 L A1 A2 A3' } })).json()).draft;
    const started = await (await request.post('/api/run', { data: { draft_id: beforeDraft.id, submission: beforeDraft } })).json();
    await page.goto('/capture');
    const upload = async (name: string) => {
        const response = page.waitForResponse(response => response.url().endsWith('/api/scans'));
        await page.locator('#document-file').setInputFiles(resolve(fixtures, name));
        return response;
    };
    const valid = await upload('life.pdf');
    expect(valid.status()).toBe(200);
    const published = (await valid.json()).draft;
    for (const [name, code] of [['multiple.pdf', 'pdf_pages'], ['invalid.pdf', 'pdf_decode'], ['locked.pdf', 'pdf_locked']]) {
        const failed = await upload(name);
        expect(failed.status()).toBe(400);
        expect((await failed.json()).error.code).toBe(code);
        await expect(page.locator('.capture-status')).toHaveClass('capture-status error');
        const state = await (await request.get('/api/state')).json();
        expect(state.teams[1].run.id).toBe(started.run_id);
        expect(state.teams[2].draft.id).toBe(published.id);
    }
});

test('file and camera controls share busy state and repeated PDF uploads stay intentional', async ({ page, request }) => {
    await page.goto('/capture');
    let release!: () => void;
    let reached!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    const held = new Promise<void>(resolve => { reached = resolve; });
    let first = true;
    await page.route('**/api/scans', async route => {
        if (first) {
            first = false;
            reached();
            await gate;
        }
        await route.continue();
    });
    try {
        const uploaded = page.waitForResponse(response => response.url().endsWith('/api/scans'));
        await page.locator('#document-file').setInputFiles(resolve(fixtures, 'life.pdf'));
        await held;
        await expect(page.getByRole('button', { name: 'Снять бланк', exact: true })).toBeDisabled();
        await expect(page.getByRole('button', { name: 'Выбрать фото или скан', exact: true })).toBeDisabled();
        await expect(page.locator('#photo-file')).toBeDisabled();
        await expect(page.locator('#document-file')).toBeDisabled();
        release();
        const initialResponse = await uploaded;
        expect(initialResponse.status()).toBe(200);
        const initial = (await initialResponse.json()).draft;
        await expect(page.getByRole('button', { name: 'Выбрать фото или скан', exact: true })).toBeEnabled();
        await page.unroute('**/api/scans');
        const again = page.waitForResponse(response => response.url().endsWith('/api/scans'));
        const chooser = page.waitForEvent('filechooser');
        await page.getByRole('button', { name: 'Выбрать фото или скан', exact: true }).click();
        const picker = await chooser;
        expect(await picker.element().getAttribute('capture')).toBeNull();
        expect(await picker.element().getAttribute('accept')).toContain('application/pdf');
        await picker.setFiles(resolve(fixtures, 'life.pdf'));
        const repeatedResponse = await again;
        const repeatedBody = await repeatedResponse.json();
        expect(repeatedResponse.status(), JSON.stringify(repeatedBody)).toBe(200);
        const repeated = repeatedBody.draft;
        expect(repeated.id).not.toBe(initial.id);
        expect(repeated.cells).toEqual(initial.cells);
        const state = await (await request.get('/api/state')).json();
        expect(state.teams.every((team: any) => !team.run)).toBe(true);
    } finally {
        release();
    }
});

test('the Mac file picker accepts an E4 PDF and ordinary camera images still read', async ({ page, request }) => {
    await page.goto('/');
    await expect(page.locator('#desktop-photo')).toHaveAttribute('accept', /application\/pdf/);
    const imported = page.waitForResponse(response => response.url().endsWith('/api/scans'));
    await page.locator('#desktop-photo').setInputFiles(resolve(fixtures, 'bats.pdf'));
    const response = await imported;
    expect(response.status()).toBe(200);
    const { draft } = await response.json();
    expect([draft.team, draft.mutation, draft.selection, draft.echo, draft.pace]).toEqual([5, 1, 3, 2, 1]);
    expect(draft.warnings).toEqual([]);
    expect(draft.unresolved_fields).toEqual([]);
    await page.goto('/capture');
    const photographed = page.waitForResponse(response => response.url().endsWith('/api/scans'));
    await page.locator('#photo-file').setInputFiles(resolve(fixtures, 'life.png'));
    const image = await photographed;
    expect(image.status()).toBe(200);
    expect((await image.json()).draft.cells).toEqual([[3, 2], [4, 3], [2, 4], [3, 4], [4, 4]]);
    const state = await (await request.get('/api/state')).json();
    expect(state.teams.every((team: any) => !team.run)).toBe(true);
});

test('a full-grid PDF starts the same forty-step Life run with no twelve-cell cap', async ({ page, request }) => {
    await page.goto('/');
    const uploaded = page.waitForResponse(response => response.url().endsWith('/api/scans'));
    await page.locator('#desktop-photo').setInputFiles(resolve(fixtures, 'life-full.pdf'));
    const response = await uploaded;
    expect(response.status()).toBe(200);
    const { draft } = await response.json();
    expect(draft.team).toBe(2);
    expect(draft.cells).toHaveLength(64);
    expect(draft.warnings).toEqual([]);
    expect(draft.unresolved_fields).toEqual([]);
    const runner = page.getByTestId('runner').nth(1);
    await expect(runner.locator('.seed-cell[aria-pressed="true"]')).toHaveCount(64);
    await expect(runner.locator('.cell-count')).toHaveText('64');
    const start = runner.getByRole('button', { name: 'Старт', exact: true });
    await expect(start).toBeEnabled();
    const accepted = page.waitForResponse(response => response.url().endsWith('/api/run'));
    await start.click();
    const started = await accepted;
    expect(started.status()).toBe(202);
    const { run_id } = await started.json();
    await expect.poll(async () => (await (await request.get('/api/runs/' + run_id)).json()).status).toBe('complete');
    const run = await (await request.get('/api/runs/' + run_id)).json();
    expect(run.submission.cells).toHaveLength(64);
    expect(run.result.frames).toHaveLength(41);
    expect(run.result.frames[0].cells).toHaveLength(64);
    expect(run.result.frames.some((frame: any) => frame.cells.some(([x, y]: number[]) => x < 0 || x > 7 || y < 0 || y > 7))).toBe(true);
});

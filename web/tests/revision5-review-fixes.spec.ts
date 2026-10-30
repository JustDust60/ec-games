import { test, expect } from './support/isolated-runtime';
import { resolve } from 'node:path';

test('a fresh bats editor keeps certified defaults after opening the app in Life', async ({ page, request }) => {
    const certificate = await (await request.get('/api/bats/benchmarks')).json();
    expect(certificate.ready).toBe(true);
    await page.goto('/');
    await page.getByRole('button', { name: 'Летучие мыши', exact: true }).click();
    const team = page.getByTestId('runner').first();
    await expect(team.getByRole('button', { name: 'Старт', exact: true })).toBeEnabled();
    for (const key of ['mutation', 'selection', 'echo', 'pace'] as const) {
        await expect(team.locator(`[data-option="${key}"][aria-pressed="true"]`)).toHaveAttribute('data-value', String(certificate.teams[0].default_recipe[key]));
    }
});

test('moving a corrected Life scan preserves its cells and explicit review through Start', async ({ page, request }) => {
    await request.post('/api/display', { data: { view: 'teams', game: 'life', focus_team: null } });
    await page.goto('/');
    const upload = page.waitForResponse(r => r.url().endsWith('/api/scans'));
    await page.locator('#desktop-photo').setInputFiles(resolve('../tests/fixtures/local-uncertain.png'));
    const { draft } = await (await upload).json();
    const source = page.getByTestId('runner').nth(2);
    const target = page.getByTestId('runner').nth(3);
    await expect(source.getByRole('button', { name: 'A1', exact: true })).toHaveAttribute('data-unresolved', 'true');
    await source.getByRole('button', { name: 'A1', exact: true }).click();
    // Correct a confidently read empty cell as well as the uncertain cell.
    await source.getByRole('button', { name: 'A2', exact: true }).click();
    await source.getByRole('combobox', { name: 'Команда бланка команды 3' }).selectOption('4');
    await expect(target.getByRole('button', { name: 'A1', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(target.getByRole('button', { name: 'A1', exact: true })).toHaveAttribute('data-unresolved', 'false');
    await expect(target.getByRole('button', { name: 'A2', exact: true })).toHaveAttribute('aria-pressed', 'true');
    const state = await (await request.get('/api/state')).json();
    expect(state.teams[2].draft).toBeNull();
    expect(state.teams[3].draft.id).toBe(draft.id);
    const started = page.waitForResponse(r => r.url().endsWith('/api/run'));
    await target.getByRole('button', { name: 'Старт', exact: true }).click();
    const response = await started;
    expect(response.status()).toBe(202);
    const { run_id } = await response.json();
    const run = await (await request.get(`/api/runs/${run_id}`)).json();
    expect(run.submission.team).toBe(4);
    expect(run.submission.cells).toContainEqual([0, 0]);
    expect(run.submission.cells).toContainEqual([1, 0]);
});

for (const [fixture, sourceTeam, destination] of [
    ['bats-missing.png', 4, 5], ['bats-four-choice.png', 5, 6],
] as const) test(`moving edited bats choices retains every untouched review requirement (${fixture})`, async ({ page, request }) => {
    await request.post('/api/display', { data: { view: 'teams', game: 'bats', focus_team: null } });
    await page.goto('/');
    const upload = page.waitForResponse(r => r.url().endsWith('/api/scans'));
    await page.locator('#desktop-photo').setInputFiles(resolve('../tests/fixtures', fixture));
    const { draft } = await (await upload).json();
    const source = page.getByTestId('runner').nth(sourceTeam - 1);
    const target = page.getByTestId('runner').nth(destination - 1);
    await expect(source.locator('.draft-team')).toBeVisible();
    await source.locator('[data-option="mutation"][data-value="1"]').click();
    await source.locator('[data-option="echo"][data-value="2"]').click();
    await source.getByRole('combobox', { name: `Команда бланка команды ${sourceTeam}` }).selectOption(String(destination));
    await expect(target.locator('.draft-team')).toBeVisible();
    await expect(target.locator('[data-option="mutation"][data-value="1"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(target.locator('[data-option="echo"][data-value="2"]')).toHaveAttribute('aria-pressed', 'true');
    if (fixture === 'bats-missing.png') {
        await expect(target.locator('[data-option="selection"][aria-pressed="true"]')).toHaveCount(0);
        await expect(target.locator('[data-option="pace"][aria-pressed="true"]')).toHaveCount(0);
        await expect(target.getByRole('button', { name: 'Старт', exact: true })).toBeDisabled();
        const state = await (await request.get('/api/state')).json();
        expect(state.teams[destination - 1].draft.unresolved_fields.sort()).toEqual(['pace', 'selection']);
        const denied = await request.post('/api/run', { data: { draft_id: draft.id,
            submission: { team: destination, game: 'bats', mutation: 1, selection: 2, echo: 2, pace: 3 } } });
        expect(denied.status()).toBe(409);
        expect((await denied.json()).error.code).toBe('unresolved_fields');
        await target.locator('[data-option="selection"][data-value="2"]').click();
        await target.locator('[data-option="pace"][data-value="3"]').click();
    }
    const started = page.waitForResponse(r => r.url().endsWith('/api/run'));
    await target.getByRole('button', { name: 'Старт', exact: true }).click();
    const response = await started;
    expect(response.status()).toBe(202);
    const run = await (await request.get(`/api/runs/${(await response.json()).run_id}`)).json();
    expect(run.submission).toMatchObject({ team: destination, mutation: 1, selection: 2, echo: 2, pace: 3 });
});

test('an occupied destination preserves corrections and runs, and moving reserves Start until acknowledged', async ({ page, request }) => {
    const priorRuns = [];
    for (const team of [3, 4]) {
        const { draft } = await (await request.post('/api/preview', { data: { input: `${team} L P1` } })).json();
        const { run_id } = await (await request.post('/api/run', { data: { draft_id: draft.id, submission: draft } })).json();
        priorRuns.push(run_id);
    }
    await request.post('/api/preview', { data: { input: '4 L P3' } });
    await request.post('/api/preview', { data: { input: '3 L P1' } });
    await page.goto('/');
    const source = page.getByTestId('runner').nth(2);
    const target = page.getByTestId('runner').nth(3);
    await expect(source.locator('.draft-team')).toBeVisible();
    await source.getByRole('button', { name: 'A1', exact: true }).click();
    const denied = page.waitForResponse(r => r.url().endsWith('/api/drafts/assign'));
    await source.getByRole('combobox', { name: 'Команда бланка команды 3' }).selectOption('4');
    expect((await denied).status()).toBe(409);
    await expect(source.getByRole('button', { name: 'A1', exact: true })).toHaveAttribute('aria-pressed', 'true');
    const occupied = await (await request.get('/api/state')).json();
    const targetDraft = occupied.teams[3].draft;
    await request.post('/api/drafts/assign', { data: { draft_id: targetDraft.id, team: 6 } });
    await expect(target.locator('.draft-team')).toBeHidden();
    let release!: () => void, received!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    const held = new Promise<void>(resolve => { received = resolve; });
    await page.route('**/api/drafts/assign', async route => {
        received();
        await gate;
        await route.continue();
    });
    try {
        await source.getByRole('combobox', { name: 'Команда бланка команды 3' }).selectOption('4');
        await held;
        await expect(source.getByRole('button', { name: 'Старт', exact: true })).toBeDisabled();
        await expect(source.getByRole('combobox', { name: 'Команда бланка команды 3' })).toBeDisabled();
        await expect(source.getByRole('button', { name: 'A1', exact: true })).toBeDisabled();
    } finally { release(); }
    await expect(target.getByRole('button', { name: 'A1', exact: true })).toHaveAttribute('aria-pressed', 'true');
    const after = await (await request.get('/api/state')).json();
    expect(after.teams[2].run.id).toBe(priorRuns[0]);
    expect(after.teams[3].run.id).toBe(priorRuns[1]);
});

test('cancellation stays busy until the worker is ready, then preparation can restart immediately', async ({ page, request }) => {
    await request.post('/api/display', { data: { view: 'teams', game: 'bats', focus_team: null } });
    const before = await (await request.get('/api/state')).json();
    await page.goto('/');
    await page.locator('.map-tools > summary').click();
    const prepare = page.getByRole('button', { name: 'Подготовить карты', exact: true });
    await prepare.click();
    await expect.poll(async () => (await (await request.get('/api/settings/maps/prepare')).json()).job.status).toBe('running');
    let release!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    await page.route('**/api/settings/maps/prepare', async route => {
        if (route.request().method() === 'GET') await gate;
        await route.continue();
    });
    try {
        const cancelled = page.waitForResponse(r => r.url().endsWith('/api/settings/maps/cancel'));
        await page.getByRole('button', { name: 'Отменить подготовку', exact: true }).click();
        expect((await (await cancelled).json()).job.status).toBe('cancelling');
        await expect(page.locator('.map-job')).toHaveAttribute('data-status', 'cancelling');
        await expect(prepare).toBeDisabled();
        await expect(page.getByRole('button', { name: 'Отменить подготовку', exact: true })).toBeDisabled();
    } finally { release(); }
    await expect(page.locator('.map-job')).toHaveAttribute('data-status', 'cancelled');
    await expect(prepare).toBeEnabled();
    const restarted = page.waitForResponse(r => r.url().endsWith('/api/settings/maps/prepare') && r.request().method() === 'POST');
    await prepare.click();
    expect((await restarted).status()).toBe(202);
    const after = await (await request.get('/api/state')).json();
    expect(after.settings.courses).toEqual(before.settings.courses);
    expect(after.teams.map((team: { run: unknown }) => team.run)).toEqual(before.teams.map((team: { run: unknown }) => team.run));
    await request.post('/api/settings/maps/cancel', { data: {} });
    await expect.poll(async () => (await (await request.get('/api/settings/maps/prepare')).json()).job.status).toBe('cancelled');
});

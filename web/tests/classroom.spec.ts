import { expect, test } from '@playwright/test';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
test('a teacher sees six team runners at once', async ({ page }) => {
    await page.goto('/');
    const runners = page.getByTestId('runner');
    await expect(runners).toHaveCount(6);
    await expect(page.getByRole('heading', { name: 'Команда 1', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Команда 6', exact: true })).toBeVisible();
    for (const runner of await runners.all()) {
        const box = await runner.boundingBox();
        expect(box && box.y + box.height).toBeLessThan(900);
    }
});
test('editing one team stays local while polls and game switches happen', async ({ page }) => {
    await page.goto('/');
    const first = page.getByTestId('runner').nth(0);
    const second = page.getByTestId('runner').nth(1);
    await first.getByRole('button', { name: 'C4', exact: true }).click();
    await expect(first.getByRole('button', { name: 'C4', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await page.waitForTimeout(1100);
    await expect(first.getByRole('button', { name: 'C4', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(second.getByRole('button', { name: 'C4', exact: true })).toHaveAttribute('aria-pressed', 'false');
    await page.getByRole('button', { name: 'Летучие мыши', exact: true }).click();
    await expect(first.getByRole('button', { name: 'Редкие', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Жизнь', exact: true }).click();
    await expect(first.getByRole('button', { name: 'C4', exact: true })).toHaveAttribute('aria-pressed', 'true');
});
test('a preview can be edited before one Start runs only its team', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('textbox', { name: 'Быстрый ввод' }).fill('3 L 1 D3 D4 D5');
    await page.getByRole('button', { name: 'Показать', exact: true }).click();
    const third = page.getByTestId('runner').nth(2);
    await expect(third.getByRole('button', { name: 'D3', exact: true })).toHaveAttribute('aria-pressed', 'true');
    const before = await (await page.request.get('/api/state')).json();
    expect(before.teams[2].run).toBeNull();
    await third.getByRole('button', { name: 'D3', exact: true }).click();
    await third.getByRole('button', { name: 'D3', exact: true }).click();
    await third.getByRole('button', { name: 'Старт', exact: false }).click();
    await expect(third.locator('[data-metric="pulse"]')).toHaveText('2');
    const after = await (await page.request.get('/api/state')).json();
    expect(after.teams.filter((team: {
        run: unknown;
    }) => team.run !== null).map((team: {
        team: number;
    }) => team.team)).toEqual([3]);
});
test('Life demos advance annotated steps without using an attempt', async ({ page }) => {
    await page.goto('/');
    const before = await (await page.request.get('/api/state')).json();
    await page.getByRole('button', { name: 'Показ', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Образцы «Жизни»', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Мигалка', exact: true }).click();
    await expect(page.getByTestId('demo-caption')).toContainText('Начало');
    await page.getByRole('button', { name: 'Дальше', exact: true }).click();
    await expect(page.getByTestId('demo-caption')).toContainText('соседа');
    await page.getByRole('button', { name: 'Дальше', exact: true }).click();
    await expect(page.getByTestId('demo-step')).toContainText('Шаг 1');
    await expect(page.getByRole('button', { name: 'R-пентамино', exact: true })).toBeHidden();
    await page.getByRole('button', { name: 'Свободная игра', exact: true }).click();
    await expect(page.getByRole('button', { name: 'R-пентамино', exact: true })).toBeVisible();
    const after = await (await page.request.get('/api/state')).json();
    expect(after.teams.map((team: {
        run: {
            id: string;
        } | null;
    }) => team.run?.id)).toEqual(before.teams.map((team: {
        run: {
            id: string;
        } | null;
    }) => team.run?.id));
});
test('bats show three real results and allow selecting a replay', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Летучие мыши', exact: true }).click();
    const fifth = page.getByTestId('runner').nth(4);
    await fifth.getByRole('button', { name: 'Старт', exact: false }).click();
    await expect(fifth.locator('[data-metric="median"]')).toHaveText(/\d+/, { timeout: 15000 });
    await expect(fifth.locator('.repeat-select option')).toHaveCount(3);
    await fifth.getByRole('combobox', { name: 'Повтор команды 5' }).selectOption('0');
    await expect(fifth.locator('.playback-caption')).toContainText('Поколение');
});
test('the bats demo shows real selection and inherited movement plans', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Показ', exact: true }).click();
    await page.getByRole('button', { name: 'Показ мышей', exact: false }).click();
    await expect(page.getByTestId('demo-caption')).toContainText('Первые', { timeout: 15000 });
    await page.getByRole('button', { name: 'Дальше', exact: true }).click();
    await expect(page.getByTestId('demo-caption')).toContainText('родителей');
    await page.getByRole('button', { name: 'Дальше', exact: true }).click();
    await expect(page.getByTestId('breeding-example')).toBeVisible();
    await expect(page.getByTestId('demo-caption')).toContainText('новый план');
});
test('the phone page offers native photo capture and Mac-side confirmation', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/capture');
    await expect(page.getByRole('heading', { name: 'Снимите весь бланк', exact: true })).toBeVisible();
    await expect(page.locator('input[type="file"]')).toHaveAttribute('accept', 'image/*');
    await expect(page.locator('input[type="file"]')).toHaveAttribute('capture', 'environment');
    await expect(page.getByText('Проверка и «Старт» — на компьютере.', { exact: true })).toBeVisible();
    await expect(page.getByTestId('runner')).toHaveCount(0);
});
const scanFixture = process.env.DB2_SCAN_IMAGE || resolve('../tests/fixtures/life-glider.png');
test('a phone photo appears in the right Mac runner without starting it', async ({ page, context }) => {
    test.skip(!existsSync(scanFixture), 'Scanner synthetic fixture is not present in this checkout.');
    const desktop = await context.newPage();
    await desktop.goto('/');
    await page.goto('/capture');
    await page.locator('input[type="file"]').setInputFiles(scanFixture);
    await expect(page.getByRole('status')).toContainText('Готово', { timeout: 20000 });
    const third = desktop.getByTestId('runner').nth(2);
    await expect(third.getByRole('button', { name: 'C4', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(third.getByRole('combobox', { name: 'Попытка команды 3' })).toHaveValue('2');
    const state = await (await page.request.get('/api/state')).json();
    expect(state.teams[2].draft.source).toBe('scan');
    expect(state.teams[2].run?.attempt || null).not.toBe(2);
});
test('a teacher can import a local photo and explicitly assign an uncertain team', async ({ page }) => {
    const ambiguous = process.env.DB2_AMBIGUOUS_IMAGE || resolve('../tests/fixtures/multiple-team.png');
    test.skip(!existsSync(ambiguous), 'Scanner ambiguous fixture is not present in this checkout.');
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Загрузить бланк', exact: true })).toBeVisible();
    await page.locator('#desktop-photo').setInputFiles(ambiguous);
    await expect(page.locator('.unassigned-entry')).toHaveCount(1, { timeout: 20000 });
    await page.getByRole('combobox', { name: 'Команда для бланка' }).selectOption('6');
    await page.getByRole('button', { name: 'Передать', exact: true }).click();
    await expect(page.getByTestId('runner').nth(5).locator('.status-pill')).toContainText('Бланк готов');
});
test('a pending new sheet stays editable when the page restores an older result', async ({ page }) => {
    const preview = await (await page.request.post('/api/preview', { data: { session: 'Пи1', input: '2 L 1 P3' } })).json();
    const started = await (await page.request.post('/api/run', { data: { session: 'Пи1', draft_id: preview.draft.id, submission: { team: 2, game: 'life', attempt: 1, cells: preview.draft.cells, mutation: null, selection: null } } })).json();
    await expect.poll(async () => (await (await page.request.get(`/api/runs/${started.run_id}`)).json()).status).toBe('complete');
    await page.request.post('/api/preview', { data: { session: 'Пи1', input: '2 L 2 P6' } });
    await page.goto('/');
    await page.waitForTimeout(800);
    const second = page.getByTestId('runner').nth(1);
    await expect(second.getByRole('button', { name: 'C4', exact: true })).toBeVisible();
    await expect(second.getByRole('button', { name: 'C4', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(second.getByRole('button', { name: 'Старт', exact: false })).toBeVisible();
});
test('restoring a result never overrides the selected game or local edits', async ({ page }) => {
    const preview = await (await page.request.post('/api/preview', { data: { session: 'Пи1', input: '1 E 1 2 2' } })).json();
    const started = await (await page.request.post('/api/run', { data: { session: 'Пи1', draft_id: preview.draft.id, submission: { team: 1, game: 'bats', attempt: 1, cells: [], mutation: 2, selection: 2 } } })).json();
    await expect.poll(async () => (await (await page.request.get(`/api/runs/${started.run_id}`)).json()).status).toBe('complete');
    await page.goto('/');
    await page.waitForTimeout(800);
    const first = page.getByTestId('runner').first();
    await expect(first.getByRole('button', { name: 'C4', exact: true })).toBeVisible();
    await first.getByRole('button', { name: 'C4', exact: true }).click();
    await page.getByRole('button', { name: 'Летучие мыши', exact: true }).click();
    await expect(first.locator('[data-metric="median"]')).toBeVisible();
    await page.getByRole('button', { name: 'Жизнь', exact: true }).click();
    await expect(first.getByRole('button', { name: 'C4', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('a pending draft can move to another team without starting either runner', async ({ page }) => {
    await page.request.post('/api/preview', { data: { session: 'Пи1', input: '4 L 1 P3' } });
    const before = await (await page.request.get('/api/state')).json();
    await page.goto('/');
    const fourth = page.getByTestId('runner').nth(3);
    await expect(fourth.getByRole('button', { name: 'D3', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await fourth.getByRole('combobox', { name: 'Команда бланка команды 4' }).selectOption('1');
    const first = page.getByTestId('runner').first();
    await expect(first.getByRole('button', { name: 'D3', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(fourth.getByRole('button', { name: 'D3', exact: true })).toHaveAttribute('aria-pressed', 'false');
    const after = await (await page.request.get('/api/state')).json();
    expect(after.teams.map((team: { run: { id: string } | null }) => team.run?.id)).toEqual(before.teams.map((team: { run: { id: string } | null }) => team.run?.id));
});

test('a delayed real state snapshot cannot replace a new preview or erase its edits', async ({ page }) => {
    await page.request.post('/api/preview', { data: { session: 'Пи1', input: '6 L 3 P6' } });
    await page.goto('/');
    const sixth = page.getByTestId('runner').nth(5);
    await expect(sixth.getByRole('button', { name: 'C4', exact: true })).toHaveAttribute('aria-pressed', 'true');

    let release!: () => void;
    let captured!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    const capturedState = new Promise<void>(resolve => { captured = resolve; });
    let held = false;
    await page.route('**/api/state?*', async route => {
        if (held) { await route.continue(); return; }
        held = true;
        const response = await route.fetch(); // Fetch the real backend; only delay delivery.
        captured();
        await gate;
        await route.fulfill({ response });
    });
    try {
        await capturedState;
        await page.getByRole('textbox', { name: 'Быстрый ввод' }).fill('6 L 3 D3 D4 D5');
        await page.getByRole('button', { name: 'Показать', exact: true }).click();
        await expect(sixth.getByRole('button', { name: 'D3', exact: true })).toHaveAttribute('aria-pressed', 'true');
        await sixth.getByRole('button', { name: 'E3', exact: true }).click();
        release();
        await page.waitForTimeout(1100); // Deliver old A, then a fresh B poll.
        await expect(sixth.getByRole('button', { name: 'C4', exact: true })).toHaveAttribute('aria-pressed', 'false');
        await expect(sixth.getByRole('button', { name: 'E3', exact: true })).toHaveAttribute('aria-pressed', 'true');
    } finally {
        release();
    }
});

test('a phone photo over fifteen MiB is rejected locally before upload', async ({ page }) => {
    await page.goto('/capture');
    let uploads = 0;
    page.on('request', request => { if (request.method() === 'POST' && request.url().includes('/api/scans')) uploads++; });
    await page.locator('#photo-file').setInputFiles({ name: 'too-large.png', mimeType: 'image/png', buffer: Buffer.alloc(15 * 1024 * 1024 + 1) });
    await expect(page.locator('.capture-status')).toContainText('не больше 15 МБ');
    expect(uploads).toBe(0);
});

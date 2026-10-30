import { expect, test } from './support/isolated-runtime';
import { resolve } from 'node:path';

test.beforeEach(async ({ request }) => {
    await request.post('/api/display', { data: { view: 'teams', game: 'life', focus_team: null, demo: { kind: 'life', preset: 'P1', stage: 0, motion: false, playing: false, loop: true } } });
});

test('a pending sheet can switch games in either direction and Start confirms the active editor', async ({ page }) => {
    await page.goto('/');
    const third = page.getByTestId('runner').nth(2);
    await page.getByRole('textbox', { name: 'Быстрый ввод' }).fill('3 L P6');
    await page.getByRole('button', { name: 'Показать', exact: true }).click();
    await expect(third.getByRole('button', { name: 'C4', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'Летучие мыши', exact: true }).click();
    await expect(third.getByRole('button', { name: 'Старт', exact: true })).toBeEnabled();
    let response = page.waitForResponse(response => response.url().endsWith('/api/run') && response.request().method() === 'POST');
    await third.getByRole('button', { name: 'Старт', exact: true }).click();
    expect((await response).status()).toBe(202);
    await expect(third.getByRole('button', { name: 'Результат', exact: true })).toBeVisible();
    await page.getByRole('textbox', { name: 'Быстрый ввод' }).fill('3 E 1 1');
    await page.getByRole('button', { name: 'Показать', exact: true }).click();
    await page.getByRole('button', { name: 'Жизнь', exact: true }).click();
    await third.getByRole('combobox', { name: 'Паттерн команды 3' }).selectOption('P3');
    response = page.waitForResponse(response => response.url().endsWith('/api/run') && response.request().method() === 'POST');
    await third.getByRole('button', { name: 'Старт', exact: true }).click();
    expect((await response).status()).toBe(202);
    await expect(third.getByRole('button', { name: 'Результат', exact: true })).toBeVisible();
});

for (const fixture of ['bats-missing.png', 'bats-conflicting.png']) test(`uncertain scanned bats choices stay unresolved until the teacher explicitly corrects both (${fixture})`, async ({ page }) => {
    await page.goto('/');
    await page.locator('#desktop-photo').setInputFiles(resolve('../tests/fixtures', fixture));
    const fourth = page.getByTestId('runner').nth(3);
    await expect(fourth.locator('.runner-warning')).toContainText('Выберите', { timeout: 20000 });
    await expect(fourth.locator('.choice-button[aria-pressed="true"]')).toHaveCount(0);
    await expect(fourth.getByRole('button', { name: 'Старт', exact: true })).toBeDisabled();
    await fourth.getByRole('group', { name: 'Изменения', exact: true }).getByRole('button').nth(1).click();
    await expect(fourth.getByRole('button', { name: 'Старт', exact: true })).toBeDisabled();
    await fourth.getByRole('group', { name: 'Родители', exact: true }).getByRole('button').nth(1).click();
    await expect(fourth.getByRole('button', { name: 'Старт', exact: true })).toBeDisabled();
    await fourth.getByRole('group', { name: 'Эхо', exact: true }).getByRole('button').nth(1).click();
    await expect(fourth.getByRole('button', { name: 'Старт', exact: true })).toBeDisabled();
    await fourth.getByRole('group', { name: 'Темп', exact: true }).getByRole('button').nth(1).click();
    await expect(fourth.getByRole('button', { name: 'Старт', exact: true })).toBeEnabled();
    await fourth.getByRole('button', { name: 'Старт', exact: true }).click();
    await expect(fourth.getByRole('button', { name: 'Результат', exact: true })).toBeVisible();
});

test('bats stay finite after an endless Life selection and show results on teacher and wall', async ({ page, context, request }) => {
    await request.post('/api/preview', { data: { input: '1 L P1' } });
    await page.goto('/');
    const first = page.getByTestId('runner').first();
    await first.getByRole('combobox', { name: 'Режим Жизни команды 1' }).selectOption('endless');
    await page.getByRole('button', { name: 'Летучие мыши', exact: true }).click();
    await expect(first.getByRole('button', { name: 'Старт', exact: true })).toBeEnabled();
    const started = page.waitForResponse(response => response.url().endsWith('/api/run') && response.request().method() === 'POST');
    await first.getByRole('button', { name: 'Старт', exact: true }).click();
    const { run_id: id } = await (await started).json();
    await expect.poll(async () => (await (await request.get(`/api/runs/${id}`)).json()).status).toBe('complete');
    const run = await (await request.get(`/api/runs/${id}`)).json();
    expect(run.submission.life_mode).toBe('finite');
    await expect(first.getByRole('button', { name: 'Результат', exact: true })).toBeVisible();
    await expect(first.getByRole('button', { name: 'Стоп', exact: true })).toBeHidden();
    await first.getByRole('button', { name: 'Результат', exact: true }).click();
    await expect(first.locator('[data-metric="median"]')).toBeVisible();
    const wall = await context.newPage();
    await wall.goto('/wall');
    await expect(wall.getByTestId('wall-pane').first().locator('[data-metric="median"]')).toBeVisible();
});

test('a late real pattern catalogue cannot replace the projected bats demonstration', async ({ page, request }) => {
    let catalogueReceived!: () => void;
    const catalogue = new Promise<void>(resolve => { catalogueReceived = resolve; });
    await page.route('**/api/presets', async route => {
        const response = await route.fetch();
        await new Promise(resolve => setTimeout(resolve, 1600));
        await route.fulfill({ response });
        catalogueReceived();
    });
    await request.post('/api/display', { data: { view: 'demo', demo: { kind: 'bats', stage: 0, motion: false, playing: false } } });
    await page.goto('/wall');
    await catalogue;
    let consecutiveBatsFrames = 0;
    await expect.poll(async () => {
        const name = await page.locator('.demo-pattern-name').textContent();
        consecutiveBatsFrames = name?.includes('Летучие мыши') ? consecutiveBatsFrames + 1 : 0;
        return consecutiveBatsFrames;
    }, { intervals: [200], timeout: 3500 }).toBeGreaterThanOrEqual(5);
    await expect(page.getByTestId('demo-caption')).toHaveText('Первые полёты');
});

test('a real resource-limit pause explains itself on teacher and wall and clears after reset', async ({ page, context, request }) => {
    test.setTimeout(60000);
    const cells: number[][] = [];
    for (let index = 0; index < 4000; index++) {
        for (const [x, y] of [[3, 2], [4, 2], [2, 3], [3, 3], [3, 4]]) {
            cells.push([index % 100 * 64 + x, Math.floor(index / 100) * 64 + y]);
        }
    }
    const submission = { team: 1, game: 'life', life_mode: 'endless', cells };
    const { draft } = await (await request.post('/api/preview', { data: { submission } })).json();
    const { run_id: id } = await (await request.post('/api/run', { data: { draft_id: draft.id, submission } })).json();
    await request.post(`/api/runs/${id}/control`, { data: { action: 'speed', speed: 8 } });
    await expect.poll(async () => (await (await request.get(`/api/runs/${id}`)).json()).error?.code, { timeout: 20000, intervals: [100] }).toBe('life_resource_limit');
    const paused = await (await request.get(`/api/runs/${id}`)).json();
    expect(paused.playback.paused).toBe(true);
    expect(paused.result.population).toBe(100000);
    await page.goto('/');
    const first = page.getByTestId('runner').first();
    await expect(first.locator('.runner-warning')).toContainText('Слишком много клеток');
    const wall = await context.newPage();
    await wall.goto('/wall');
    const projected = wall.getByTestId('wall-pane').first();
    await expect(projected.locator('.scene-status')).toContainText('Слишком много клеток');
    await request.post(`/api/runs/${id}/control`, { data: { action: 'reset' } });
    await request.post(`/api/runs/${id}/control`, { data: { action: 'pause' } });
    await expect(first.locator('.runner-warning')).toBeHidden();
    await expect(projected.locator('.scene-status')).not.toContainText('Слишком много клеток');
    await request.post(`/api/runs/${id}/control`, { data: { action: 'stop' } });
});

test('Life demo cells and transition highlights remain above readable captions at different viewport sizes', async ({ page, request }) => {
    for (const viewport of [{ width: 1440, height: 900 }, { width: 900, height: 600 }, { width: 390, height: 844 }]) {
        await page.setViewportSize(viewport);
        for (const [id, name] of [['P9', 'Пульсар'], ['P13', 'Глайдерная пушка']]) {
            await request.post('/api/display', { data: { view: 'demo', demo: { kind: 'life', preset: id, stage: 1, motion: false, playing: false } } });
            await page.goto('/wall');
            await expect(page.locator('.demo-pattern-name')).toHaveText(name);
            await expect.poll(async () => page.locator('.demo-main').evaluate(main => {
                const canvas = main.querySelector('canvas')!;
                const image = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
                let bottom = -1, painted = 0;
                for (let y = 0; y < image.height; y++) {
                    for (let x = 0; x < image.width; x++) {
                        const offset = (y * image.width + x) * 4;
                        if (image.data[offset] > 130 && image.data[offset + 1] > 120 && image.data[offset + 2] < 200) {
                            painted++;
                            bottom = y;
                        }
                    }
                }
                if (painted < 100) return Infinity;
                const board = canvas.getBoundingClientRect();
                const caption = main.querySelector('.demo-explanation')!.getBoundingClientRect();
                return board.top + (bottom + 1) / image.height * board.height - caption.top;
            })).toBeLessThanOrEqual(0);
            const caption = await page.locator('.demo-explanation').boundingBox();
            expect(caption!.x).toBeGreaterThanOrEqual(0);
            expect(caption!.x + caption!.width).toBeLessThanOrEqual(viewport.width + 1);
            expect(caption!.y + caption!.height).toBeLessThanOrEqual(viewport.height + 1);
        }
    }
});

test('fast Life motion keeps a stable caption area instead of restoring transition overlays', async ({ page, request }) => {
    await request.post('/api/display', { data: { view: 'demo', demo: { kind: 'life', preset: 'P9', stage: 1, motion: true, playing: true, loop: true } } });
    await page.goto('/wall');
    await expect(page.getByTestId('demo-caption')).toHaveText('Смотрим движение');
    const heights = await page.locator('.demo-board').evaluate(board => new Promise<number[]>(resolve => {
        const values: number[] = [];
        function sample() {
            values.push(board.clientHeight);
            if (values.length < 60) requestAnimationFrame(sample);
            else resolve(values);
        }
        requestAnimationFrame(sample);
    }));
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(1);
    await expect(page.locator('.demo-legend')).toBeHidden();
});

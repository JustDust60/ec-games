import { expect, test } from './support/isolated-runtime';
import { resolve } from 'node:path';

test.beforeEach(async ({ request }) => {
    await request.post('/api/display', { data: { view: 'teams', game: 'life', focus_team: null, demo: { kind: 'life', preset: 'P1', stage: 0, motion: false, playing: false, loop: true } } });
});

test('free Life paints beyond the paper and keeps a travelling pattern readable with camera controls', async ({ page, context }) => {
    await page.request.post('/api/preview', { data: { input: '2 L P6' } });
    await page.goto('/');
    const second = page.getByTestId('runner').nth(1);
    await page.waitForTimeout(500);
    if (await second.getByRole('button', { name: 'Изменить', exact: true }).isVisible()) await second.getByRole('button', { name: 'Изменить', exact: true }).click();
    await second.getByRole('combobox', { name: 'Режим Жизни команды 2' }).selectOption('endless');
    await second.getByRole('combobox', { name: 'Паттерн команды 2' }).selectOption('P6');
    const editor = second.locator('canvas');
    const box = await editor.boundingBox();
    await editor.click({ position: { x: 12, y: box!.height / 2 } });
    await expect(second.locator('.cell-count')).toHaveText('6');
    await second.getByRole('button', { name: 'Старт', exact: true }).click();
    await second.getByRole('combobox', { name: 'Скорость команды 2' }).selectOption('8');
    const state = await (await page.request.get('/api/state')).json();
    const runId = state.teams[1].run.id;
    const run = await (await page.request.get(`/api/runs/${runId}`)).json();
    expect(run.submission.cells.some(([x,y]:number[])=>x<0||y<0||x>7||y>7)).toBe(true);
    const wall = await context.newPage();
    await wall.goto('/wall');
    const projected = wall.getByTestId('wall-pane').nth(1);
    await expect.poll(async()=>Number((await projected.locator('.scene-status').textContent())?.match(/Шаг (\d+)/)?.[1]||0)).toBeGreaterThan(160);
    await second.getByRole('button', { name: 'Пауза', exact: true }).click();
    await wall.waitForTimeout(500);
    const canvas = projected.locator('canvas');
    const paintedCells = () => canvas.evaluate(node => {
        const canvas = node as HTMLCanvasElement;
        const image = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
        const mask = new Uint8Array(canvas.width * canvas.height);
        for (let index = 0; index < mask.length; index++) {
            const offset = index * 4;
            if (image.data[offset] === 169 && image.data[offset + 1] === 242 && image.data[offset + 2] === 189) mask[index] = 1;
        }
        const ratio = canvas.width / canvas.clientWidth;
        const cells = [];
        for (let index = 0; index < mask.length; index++) {
            if (!mask[index]) continue;
            let left = canvas.width, top = canvas.height, right = 0, bottom = 0;
            const pending = [index];
            mask[index] = 0;
            while (pending.length) {
                const pixel = pending.pop()!, x = pixel % canvas.width, y = Math.floor(pixel / canvas.width);
                left = Math.min(left, x); top = Math.min(top, y); right = Math.max(right, x); bottom = Math.max(bottom, y);
                for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
                    const next = ny * canvas.width + nx;
                    if (nx >= 0 && nx < canvas.width && ny >= 0 && ny < canvas.height && mask[next]) {
                        mask[next] = 0; pending.push(next);
                    }
                }
            }
            cells.push({ left: left / ratio, top: top / ratio, width: (right - left + 1) / ratio, height: (bottom - top + 1) / ratio });
        }
        return cells;
    });
    // A travelling glider may be partly visible before the camera follows it.
    // Fit and zoom establish a measurable scale; panning every cell off-screen
    // must recover the five-cell glider at that same user-selected scale.
    await expect(projected.locator('.scene-status')).toContainText('Клеток 5');
    await projected.getByRole('button', { name: 'Вместить', exact: true }).click();
    await expect.poll(async () => (await paintedCells()).length).toBe(5);
    const fitted = await paintedCells();
    const fittedWidth = Math.min(...fitted.map(cell => cell.width));
    expect(fittedWidth).toBeGreaterThanOrEqual(24);
    await canvas.hover();
    await wall.mouse.wheel(0, -200);
    await expect.poll(async () => Math.min(...(await paintedCells()).map(cell => cell.width))).toBeGreaterThan(fittedWidth + 8);
    const zoomed = await paintedCells();
    expect(zoomed).toHaveLength(5);
    const zoomedWidth = Math.min(...zoomed.map(cell => cell.width));
    const wallBox = (await canvas.boundingBox())!;
    const zoomedCenter = zoomed.reduce((sum, cell) => sum + cell.left + cell.width / 2, 0) / zoomed.length;
    await wall.mouse.move(wallBox.x + 30, wallBox.y + wallBox.height / 2);
    await wall.mouse.down();
    await wall.mouse.move(wallBox.x + 90, wallBox.y + wallBox.height / 2);
    await wall.mouse.up();
    const panned = await paintedCells();
    expect(panned).toHaveLength(5);
    expect(panned.reduce((sum, cell) => sum + cell.left + cell.width / 2, 0) / panned.length - zoomedCenter).toBeGreaterThan(50);
    await wall.mouse.move(wallBox.x + 30, wallBox.y + wallBox.height / 2);
    await wall.mouse.down();
    await wall.mouse.move(wallBox.x + wallBox.width + 160, wallBox.y + wallBox.height / 2);
    await wall.mouse.up();
    await expect.poll(async () => (await paintedCells()).length).toBe(5);
    const followed = await paintedCells();
    expect(Math.abs(Math.min(...followed.map(cell => cell.width)) - zoomedWidth)).toBeLessThanOrEqual(1);
    for (const cell of followed) {
        expect(cell.left).toBeGreaterThan(0);
        expect(cell.top).toBeGreaterThan(0);
        expect(cell.left + cell.width).toBeLessThan(wallBox.width);
        expect(cell.top + cell.height).toBeLessThan(wallBox.height);
    }
    const centerX = followed.reduce((sum, cell) => sum + cell.left + cell.width / 2, 0) / followed.length;
    const centerY = followed.reduce((sum, cell) => sum + cell.top + cell.height / 2, 0) / followed.length;
    expect(Math.abs(centerX - wallBox.width / 2)).toBeLessThan(wallBox.width * .15);
    expect(Math.abs(centerY - wallBox.height / 2)).toBeLessThan(wallBox.height * .15);
    await second.getByRole('button', { name: 'Стоп', exact: true }).click();
});

test('stable blocks never claim a longer period after switching from a later demo stage', async ({ page, request }) => {
    await request.post('/api/display', { data: { view: 'demo', demo: { kind: 'life', preset: 'P1', stage: 4, motion: false, playing: false, loop: true } } });
    await page.goto('/demo');
    await expect(page.getByTestId('demo-step')).toHaveText('Шаг 1');
    await expect(page.locator('.demo-description')).toContainText('Ничего не изменилось');
    await expect(page.locator('.demo-description')).not.toContainText('через 2');
});

test('bats keep their team castle setup and the genuine demo explains inherited controllers', async ({ page, context }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Летучие мыши', exact: true }).click();
    const before = await (await page.request.get('/api/state')).json();
    await page.getByRole('button', { name: 'Новые старты', exact: true }).click();
    await expect.poll(async () => (await (await page.request.get('/api/state')).json()).settings.seeds).not.toEqual(before.settings.seeds);
    await expect(page.getByRole('button', { name: 'Новые старты', exact: true })).toBeEnabled();
    const after = await (await page.request.get('/api/state')).json();
    expect(after.settings.seeds).not.toEqual(before.settings.seeds);
    const sixth = page.getByTestId('runner').nth(5);
    if (await sixth.getByRole('button', { name: 'Изменить', exact: true }).isVisible()) await sixth.getByRole('button', { name: 'Изменить', exact: true }).click();
    await expect(sixth.getByRole('button', { name: 'Старт', exact: true })).toBeEnabled();
    await sixth.getByRole('button', { name: 'Старт', exact: true }).click();
    await expect(sixth.getByRole('button', { name: 'Результат', exact: true })).toBeVisible();
    await sixth.getByRole('button', { name: 'Результат', exact: true }).click();
    await expect(sixth.locator('[data-metric="median"]')).toHaveText(/\d+/);
    const wall = await context.newPage();
    await wall.goto('/wall');
    await expect(wall.getByTestId('wall-pane').nth(5).locator('[data-metric="median"]')).toHaveText(/\d+/);
    const teachingRun = page.waitForResponse(response => response.url().endsWith('/api/demos/bats') && response.request().method() === 'POST');
    await page.getByRole('button', { name: 'Показ', exact: true }).click();
    await page.getByRole('button', { name: 'Показ мышей', exact: true }).click();
    const { run_id: teachingId } = await (await teachingRun).json();
    await expect.poll(async () => (await (await page.request.get(`/api/runs/${teachingId}`)).json()).status).toBe('complete');
    const teaching = await (await page.request.get(`/api/runs/${teachingId}`)).json();
    expect(teaching.result.median_arrivals).toBeGreaterThan(0);
    await expect(page.getByTestId('demo-caption')).toContainText('Первые', { timeout: 15000 });
    await page.getByRole('button', { name: 'Дальше', exact: true }).click();
    await expect(wall.getByTestId('demo-caption')).toContainText('родителей');
    await page.getByRole('button', { name: 'Дальше', exact: true }).click();
    await expect(page.getByTestId('breeding-example')).toBeVisible();
    await expect(wall.getByTestId('breeding-example')).toBeVisible();
    await page.getByRole('button', { name: 'Дальше', exact: true }).click();
    await page.getByRole('button', { name: 'Дальше', exact: true }).click();
    await expect(wall.getByTestId('demo-caption')).toHaveText('Путь найден');
    await expect(wall.locator('.demo-description')).toContainText(`у выхода ${teaching.result.median_arrivals} из ${teaching.result.budgets.population} мышей`);
});

test('teacher controls are separate from a viewport-filling expandable projection wall', async ({ page, context }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Экран команд', exact: true })).toBeVisible();
    await expect(page.getByText('Попытка', { exact: false })).toHaveCount(0);
    const wall = await context.newPage();
    await wall.goto('/wall');
    await expect(wall.getByTestId('wall-pane')).toHaveCount(6);
    const canvases = wall.getByTestId('wall-pane').locator('canvas');
    let area = 0;
    for (const canvas of await canvases.all()) {
        const box = await canvas.boundingBox();
        expect(box).not.toBeNull();
        area += box!.width * box!.height;
    }
    expect(area / (1440 * 900)).toBeGreaterThan(.95);
    await wall.getByRole('button', { name: 'Развернуть команду 2', exact: true }).click();
    await expect(wall.getByTestId('wall-pane').nth(1)).toHaveClass(/focused/);
    const focused = await wall.getByTestId('wall-pane').nth(1).boundingBox();
    expect(focused!.width).toBeGreaterThan(1400);
    await wall.getByRole('button', { name: 'Все 6', exact: true }).click();
    await expect(wall.getByTestId('wall-pane').nth(1)).not.toHaveClass(/focused/);
});

test('all advanced patterns are obvious and fast demo motion is shared with the wall', async ({ page, context }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Показ', exact: true }).click();
    const cards = page.getByRole('button').filter({ has: page.locator('.mini-pattern') });
    await expect(cards).toHaveCount(13);
    await page.getByRole('button', { name: 'Пульсар', exact: true }).click();
    await expect(page.getByTestId('demo-caption')).toHaveText('Начало');
    await page.getByRole('button', { name: 'Дальше', exact: true }).click();
    await expect(page.getByTestId('demo-caption')).toContainText('соседа');
    const wall = await context.newPage();
    await wall.goto('/wall');
    await expect(wall.getByTestId('demo-caption')).toContainText('соседа');
    await page.getByRole('button', { name: 'Повторять', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Повторять', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(wall.getByTestId('demo-caption')).toHaveText('Смотрим движение');
    await expect.poll(async () => Number((await wall.getByTestId('demo-step').textContent())?.match(/Шаг (\d+)/)?.[1] || 0)).toBeGreaterThan(4);
    await page.getByRole('button', { name: 'Дальше', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Повторять', exact: true })).toHaveAttribute('aria-pressed', 'false');
    await page.getByRole('button', { name: 'Глайдерная пушка', exact: true }).click();
    await expect(page.locator('.demo-pattern-name')).toContainText('пушка');
    await expect(wall.locator('.demo-pattern-name')).toContainText('пушка');
    await page.getByRole('button', { name: 'Жизнь', exact: true }).click();
    await expect(wall.getByTestId('wall-pane').first()).toBeVisible();
    await expect(wall.locator('.demo-view')).toBeHidden();
});

test('the wall can redistribute space with a divider and restore focus without changing runs', async ({ page }) => {
    await page.goto('/wall');
    const first = page.getByTestId('wall-pane').first();
    const before = await first.boundingBox();
    const divider = page.getByRole('separator', { name: 'Ширина экранов 1' });
    const handle = await divider.boundingBox();
    await page.mouse.move(handle!.x + handle!.width / 2, 250);
    await page.mouse.down();
    await page.mouse.move(620, 250);
    await page.mouse.up();
    const enlarged = await first.boundingBox();
    expect(enlarged!.width - before!.width).toBeGreaterThan(100);
    await first.getByRole('button', { name: 'Развернуть команду 1', exact: true }).click();
    await page.getByRole('button', { name: 'Все 6', exact: true }).click();
    expect((await first.boundingBox())!.width).toBeCloseTo(enlarged!.width, 0);
});

test('a native phone photo reaches the teacher preview without attempts or automatic start', async ({ page, context }) => {
    const desktop = await context.newPage();
    await desktop.goto('/');
    const before = await (await page.request.get('/api/state')).json();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/capture');
    await expect(page.locator('input[type="file"]')).toHaveAttribute('accept', 'image/*');
    await expect(page.locator('input[type="file"]')).toHaveAttribute('capture', 'environment');
    await expect(page.getByRole('combobox', { name: 'Группа' })).toHaveCount(0);
    await page.locator('#photo-file').setInputFiles(resolve('../tests/fixtures/life-glider.png'));
    await expect(page.getByRole('status')).toContainText('Готово', { timeout: 20000 });
    const third = desktop.getByTestId('runner').nth(2);
    await expect(third.getByRole('button', { name: 'C4', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(third.getByRole('button', { name: 'Старт', exact: true })).toBeVisible();
    const after = await (await page.request.get('/api/state')).json();
    expect(after.teams[2].run?.id).toBe(before.teams[2].run?.id);
    expect(after.teams[2].draft).not.toHaveProperty('attempt');
    expect(after.teams[2].draft).not.toHaveProperty('session');
});

test('paper limits stay finite while free Life continues past step forty and accepts large patterns', async ({ page, context }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Жизнь', exact: true }).click();
    const first = page.getByTestId('runner').first();
    await page.waitForTimeout(500);
    if (await first.getByRole('button', { name: 'Изменить', exact: true }).isVisible()) await first.getByRole('button', { name: 'Изменить', exact: true }).click();
    await first.getByRole('combobox', { name: 'Режим Жизни команды 1' }).selectOption('finite');
    await first.getByRole('button', { name: 'Очистить', exact: true }).click();
    for (const cell of ['A1','A2','A3','A4','A5','A6','A7','A8','B1','B2','B3','B4','B5']) await first.getByRole('button', { name: cell, exact: true }).click();
    await expect(first.getByRole('button', { name: 'Старт', exact: true })).toBeDisabled();
    await first.getByRole('combobox', { name: 'Режим Жизни команды 1' }).selectOption('endless');
    await first.getByRole('combobox', { name: 'Паттерн команды 1' }).selectOption('P13');
    await expect(first.locator('.cell-count')).toHaveText('36');
    const wall = await context.newPage();
    await wall.goto('/wall');
    await first.getByRole('button', { name: 'Старт', exact: true }).click();
    await first.getByRole('combobox', { name: 'Скорость команды 1' }).selectOption('4');
    const projected = wall.getByTestId('wall-pane').first();
    await expect.poll(async () => {
        const text = await projected.locator('.scene-status').textContent();
        return Number(text?.match(/Шаг (\d+)/)?.[1] || 0);
    }).toBeGreaterThan(40);
    await expect(projected.locator('.run-metrics')).toBeHidden();
    await first.getByRole('button', { name: 'Пауза', exact: true }).click();
    await wall.waitForTimeout(600);
    const frozen = await projected.locator('.scene-status').textContent();
    await wall.waitForTimeout(650);
    await expect(projected.locator('.scene-status')).toHaveText(frozen!);
    await first.getByRole('button', { name: 'Стоп', exact: true }).click();
});

test('one teacher Start drives the wall, shares pause, and reveals scores only at playback end', async ({ page, context }) => {
    await page.goto('/');
    const wall = await context.newPage();
    await wall.goto('/wall');
    await page.getByRole('textbox', { name: 'Быстрый ввод' }).fill('3 L D3 D4 D5');
    await page.getByRole('button', { name: 'Показать', exact: true }).click();
    const third = page.getByTestId('runner').nth(2);
    const projected = wall.getByTestId('wall-pane').nth(2);
    await expect(third.getByRole('button', { name: 'D3', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(third.locator('.run-metrics')).toBeHidden();
    await third.getByRole('button', { name: 'Старт', exact: true }).click();
    await expect(projected.locator('.scene-status')).toContainText('Шаг');
    await expect(projected.locator('.run-metrics')).toBeHidden();
    await third.getByRole('button', { name: 'Пауза', exact: true }).click();
    await expect(third.getByRole('button', { name: 'Продолжить', exact: true })).toBeVisible();
    await wall.waitForTimeout(600);
    const paused = await projected.locator('.scene-status').textContent();
    await wall.waitForTimeout(700);
    await expect(projected.locator('.scene-status')).toHaveText(paused!);
    await third.getByRole('button', { name: 'Продолжить', exact: true }).click();
    await third.getByRole('button', { name: 'Результат', exact: true }).click();
    await expect(projected.locator('[data-metric="pulse"]')).toHaveText('2');
    const font = await projected.locator('[data-metric="pulse"]').evaluate(node => parseFloat(getComputedStyle(node).fontSize));
    expect(font).toBeGreaterThanOrEqual(60);
    await third.getByRole('button', { name: 'Изменить', exact: true }).click();
    await third.getByRole('button', { name: 'Старт', exact: true }).click();
    await expect(projected.locator('.run-metrics')).toBeHidden();
});

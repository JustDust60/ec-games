import { expect, test } from '@playwright/test';

test('classic teaching cards expose every pattern with one shared motion-loop control', async ({ page, context, request }) => {
    await request.post('/api/display', { data: { view: 'demo', demo: { kind: 'life', preset: 'P1', stage: 0, motion: false, playing: false, loop: true } } });
    await page.goto('/demo');
    const cards = page.getByRole('button').filter({ has: page.locator('.mini-pattern') });
    await expect(cards).toHaveCount(13);
    await expect(page.getByRole('heading', { name: 'Паттерны', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Авто', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'В движении', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Пульсар', exact: true }).click();
    await expect(page.locator('.demo-pattern-name')).toHaveText('Пульсар');
    await page.getByRole('button', { name: 'Дальше', exact: true }).click();
    await expect(page.getByTestId('demo-caption')).toContainText('соседа');
    const wall = await context.newPage();
    await wall.goto('/wall');
    await expect(wall.getByTestId('demo-caption')).toContainText('соседа');
    await expect(wall.locator('.demo-side')).toBeHidden();
    const loop = page.getByRole('button', { name: 'Повторять', exact: true });
    await expect(loop).toHaveCount(1);
    await loop.click();
    await expect(loop).toHaveAttribute('aria-pressed', 'true');
    await expect(wall.getByTestId('demo-caption')).toHaveText('Смотрим движение');
    await expect.poll(async () => Number((await wall.getByTestId('demo-step').textContent())?.match(/Шаг (\d+)/)?.[1] || 0)).toBeGreaterThan(4);
    await page.getByRole('button', { name: 'Дальше', exact: true }).click();
    await expect(loop).toHaveAttribute('aria-pressed', 'false');
    await page.getByRole('button', { name: 'Глайдерная пушка', exact: true }).click();
    await expect(wall.locator('.demo-pattern-name')).toHaveText('Глайдерная пушка');
});

test('bats repeat the selected teaching flight at a readable pace without advancing the lesson', async ({ page, request }) => {
    await request.post('/api/display', { data: { view: 'demo', demo: { kind: 'bats', preset: 'P1', stage: 0, motion: false, playing: false, loop: true } } });
    await page.goto('/demo');
    await expect(page.getByTestId('demo-caption')).toHaveText('Первые полёты');
    const loop = page.getByRole('button', { name: 'Повторять', exact: true });
    await loop.click();
    await expect(loop).toHaveAttribute('aria-pressed', 'true');
    const before = await page.locator('.demo-canvas').evaluate(node => (node as HTMLCanvasElement).toDataURL());
    await page.waitForTimeout(2400);
    await expect(page.getByTestId('demo-step')).toHaveText('Поколение 1');
    const later = await page.locator('.demo-canvas').evaluate(node => (node as HTMLCanvasElement).toDataURL());
    expect(later).not.toBe(before);
    const shared = await (await request.get('/api/state')).json();
    expect(shared.display.demo.stage).toBe(0);
    await page.getByRole('button', { name: 'Дальше', exact: true }).click();
    await expect(loop).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByTestId('demo-caption')).toHaveText('Выбираем родителей');
    await page.getByRole('button', { name: 'Дальше', exact: true }).click();
    await expect(page.getByTestId('breeding-example')).toBeVisible();
    await expect(loop).toBeDisabled();
});

test('Space activates a focused loop button while clicker arrows still advance manual explanations', async ({ page, request }) => {
    await request.post('/api/display', { data: { view: 'demo', demo: { kind: 'life', preset: 'P3', stage: 0, motion: false, playing: false, loop: true } } });
    await page.goto('/demo');
    await expect(page.getByTestId('demo-caption')).toHaveText('Начало');
    const loop = page.getByRole('button', { name: 'Повторять', exact: true });
    await loop.focus();
    await loop.press('Space');
    await expect(loop).toHaveAttribute('aria-pressed', 'true');
    await loop.press('Space');
    await expect(loop).toHaveAttribute('aria-pressed', 'false');
    await page.keyboard.press('ArrowRight');
    await expect(page.getByTestId('demo-caption')).toContainText('соседа');
});

test('phone-sized teacher demo keeps captions and manual controls within the viewport', async ({ page, request }) => {
    await request.post('/api/display', { data: { view: 'demo', focus_team: 4, demo: { kind: 'life', preset: 'P9', stage: 1, motion: false, playing: false, loop: true } } });
    await page.setViewportSize({ width: 390, height: 844 });
    async function expectControlsFit(height: number) {
        await expect(page.getByTestId('demo-caption')).toContainText('соседа');
        for (const control of [page.locator('.demo-explanation'), page.getByRole('button', { name: 'Дальше', exact: true }), page.getByRole('button', { name: 'Повторять', exact: true })]) {
            const box = await control.boundingBox();
            expect(box).not.toBeNull();
            expect(box!.y + box!.height).toBeLessThanOrEqual(height);
        }
        await expect(page.getByRole('button', { name: 'Все 6', exact: true })).toBeHidden();
    }
    for (const path of ['/demo', '/']) {
        await page.goto(path);
        await expectControlsFit(844);
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await expectControlsFit(900);
    expect((await (await request.get('/api/state')).json()).display.focus_team).toBe(4);
    await page.getByRole('button', { name: 'Жизнь', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Все 6', exact: true })).toBeVisible();
});

test('the paused successful bats scene shows the completed flight rather than the starting flock', async ({ page, request }) => {
    await request.post('/api/display', { data: { view: 'demo', demo: { kind: 'bats', preset: 'P1', stage: 0, motion: false, playing: false, loop: true } } });
    await page.goto('/demo');
    await expect(page.getByTestId('demo-caption')).toHaveText('Первые полёты');
    const startingFlock = async () => page.locator('.demo-canvas').evaluate(node => {
        const canvas = node as HTMLCanvasElement;
        const image = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
        let bright = 0;
        // The fixed teaching course starts at the left, away from the torches.
        for (let y = Math.floor(image.height * .2); y < image.height * .8; y++)
            for (let x = 0; x < image.width * .3; x++) {
                const i = (y * image.width + x) * 4;
                if (image.data[i] > 140 && image.data[i + 2] > 140 && image.data[i + 2] > image.data[i] * .85) bright++;
            }
        return bright;
    });
    await expect.poll(startingFlock).toBeGreaterThan(20);
    const initial = await startingFlock();
    for (let n = 0; n < 4; n++) await page.getByRole('button', { name: 'Дальше', exact: true }).click();
    await expect(page.getByTestId('demo-caption')).toHaveText('Путь найден');
    await expect(page.getByRole('button', { name: 'Повторять', exact: true })).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(startingFlock).toBeLessThan(initial / 2);
});

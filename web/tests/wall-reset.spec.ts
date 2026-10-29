import { expect, test } from '@playwright/test';

test('equal-pane reset restores both divider axes and six-up focus without changing the current run or draft', async ({ page, request }) => {
    await request.post('/api/display', { data: { view: 'teams', game: 'life', focus_team: null } });
    const preview = await (await request.post('/api/preview', { data: { input: '1 L P6' } })).json();
    const started = await (await request.post('/api/run', { data: { draft_id: preview.draft.id, submission: preview.draft } })).json();
    await expect.poll(async () => (await (await request.get(`/api/runs/${started.run_id}`)).json()).status).toBe('complete');
    await request.post(`/api/runs/${started.run_id}/control`, { data: { action: 'pause' } });
    const pending = await (await request.post('/api/preview', { data: { input: '2 L P3' } })).json();
    const runBefore = await (await request.get(`/api/runs/${started.run_id}`)).json();

    await page.goto('/wall');
    const panes = page.getByTestId('wall-pane');
    await expect(panes).toHaveCount(6);
    await page.getByRole('button', { name: 'На весь экран', exact: true }).click();
    await expect.poll(() => page.evaluate(() => document.fullscreenElement !== null)).toBe(true);

    const column = await page.getByRole('separator', { name: 'Ширина экранов 1', exact: true }).boundingBox();
    await page.mouse.move(column!.x + column!.width / 2, 120);
    await page.mouse.down();
    await page.mouse.move(column!.x + 140, 120);
    await page.mouse.up();
    const row = await page.getByRole('separator', { name: 'Высота экранов', exact: true }).boundingBox();
    await page.mouse.move(100, row!.y + row!.height / 2);
    await page.mouse.down();
    await page.mouse.move(100, row!.y + 100);
    await page.mouse.up();
    const rectangles = () => panes.evaluateAll(nodes => nodes.map(node => {
        const { width, height } = node.getBoundingClientRect(); return { width, height };
    }));
    const unequal = await rectangles();
    expect(Math.abs(unequal[0].width - unequal[1].width)).toBeGreaterThan(50);
    expect(Math.abs(unequal[0].height - unequal[3].height)).toBeGreaterThan(50);

    await page.getByRole('button', { name: 'Развернуть команду 3', exact: true }).click();
    await expect(page.locator('.wall-pane:visible')).toHaveCount(1);
    await page.getByRole('button', { name: 'Все 6', exact: true }).click();
    await expect(page.locator('.wall-pane:visible')).toHaveCount(6);
    expect((await rectangles())[0].width).toBeCloseTo(unequal[0].width, 0);

    const reset = page.getByRole('button', { name: 'Сделать все окна равными', exact: true });
    await expect(reset).toBeVisible();
    await reset.click();
    const equal = await rectangles();
    expect(Math.max(...equal.map(pane => pane.width)) - Math.min(...equal.map(pane => pane.width))).toBeLessThan(2);
    expect(Math.max(...equal.map(pane => pane.height)) - Math.min(...equal.map(pane => pane.height))).toBeLessThan(2);
    await page.getByRole('button', { name: 'Развернуть команду 3', exact: true }).click();
    await expect(page.locator('.wall-pane:visible')).toHaveCount(1);
    await reset.click();
    await expect(page.locator('.wall-pane:visible')).toHaveCount(6);
    const restored = await rectangles();
    expect(Math.max(...restored.map(pane => pane.width)) - Math.min(...restored.map(pane => pane.width))).toBeLessThan(2);
    expect(Math.max(...restored.map(pane => pane.height)) - Math.min(...restored.map(pane => pane.height))).toBeLessThan(2);

    await expect.poll(async () => (await (await request.get('/api/state')).json()).display.focus_team).toBeNull();
    const state = await (await request.get('/api/state')).json();
    const runAfter = await (await request.get(`/api/runs/${started.run_id}`)).json();
    expect(state.display.game).toBe('life');
    expect(state.display.focus_team).toBeNull();
    expect(state.teams[0].run.id).toBe(started.run_id);
    expect(state.teams[1].draft.id).toBe(pending.draft.id);
    expect(runAfter.playback).toEqual(runBefore.playback);
    expect(await page.evaluate(() => document.fullscreenElement !== null)).toBe(true);

    await request.post('/api/display', { data: { view: 'demo' } });
    await expect(reset).toBeHidden();
});

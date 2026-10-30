import { expect, test } from '@playwright/test';

test('all active hunger meters remain readable beside wall controls in grid, focused and resized views', async ({ page, request }) => {
    await request.post('/api/settings/bats', { data: { hunger: 'normal' } });
    await request.post('/api/display', { data: { view: 'teams', game: 'bats', focus_team: null } });
    for (let team = 1; team <= 6; team++) {
        const { draft } = await (await request.post('/api/preview', { data: { input: `${team} E 1 2 2 2` } })).json();
        const { run_id: id } = await (await request.post('/api/run', { data: { draft_id: draft.id, submission: draft } })).json();
        await expect.poll(async () => (await (await request.get(`/api/runs/${id}`)).json()).status).toBe('complete');
        await request.post(`/api/runs/${id}/control`, { data: { action: 'reset' } });
        await request.post(`/api/runs/${id}/control`, { data: { action: 'pause' } });
    }
    await page.goto('/wall');

    async function expectReadableMeters(count: number) {
        await expect(page.getByRole('meter', { name: 'Голод ведущей мыши', exact: true })).toHaveCount(count);
        for (const meter of await page.getByRole('meter', { name: 'Голод ведущей мыши', exact: true }).all()) {
            await expect(meter).toBeVisible();
            const limit = Number(await meter.getAttribute('aria-valuemax'));
            await expect(meter.locator('output')).toContainText(`/ ${new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 }).format(limit)}`);
        }
        await expect.poll(() => page.locator('.wall-pane:visible').evaluateAll(panes => {
            const rect = (element: Element) => element.getBoundingClientRect();
            const overlaps = (a: DOMRect, b: DOMRect) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
            const tools = rect(document.querySelector('.wall-tools')!);
            return panes.every(pane => {
                const meter = rect(pane.querySelector('[role="meter"]')!);
                const bounds = rect(pane);
                const other = ['.team-tag', '.expand-button', '.scene-status'].map(selector => rect(pane.querySelector(selector)!));
                return meter.left >= bounds.left && meter.right <= bounds.right && meter.top >= bounds.top && meter.bottom <= bounds.bottom
                    && !overlaps(meter, tools) && other.every(element => !overlaps(meter, element));
            });
        })).toBe(true);
    }

    await expectReadableMeters(6);
    await page.getByRole('button', { name: 'Развернуть команду 6', exact: true }).click();
    await expectReadableMeters(1);
    await page.getByRole('button', { name: 'Все 6', exact: true }).click();
    await expectReadableMeters(6);

    await page.setViewportSize({ width: 900, height: 600 });
    const column = await page.getByRole('separator', { name: 'Ширина экранов 2', exact: true }).boundingBox();
    await page.mouse.move(column!.x + column!.width / 2, 100);
    await page.mouse.down();
    await page.mouse.move(column!.x + 75, 100);
    await page.mouse.up();
    const row = await page.getByRole('separator', { name: 'Высота экранов', exact: true }).boundingBox();
    await page.mouse.move(100, row!.y + row!.height / 2);
    await page.mouse.down();
    await page.mouse.move(100, row!.y + 100);
    await page.mouse.up();
    await expectReadableMeters(6);
    await page.screenshot({ path: test.info().outputPath('resized-active-hunger.png') });
});

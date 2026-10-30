import { expect, test } from '@playwright/test';

test('bats setup keeps one shared hunger preset and an optional target off the projected wall', async ({ page, context, request }) => {
    await request.post('/api/display', { data: { view: 'teams', game: 'bats', focus_team: null } });
    await page.goto('/');
    const hunger = page.getByRole('combobox', { name: 'Голод', exact: true });
    await expect(hunger).toBeVisible();
    await expect(hunger.locator('option')).toHaveCount(2);
    await expect(page.getByRole('spinbutton', { name: 'Цель: мышей у выхода', exact: true })).toBeHidden();
    await page.getByText('Цель', { exact: true }).click();
    await expect(page.getByRole('spinbutton', { name: 'Цель: мышей у выхода', exact: true })).toBeVisible();
    const wall = await context.newPage();
    await wall.goto('/wall');
    await expect(wall.getByRole('combobox', { name: 'Голод', exact: true })).toHaveCount(0);
    await expect(wall.getByRole('spinbutton', { name: 'Цель: мышей у выхода', exact: true })).toHaveCount(0);
});

test('shared hunger and target changes affect future bats runs without rewriting the displayed result', async ({ page, context, request }) => {
    const setup = await request.post('/api/settings/bats', { data: { hunger: 'off', target: 80 } });
    expect(setup.status()).toBe(200);
    await request.post('/api/display', { data: { view: 'teams', game: 'bats', focus_team: null } });
    await page.goto('/');
    const changed = page.waitForResponse(response => response.url().endsWith('/api/settings/bats') && response.request().method() === 'POST');
    await page.getByRole('combobox', { name: 'Голод', exact: true }).selectOption('normal');
    expect((await changed).status()).toBe(200);
    const preview = await (await request.post('/api/preview', { data: { input: '1 E 1 2 2 2' } })).json();
    const started = await (await request.post('/api/run', { data: { draft_id: preview.draft.id, submission: preview.draft } })).json();
    await expect.poll(async () => (await (await request.get(`/api/runs/${started.run_id}`)).json()).status).toBe('complete');
    const wall = await context.newPage();
    await wall.goto('/wall');
    const projected = wall.getByTestId('wall-pane').first();
    await expect(projected.locator('.run-metrics')).toBeHidden();
    await request.post(`/api/runs/${started.run_id}/control`, { data: { action: 'finish' } });
    await expect(projected.locator('[data-metric="target"]')).toHaveText('80');
    const median = await projected.locator('[data-metric="median"]').textContent();
    await page.getByText('Цель', { exact: true }).click();
    const target = page.getByRole('spinbutton', { name: 'Цель: мышей у выхода', exact: true });
    await target.fill('1');
    await page.getByRole('button', { name: 'Задать', exact: true }).click();
    await expect.poll(async () => (await (await request.get('/api/state')).json()).settings.target).toBe(1);
    await expect(projected.locator('[data-metric="target"]')).toHaveText('80');
    await expect(projected.locator('[data-metric="median"]')).toHaveText(median!);
    const run = await (await request.get(`/api/runs/${started.run_id}`)).json();
    expect(run.result.target_arrivals).toBe(80);
    expect(run.result.course.hunger.enabled).toBe(true);
});

test('one projected hunger meter follows the real leading bat and disappears when results are revealed', async ({ page, request }) => {
    await request.post('/api/settings/bats', { data: { hunger: 'normal', target: 80 } });
    await request.post('/api/display', { data: { view: 'teams', game: 'bats', focus_team: 2 } });
    const preview = await (await request.post('/api/preview', { data: { input: '2 E 1 2 2 2' } })).json();
    const { run_id: id } = await (await request.post('/api/run', { data: { draft_id: preview.draft.id, submission: preview.draft } })).json();
    await expect.poll(async () => (await (await request.get(`/api/runs/${id}`)).json()).status).toBe('complete');
    await request.post(`/api/runs/${id}/control`, { data: { action: 'speed', speed: .25 } });
    await request.post(`/api/runs/${id}/control`, { data: { action: 'reset' } });
    await request.post(`/api/runs/${id}/control`, { data: { action: 'pause' } });
    const initial = await (await request.get(`/api/runs/${id}`)).json();
    const replay = await (await request.get(`/api/runs/${id}/replay?repeat=${initial.result.median_repeat_index}&generation=1`)).json();
    const leader = replay.individuals.find((individual: { rank: number }) => individual.rank === 0);
    expect(leader.hunger[0]).toBe(replay.course.hunger.initial);
    await page.goto('/wall');
    const pane = page.getByTestId('wall-pane').nth(1);
    const meter = pane.getByRole('meter', { name: 'Голод ведущей мыши', exact: true });
    await expect(meter).toBeVisible();
    await expect(pane.getByRole('meter')).toHaveCount(1);
    await expect(meter).toHaveAttribute('aria-valuenow', String(leader.hunger[0]));
    await expect(meter).toHaveAttribute('aria-valuemax', String(replay.course.hunger.limit));
    await request.post(`/api/runs/${id}/control`, { data: { action: 'resume' } });
    await expect.poll(async () => Number(await meter.getAttribute('aria-valuenow')), { intervals: [50] }).toBeGreaterThan(replay.course.hunger.initial);
    await request.post(`/api/runs/${id}/control`, { data: { action: 'pause' } });
    const paused = await (await request.get(`/api/runs/${id}`)).json();
    const horizon = replay.horizon ?? initial.result.budgets.horizon;
    const tick = Math.floor(paused.playback.position_ms / (paused.playback.duration_ms / initial.result.replay_generations.length) * horizon);
    expect(tick).toBeLessThan(horizon);
    const expected = leader.hunger[Math.min(tick, leader.points.length - 1)];
    await expect(meter).toHaveAttribute('aria-valuenow', String(expected));
    await expect(meter.locator('output')).toHaveText(`${new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 }).format(expected)} / ${new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 }).format(replay.course.hunger.limit)}`);
    await request.post(`/api/runs/${id}/control`, { data: { action: 'finish' } });
    await expect(meter).toBeHidden();
    await expect(pane.locator('[data-metric="median"]')).toHaveText(String(paused.result.median_arrivals));
    await expect(pane.locator('.run-metrics')).toHaveAttribute('data-outcome', paused.result.median_arrivals >= paused.result.target_arrivals ? 'reached' : paused.result.median_arrivals === 0 ? 'none' : 'partial');
});

test('shared setup saves are serialized while the actual server response is pending', async ({ page, request }) => {
    await request.post('/api/settings/bats', { data: { hunger: 'off', target: 17 } });
    await request.post('/api/display', { data: { view: 'teams', game: 'bats', focus_team: null } });
    await page.goto('/');
    await page.getByText('Цель', { exact: true }).click();
    let release!: () => void;
    let received!: () => void;
    const pending = new Promise<void>(resolve => { release = resolve; });
    const serverReceived = new Promise<void>(resolve => { received = resolve; });
    await page.route('**/api/settings/bats', async route => {
        const response = await route.fetch();
        received();
        await pending;
        await route.fulfill({ response });
    });
    const hunger = page.getByRole('combobox', { name: 'Голод', exact: true });
    await expect(hunger).toHaveValue('off');
    await hunger.selectOption('normal');
    await serverReceived;
    try {
        await expect(hunger).toBeDisabled();
        await expect(page.getByRole('spinbutton', { name: 'Цель: мышей у выхода', exact: true })).toBeDisabled();
        await expect(page.getByRole('button', { name: 'Задать', exact: true })).toBeDisabled();
    } finally { release(); }
    await expect(hunger).toBeEnabled();
    await expect(hunger).toHaveValue('normal');
    await expect(page.getByRole('spinbutton', { name: 'Цель: мышей у выхода', exact: true })).toHaveValue('17');
});

test('active food and dangerous tiles match course geometry and disappear for the plain maze', async ({ page, request }) => {
    await request.post('/api/display', { data: { view: 'teams', game: 'bats', focus_team: null } });
    await page.goto('/');
    const canvas = page.getByTestId('runner').nth(5).locator('canvas');
    for (const profile of ['normal', 'off']) {
        const { settings } = await (await request.post('/api/settings/bats', { data: { hunger: profile } })).json();
        const course = settings.courses[5];
        expect(course.runes.length).toBeGreaterThan(0);
        expect(course.food.length).toBeGreaterThan(0);
        await expect.poll(async () => canvas.evaluate((element, course) => {
            const canvas = element as HTMLCanvasElement;
            const image = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
            const scale = Math.min((canvas.clientWidth - 24) / course.width, (canvas.clientHeight - 24) / course.height);
            const ratio = canvas.width / canvas.clientWidth;
            const ox = (canvas.clientWidth - course.width * scale) / 2;
            const oy = (canvas.clientHeight - course.height * scale) / 2;
            const count = (left: number, top: number, width: number, height: number, food: boolean) => {
                let found = 0;
                for (let y = Math.max(0, Math.ceil((oy + top * scale) * ratio)); y < Math.min(image.height, (oy + (top + height) * scale) * ratio); y++) {
                    for (let x = Math.max(0, Math.ceil((ox + left * scale) * ratio)); x < Math.min(image.width, (ox + (left + width) * scale) * ratio); x++) {
                        const at = (y * image.width + x) * 4;
                        const [r, g, b] = image.data.slice(at, at + 3);
                        if (food ? g > r * 1.2 && g > b * 1.2 && g > 120 : r > g * 1.3 && r > b && r > 150) found++;
                    }
                }
                return found;
            };
            const food = course.food.map((item: { position: number[]; radius: number }) => count(item.position[0] - item.radius, item.position[1] - item.radius, item.radius * 2, item.radius * 2, true));
            const runes = course.runes.map((rect: number[]) => count(rect[0], rect[1], rect[2], rect[3], false));
            return [...food, ...runes].every(value => course.hunger.enabled ? value > 2 : value === 0);
        }, course)).toBe(true);
        if (profile === 'normal') await canvas.screenshot({ path: test.info().outputPath('active-castle.png') });
    }
});

test('a genuine partial flock turns green only when it reaches the run target', async ({ page, request }) => {
    // Measured default corridor, normal hunger and recipe 1/1/1/2: median 79.
    await request.post('/api/display', { data: { view: 'teams', game: 'bats', focus_team: 1 } });
    await page.goto('/wall');
    const pane = page.getByTestId('wall-pane').first();
    let median = -1;
    for (const target of [80, 1]) {
        await request.post('/api/settings/bats', { data: { hunger: 'normal', target } });
        const { draft } = await (await request.post('/api/preview', { data: { input: '1 E 1 1 1 2' } })).json();
        const { run_id: id } = await (await request.post('/api/run', { data: { draft_id: draft.id, submission: draft } })).json();
        await expect.poll(async () => (await (await request.get(`/api/runs/${id}`)).json()).status).toBe('complete');
        const run = await (await request.get(`/api/runs/${id}`)).json();
        if (median < 0) {
            median = run.result.median_arrivals;
            expect(median).toBeGreaterThan(0);
            expect(median).toBeLessThan(80);
        } else expect(run.result.median_arrivals).toBe(median);
        await request.post(`/api/runs/${id}/control`, { data: { action: 'finish' } });
        await expect(pane.locator('[data-metric="median"]')).toHaveText(String(median));
        await expect(pane.locator('[data-metric="target"]')).toHaveText(String(target));
        await expect(pane.locator('.run-metrics')).toHaveAttribute('data-outcome', target === 80 ? 'partial' : 'reached');
        await expect(pane.locator('[data-metric="median"]')).toHaveCSS('color', target === 80 ? 'rgb(255, 189, 101)' : 'rgb(181, 248, 135)');
        await expect(pane.getByRole('meter')).toBeHidden();
    }
});

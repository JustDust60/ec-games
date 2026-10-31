import { expect, test } from './support/isolated-runtime';

test('the same simple teaching map uses real hunger, food and risky tiles without touching teams', async ({ request }) => {
    const before = await (await request.get('/api/state')).json();
    const { run_id } = await (await request.post('/api/demos/bats', { data: {} })).json();
    await expect.poll(async () => (await (await request.get(`/api/runs/${run_id}`)).json()).status).toBe('complete');
    const run = await (await request.get(`/api/runs/${run_id}`)).json();
    const course = run.result.course;
    expect({ width: course.width, height: course.height, start: course.start, target: course.target, target_radius: course.target_radius, walls: course.walls }).toEqual({ width: 100, height: 80, start: [10, 40], target: [88, 40], target_radius: 5, walls: [[44, 0, 8, 54]] });
    expect(course.hunger.enabled).toBe(true);
    expect(course.food.length).toBeGreaterThan(0);
    expect(course.runes.length).toBeGreaterThan(0);
    expect(run.result.median_arrivals).toBeGreaterThan(0);
    const traces = await Promise.all([run.result.demo_generations[0], run.result.demo_generations.at(-1)].map(async generation => (await request.get(`/api/runs/${run_id}/replay?repeat=${run.result.median_repeat_index}&generation=${generation}`)).json()));
    let pickups = 0, hungerDrops = 0;
    const regular: number[] = [], risky: number[] = [];
    const inside = (point: number[]) => course.runes.some((r: number[]) => point[0] >= r[0] && point[0] <= r[0] + r[2] && point[1] >= r[1] && point[1] <= r[1] + r[3]);
    for (const replay of traces) for (const individual of replay.individuals) {
        pickups += individual.pickups.length;
        for (const pickup of individual.pickups) if (individual.hunger[pickup.tick] < individual.hunger[pickup.tick - 1]) hungerDrops++;
        for (let i = 1; i < individual.points.length; i++) {
            const a = individual.points[i - 1], b = individual.points[i];
            if (Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) !== 2 || individual.bumps.includes(i) || individual.pickups.some((p: {tick: number}) => p.tick === i)) continue;
            const change = individual.hunger[i] - individual.hunger[i - 1];
            if (inside(a) && inside(b)) risky.push(change);
            else if ([a, b].every(point => course.runes.every((r: number[]) => point[0] < r[0] - 2 || point[0] > r[0] + r[2] + 2 || point[1] < r[1] - 2 || point[1] > r[1] + r[3] + 2))) regular.push(change);
        }
    }
    console.log(JSON.stringify({ actual_median: run.result.median_arrivals, repeats: run.result.repeats.map((repeat: { arrivals: number }) => repeat.arrivals), pickups, hungerDrops, regular_samples: regular.length, risky_samples: risky.length, regular_max: Math.max(...regular), risky_min: Math.min(...risky) }));
    expect(pickups).toBeGreaterThan(0);
    expect(hungerDrops).toBe(pickups);
    expect(risky.length).toBeGreaterThan(0);
    expect(Math.min(...risky)).toBeGreaterThan(Math.max(...regular));
    const after = await (await request.get('/api/state')).json();
    expect(after.teams).toEqual(before.teams);
    expect(after.settings).toEqual(before.settings);
});

test('five teaching stages explain every choice and show real resource state with readable labels', async ({ page, request }) => {
    await request.post('/api/display', { data: { view: 'demo', demo: { kind: 'bats', stage: 0, motion: false, playing: false, loop: true } } });
    const started = page.waitForResponse(response => response.url().endsWith('/api/demos/bats') && response.request().method() === 'POST');
    await page.goto('/demo');
    const { run_id } = await (await started).json();
    await expect.poll(async () => (await (await request.get(`/api/runs/${run_id}`)).json()).status).toBe('complete');
    const run = await (await request.get(`/api/runs/${run_id}`)).json();
    await expect(page.locator('[data-demo-explanation="echo"]')).toContainText('Далеко');
    await expect(page.locator('[data-demo-explanation="echo"]')).toContainText('голод');
    await expect(page.locator('[data-demo-explanation="pace"]')).toContainText('не скорость показа');
    const meter = page.getByRole('meter', { name: 'Голод ведущей мыши' });
    await expect(meter).toHaveAttribute('aria-valuenow', String(run.result.course.hunger.initial));
    await expect(meter.locator('output')).toContainText(`10 / ${run.result.course.hunger.limit}`);
    await page.getByRole('button', { name: 'Дальше', exact: true }).click();
    await expect(page.locator('[data-demo-explanation="parents"]')).toContainText('Много');
    await page.getByRole('button', { name: 'Дальше', exact: true }).click();
    await expect(page.getByTestId('breeding-example')).toBeVisible();
    await expect(page.locator('[data-demo-explanation="mutation"]')).toContainText('Мягкие');
    await expect(page.getByRole('button', { name: 'Повторять', exact: true })).toBeDisabled();
    await page.getByRole('button', { name: 'Дальше', exact: true }).click();
    await expect(page.locator('[data-demo-explanation="hunger"]')).toContainText('голод растёт');
    await expect(page.locator('[data-demo-explanation="food"]')).toContainText('снижает голод');
    await expect(page.locator('[data-demo-explanation="danger"]')).toContainText('быстрее');
    const replay = await (await request.get(`/api/runs/${run_id}/replay?repeat=${run.result.median_repeat_index}&generation=${run.result.demo_generations[3]}`)).json();
    const leader = replay.individuals.find((individual: { rank: number }) => individual.rank === 0);
    await expect(meter).toHaveAttribute('aria-valuenow', String(leader.hunger.at(-1)));
    await page.getByRole('button', { name: 'Повторять', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Повторять', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'Дальше', exact: true }).click();
    await expect(page.locator('.demo-position')).toHaveText('5 / 5');
    await expect(page.getByTestId('demo-caption')).toHaveText('Путь найден');
    await expect(page.getByRole('button', { name: 'Дальше', exact: true })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Повторять', exact: true })).toHaveAttribute('aria-pressed', 'false');
});

for (const viewport of [{ width: 390, height: 844 }, { width: 1024, height: 768 }]) {
    test(`resource explanations keep the simple board readable at ${viewport.width}px`, async ({ page, request }) => {
        await page.setViewportSize(viewport);
        await request.post('/api/display', { data: { view: 'demo', demo: { kind: 'bats', stage: 3, motion: false, playing: false, loop: true } } });
        await page.goto('/');
        await expect(page.locator('[data-demo-explanation="food"]')).toBeVisible();
        await expect(page.getByRole('meter', { name: 'Голод ведущей мыши' })).toBeVisible();
        const canvas = page.locator('.demo-canvas');
        const size = await canvas.boundingBox();
        expect(size!.width).toBeGreaterThan(200);
        expect(size!.height).toBeGreaterThan(120);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
        await expect(page.getByRole('button', { name: 'Дальше', exact: true })).toBeInViewport();
        await page.screenshot({ path: `/private/tmp/ec-games-resource-demo-${viewport.width}.png` });
    });
}

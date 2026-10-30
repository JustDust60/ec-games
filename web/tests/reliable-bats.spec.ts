import { test, expect } from './support/isolated-runtime';
import { resolve } from 'node:path';

const choices = ['mutation', 'selection', 'echo', 'pace'] as const;

test('fresh manual editors use the current certified passing recipes and reveal measured bands only in teacher details', async ({ page, context, request }) => {
    await request.post('/api/display', { data: { view: 'teams', game: 'bats', focus_team: null } });
    const certificate = await (await request.get('/api/bats/benchmarks')).json();
    expect(certificate.ready).toBe(true);
    await page.goto('/');
    for (const measured of certificate.teams) {
        const team = page.getByTestId('runner').nth(measured.team - 1);
        for (const key of choices) await expect(team.locator(`[data-option="${key}"][aria-pressed="true"]`)).toHaveAttribute('data-value', String(measured.default_recipe[key]));
        await team.getByText('Карта', { exact: true }).click();
        await expect(team.locator('.teacher-benchmarks')).toContainText('Только учителю');
        for (const benchmark of measured.benchmarks) {
            const row = team.locator(`[data-benchmark-band="${benchmark.band}"]`);
            await expect(row).toContainText(String(benchmark.median_arrivals));
            await expect(row).toContainText(benchmark.repeats.map((repeat: { arrivals: number }) => repeat.arrivals).join(' · '));
        }
    }
    const started = page.waitForResponse(response => response.url().endsWith('/api/run') && response.request().method() === 'POST');
    await page.getByTestId('runner').first().getByRole('button', { name: 'Старт', exact: true }).click();
    const response = await started;
    expect(response.request().postDataJSON().submission).toMatchObject(certificate.teams[0].default_recipe);
    const { run_id } = await response.json();
    await expect.poll(async () => (await (await request.get(`/api/runs/${run_id}`)).json()).status).toBe('complete');
    expect((await (await request.get(`/api/runs/${run_id}`)).json()).result.median_arrivals).toBeGreaterThanOrEqual(30);
    const wall = await context.newPage();
    await wall.goto('/wall');
    await expect(wall.locator('.teacher-benchmarks')).toHaveCount(0);
    await expect(wall.locator('[data-option]')).toHaveCount(0);
    await page.getByRole('button', { name: 'Показ', exact: true }).click();
    await expect(page.locator('.teacher-benchmarks')).toHaveCount(0);
    const demo = await context.newPage();
    await demo.goto('/demo');
    await expect(demo.locator('.teacher-benchmarks')).toHaveCount(0);
});

test('late certificate responses preserve manual choices, legacy nulls and a newer map/start/profile', async ({ page, request }) => {
    await request.post('/api/display', { data: { view: 'teams', game: 'bats', focus_team: null } });
    let release!: () => void, received!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    const held = new Promise<void>(resolve => { received = resolve; });
    let first = true;
    await page.route('**/api/bats/benchmarks', async route => {
        const response = await route.fetch();
        if (first) { first = false; received(); await gate; }
        await route.fulfill({ response });
    });
    await page.goto('/');
    await held;
    const manual = page.getByTestId('runner').first();
    await manual.locator('[data-option="mutation"][data-value="3"]').click();
    await page.getByRole('textbox', { name: 'Быстрый ввод', exact: true }).fill('2 E 1 3');
    await page.getByRole('button', { name: 'Показать', exact: true }).click();
    const legacy = page.getByTestId('runner').nth(1);
    await expect(legacy.locator('[data-option="echo"][aria-pressed="true"]')).toHaveCount(0);
    await page.getByRole('button', { name: 'Новые старты', exact: true }).click();
    const fresh = page.getByTestId('runner').nth(4);
    await fresh.getByText('Карта', { exact: true }).click();
    const replaced = page.waitForResponse(response => response.url().endsWith('/api/settings/maze'));
    await fresh.getByRole('button', { name: 'Новая карта для команды 5', exact: true }).click();
    expect((await replaced).status()).toBe(200);
    const current = await (await request.get('/api/bats/benchmarks')).json();
    for (const key of choices) await expect(fresh.locator(`[data-option="${key}"][aria-pressed="true"]`)).toHaveAttribute('data-value', String(current.teams[4].default_recipe[key]));
    await expect(fresh.locator('.teacher-benchmarks tbody tr')).toHaveCount(3);
    release();
    await page.waitForTimeout(700);
    await expect(manual.locator('[data-option="mutation"][data-value="3"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(manual.locator('[aria-pressed="true"].choice-button')).toHaveCount(1);
    for (const key of ['echo', 'pace']) await expect(legacy.locator(`[data-option="${key}"][aria-pressed="true"]`)).toHaveCount(0);
    await expect(legacy.getByRole('button', { name: 'Старт', exact: true })).toBeDisabled();
    for (const key of choices) await expect(fresh.locator(`[data-option="${key}"][aria-pressed="true"]`)).toHaveAttribute('data-value', String(current.teams[4].default_recipe[key]));
    // A practice profile has no certified default. A deliberate manual recipe remains usable.
    await page.locator('.bats-target > summary').click();
    await page.getByRole('spinbutton', { name: 'Цель: мышей у выхода', exact: true }).fill('31');
    await page.getByRole('button', { name: 'Задать', exact: true }).click();
    await expect(fresh.locator('.choice-button[aria-pressed="true"]')).toHaveCount(0);
    await expect(fresh.getByRole('button', { name: 'Старт', exact: true })).toBeDisabled();
    for (const key of choices) await fresh.locator(`[data-option="${key}"][data-value="2"]`).click();
    await expect(fresh.getByRole('button', { name: 'Старт', exact: true })).toBeEnabled();
});

test('calculation displays actual evaluated generations and stops advancing when no new public progress arrives', async ({ page, request }) => {
    await request.post('/api/display', { data: { view: 'teams', game: 'bats', focus_team: null } });
    let release!: () => void, capture!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    const captured = new Promise<void>(resolve => { capture = resolve; });
    let progress: { completed: number; total: number; generation: number; repeat: number } | null = null;
    await page.route(/\/api\/(state|runs\/[^/?]+)$/, async route => {
        if (progress) await gate;
        const response = await route.fetch();
        const body = await response.json();
        const record = route.request().url().endsWith('/state') ? body.teams[0].run : body;
        const point = record?.calculation_progress;
        if (!progress && record?.status === 'running' && point?.completed > 0 && point.completed < point.total) { progress = point; capture(); }
        await route.fulfill({ response });
    });
    await page.goto('/');
    const team = page.getByTestId('runner').first();
    await expect(team.getByRole('button', { name: 'Старт', exact: true })).toBeEnabled();
    await team.getByRole('button', { name: 'Старт', exact: true }).click();
    try {
        await captured;
        const bar = team.locator('.calculation-progress');
        await expect(bar).toBeVisible();
        await expect(bar).toHaveAttribute('max', String(progress!.total));
        await expect(bar).toHaveAttribute('value', String(progress!.completed));
        await expect(team.locator('.scene-status')).toContainText(`Поколение ${progress!.generation}`);
        await page.waitForTimeout(650);
        await expect(bar).toHaveAttribute('value', String(progress!.completed));
    } finally { release(); }
    await expect(team.getByRole('button', { name: 'Результат', exact: true })).toBeVisible();
    await expect(team.locator('.calculation-progress')).toBeHidden();
});

test('the five-stage lesson shows the actual inherited connection groups and full sampled labels at readable sizes', async ({ page, request }) => {
    await request.post('/api/display', { data: { view: 'demo', demo: { kind: 'bats', stage: 2, motion: false, playing: false, loop: true } } });
    const started = page.waitForResponse(response => response.url().endsWith('/api/demos/bats'));
    await page.goto('/demo');
    const { run_id } = await (await started).json();
    await expect.poll(async () => (await (await request.get(`/api/runs/${run_id}`)).json()).status).toBe('complete');
    const run = await (await request.get(`/api/runs/${run_id}`)).json();
    const replay = await (await request.get(`/api/runs/${run_id}/replay?repeat=${run.result.median_repeat_index}&generation=${run.result.demo_generations[2]}`)).json();
    for (const viewport of [{ width: 1440, height: 900 }, { width: 900, height: 600 }, { width: 390, height: 844 }]) {
        await page.setViewportSize(viewport);
        const panel = page.getByTestId('breeding-example');
        await expect(panel).toBeVisible();
        await expect(panel.locator('.gene-intro')).toContainText(`${run.result.controller.full_labels.length} связей`);
        for (const group of run.result.controller.layout) await expect(panel.locator(`[data-controller-group="${group.key}"]`)).toHaveText(`${group.label}: ${group.indices.length}`);
        for (const key of await panel.locator('[data-connection-label]').all()) {
            const index = Number(await key.getAttribute('data-connection-label'));
            await expect(key).toContainText(replay.breeding_example.child_genome.labels[index]);
        }
        await expect.poll(async () => Math.min(...await panel.locator('svg text').evaluateAll(nodes => nodes.map(node => {
            const text = node as SVGTextElement;
            const transform = text.getScreenCTM()!;
            return parseFloat(getComputedStyle(text).fontSize) * Math.hypot(transform.a, transform.b);
        })))).toBeGreaterThanOrEqual(12);
        const next = await page.getByRole('button', { name: 'Дальше', exact: true }).boundingBox();
        expect(next!.y + next!.height).toBeLessThanOrEqual(viewport.height);
    }
    await page.getByRole('button', { name: 'Дальше', exact: true }).click();
    await page.getByRole('button', { name: 'Дальше', exact: true }).click();
    await expect(page.locator('.demo-position')).toHaveText('5 / 5');
    await expect(page.locator('.demo-step')).toHaveText(`Поколение ${run.result.budgets.generations}`);
});


test('a late default lookup never fills a photographed sheet with missing choices', async ({ page, request }) => {
    await request.post('/api/display', { data: { view: 'teams', game: 'bats', focus_team: null } });
    let release!: () => void, received!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    const held = new Promise<void>(resolve => { received = resolve; });
    await page.route('**/api/bats/benchmarks', async route => {
        const response = await route.fetch();
        received();
        await gate;
        await route.fulfill({ response });
    });
    await page.goto('/');
    await held;
    const scanned = page.getByTestId('runner').nth(3);
    try {
        await page.locator('#desktop-photo').setInputFiles(resolve('../tests/fixtures/bats-missing.png'));
        await expect(scanned.locator('.runner-warning')).toContainText('Выберите', { timeout: 20000 });
    } finally { release(); }
    await page.waitForTimeout(700);
    await expect(scanned.locator('.choice-button[aria-pressed="true"]')).toHaveCount(0);
    await expect(scanned.getByRole('button', { name: 'Старт', exact: true })).toBeDisabled();
});

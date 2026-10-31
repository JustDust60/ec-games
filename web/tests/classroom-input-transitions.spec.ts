import { expect, test } from './support/isolated-runtime';

test('scored Life accepts any nonempty paper seed while retaining the paper boundary and 40 steps', async ({ page, request }) => {
    await page.goto('/');
    const runner = page.getByTestId('runner').first();
    const start = runner.getByRole('button', { name: 'Старт', exact: true });
    await expect(start).toBeDisabled();
    await runner.getByRole('button', { name: 'A1', exact: true }).click();
    await expect(start).toBeEnabled();
    for (const cell of ['A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'B1', 'B2', 'B3', 'B4', 'B5'])
        await runner.getByRole('button', { name: cell, exact: true }).click();
    await expect.soft(start).toBeEnabled({ timeout: 500 });
    await expect.soft(runner.locator('.cell-count')).toHaveText('13');

    const cells = Array.from({ length: 64 }, (_, n) => [n % 8, Math.floor(n / 8)]);
    const preview = await request.post('/api/preview', { data: { submission: { team: 2, game: 'life', life_mode: 'finite', cells } } });
    expect(preview.status(), await preview.text()).toBe(200);
    const { draft } = await preview.json();
    const started = await request.post('/api/run', { data: { draft_id: draft.id, submission: draft } });
    expect(started.status()).toBe(202);
    const { run_id } = await started.json();
    await expect.poll(async () => (await (await request.get(`/api/runs/${run_id}`)).json()).status).toBe('complete');
    const run = await (await request.get(`/api/runs/${run_id}`)).json();
    expect(run.result.frames).toHaveLength(41);
    expect(run.result.frames[0].cells).toHaveLength(64);
    // An initially full square births outside its four edges in unbounded Life.
    expect(run.result.frames[1].cells).toEqual(expect.arrayContaining([[-1, 1], [1, -1], [8, 1], [1, 8]]));
    expect(run.result.peak_population).toBeGreaterThanOrEqual(64);
    for (const invalid of [[], [[0, 0], [0, 0]], [[8, 0]], [[-1, 0]]]) {
        const rejected = await request.post('/api/preview', { data: { submission: { team: 3, game: 'life', life_mode: 'finite', cells: invalid } } });
        expect(rejected.status()).toBe(400);
    }
});

test('bats keep all five full flights and switch directly to ready replays even when transport is delayed', async ({ page, request }) => {
    await request.post('/api/display', { data: { view: 'teams', game: 'bats', focus_team: null } });
    const benchmarks = await (await request.get('/api/bats/benchmarks')).json();
    const recipe = benchmarks.teams[0].default_recipe;
    const { draft } = await (await request.post('/api/preview', { data: { input: `1 E ${recipe.mutation} ${recipe.selection} ${recipe.echo} ${recipe.pace}` } })).json();
    const { run_id } = await (await request.post('/api/run', { data: { draft_id: draft.id, submission: draft } })).json();
    await expect.poll(async () => (await (await request.get(`/api/runs/${run_id}`)).json()).status).toBe('complete');
    await request.post(`/api/runs/${run_id}/control`, { data: { action: 'reset' } });
    await request.post(`/api/runs/${run_id}/control`, { data: { action: 'pause' } });
    const initial = await (await request.get(`/api/runs/${run_id}`)).json();
    expect(initial.result.replay_generations).toEqual([1, 32, 64, 96, 128]);
    expect(initial.playback.duration_ms).toBe(40_000);
    const loads: { generation: number; playback_ms: number }[] = [];
    await page.route(/\/api\/runs\/[^/]+\/replay\?/, async route => {
        const generation = Number(new URL(route.request().url()).searchParams.get('generation'));
        const run = await (await request.get(`/api/runs/${run_id}`)).json();
        loads.push({ generation, playback_ms: run.playback.position_ms });
        // Delay only transport; native simulation/replay payloads remain real.
        await new Promise(resolve => setTimeout(resolve, 350));
        await route.continue();
    });
    await page.goto('/wall');
    const pane = page.getByTestId('wall-pane').first();
    await expect(pane.locator('.scene-status')).toHaveText('Поколение 1');
    await page.evaluate(() => {
        const changes: { generation: number; at: number }[] = [{ generation: 1, at: Date.now() }];
        const observation = { changes, resultVisibleAt: 0 };
        (window as unknown as { boundaryObservation: typeof observation }).boundaryObservation = observation;
        const caption = document.querySelector('.scene-status')!;
        new MutationObserver(() => {
            const generation = Number(caption.textContent?.match(/^Поколение (\d+)$/)?.[1]);
            if (generation && changes.at(-1)?.generation !== generation) changes.push({ generation, at: Date.now() });
        }).observe(caption, { childList: true });
        const result = document.querySelector<HTMLElement>('.run-metrics')!;
        new MutationObserver(() => {
            if (!result.hidden && !observation.resultVisibleAt) observation.resultVisibleAt = Date.now();
        }).observe(result, { attributes: true, attributeFilter: ['hidden'] });
    });
    await request.post(`/api/runs/${run_id}/control`, { data: { action: 'speed', speed: 8 } });
    await request.post(`/api/runs/${run_id}/control`, { data: { action: 'resume' } });
    const playing = await (await request.get(`/api/runs/${run_id}`)).json();
    const startedAt = playing.playback.updated_at_ms - playing.playback.position_ms / 8;
    await expect(pane.locator('[data-metric="median"]')).toHaveText('80', { timeout: 10_000 });
    const observed = await page.evaluate(() => (window as unknown as { boundaryObservation: { changes: { generation: number; at: number }[]; resultVisibleAt: number } }).boundaryObservation);
    const changes = observed.changes;
    expect(observed.resultVisibleAt).toBeGreaterThan(0);
    expect(changes.map(change => change.generation)).toEqual([1, 32, 64, 96, 128]);
    const delays = changes.slice(1).map((change, index) => change.at - (startedAt + (index + 1) * 1_000));
    const lastFlightVisibleMs = observed.resultVisibleAt - changes.at(-1)!.at;
    console.log(JSON.stringify({ replay_load_positions: loads, generation_switch_delays_ms: delays, final_flight_visible_ms_at_8x: lastFlightVisibleMs }));
    expect.soft(Math.max(...delays)).toBeLessThan(120);
    expect.soft(lastFlightVisibleMs).toBeGreaterThan(800);
    for (const [index, generation] of [32, 64, 96, 128].entries())
        expect.soft(loads.find(load => load.generation === generation)!.playback_ms).toBeLessThan((index + 1) * 8_000);
});

test('a failed lookahead leaves the current flight clear and retries normally when needed', async ({ page, request }) => {
    await request.post('/api/display', { data: { view: 'teams', game: 'bats', focus_team: null } });
    const benchmarks = await (await request.get('/api/bats/benchmarks')).json();
    const recipe = benchmarks.teams[0].default_recipe;
    const { draft } = await (await request.post('/api/preview', { data: { input: `1 E ${recipe.mutation} ${recipe.selection} ${recipe.echo} ${recipe.pace}` } })).json();
    const { run_id } = await (await request.post('/api/run', { data: { draft_id: draft.id, submission: draft } })).json();
    await expect.poll(async () => (await (await request.get(`/api/runs/${run_id}`)).json()).status).toBe('complete');
    await request.post(`/api/runs/${run_id}/control`, { data: { action: 'reset' } });
    await request.post(`/api/runs/${run_id}/control`, { data: { action: 'pause' } });
    let nextRequests = 0;
    await page.route(/\/api\/runs\/[^/]+\/replay\?/, async route => {
        const generation = Number(new URL(route.request().url()).searchParams.get('generation'));
        if (generation === 32 && ++nextRequests === 1) await route.abort('failed');
        else await route.continue();
    });
    await page.goto('/');
    const runner = page.getByTestId('runner').first();
    await expect(runner.locator('.scene-status')).toHaveText('Поколение 1');
    await expect.poll(() => nextRequests, { timeout: 1_000 }).toBe(1);
    await page.waitForTimeout(250);
    expect(nextRequests).toBe(1);
    await expect(runner.locator('.runner-warning')).toBeHidden();
    await expect(runner.locator('.scene-status')).toHaveText('Поколение 1');
    await request.post(`/api/runs/${run_id}/control`, { data: { action: 'speed', speed: 8 } });
    await request.post(`/api/runs/${run_id}/control`, { data: { action: 'resume' } });
    await expect(runner.locator('.scene-status')).toHaveText('Поколение 32', { timeout: 2_000 });
    expect(nextRequests).toBe(2);
    await expect(runner.locator('.runner-warning')).toBeHidden();
});

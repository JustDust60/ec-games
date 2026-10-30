import { expect, test } from './support/isolated-runtime';
import type { BrowserContext, Locator } from '@playwright/test';

async function observeFlight(context: BrowserContext) {
    await context.addInitScript(() => {
        const observation = { samples: [] as number[][], positions: [] as number[][], arrivals: [] as number[][] };
        (window as unknown as { flightObservation: typeof observation }).flightObservation = observation;
        const drawImage = CanvasRenderingContext2D.prototype.drawImage;
        CanvasRenderingContext2D.prototype.drawImage = function (...args: unknown[]) {
            if (this.canvas.getAttribute('aria-label') === 'Игра команды 1') {
                const image = args[0];
                if (image instanceof HTMLCanvasElement) { observation.positions = []; observation.arrivals = []; }
                if (image instanceof HTMLImageElement && image.src.endsWith('/art/bat.png')) {
                    const matrix = this.getTransform(), ratio = this.canvas.width / this.canvas.clientWidth;
                    const position = [matrix.e / ratio, matrix.f / ratio];
                    observation.samples.push(position); observation.positions.push(position);
                }
            }
            return Reflect.apply(drawImage, this, args);
        };
        const arc = CanvasRenderingContext2D.prototype.arc;
        CanvasRenderingContext2D.prototype.arc = function (...args: Parameters<typeof arc>) {
            if (this.canvas.getAttribute('aria-label') === 'Игра команды 1' && this.fillStyle === '#ffe1a0') observation.arrivals.push([args[0], args[1]]);
            return Reflect.apply(arc, this, args);
        };
    });
}

async function observedPositions(canvas: Locator, course: { width: number; height: number }, arrivals = false) {
    return canvas.evaluate((element, { course, arrivals }) => {
        const observation = (window as unknown as { flightObservation: { positions: number[][]; arrivals: number[][] } }).flightObservation;
        const scale = Math.min((element.clientWidth - 24) / course.width, (element.clientHeight - 24) / course.height);
        const ox = (element.clientWidth - course.width * scale) / 2, oy = (element.clientHeight - course.height * scale) / 2;
        return (arrivals ? observation.arrivals : observation.positions).map(([x, y]) => [Number(((x - ox) / scale).toFixed(6)), Number(((y - oy) / scale).toFixed(6))]);
    }, { course, arrivals });
}

test('ordinary bats playback leaves readable time for each flight and draws movement between recorded positions', async ({ page, context, request }) => {
    await request.post('/api/display', { data: { view: 'teams', game: 'bats', focus_team: null } });
    const benchmarks = await (await request.get('/api/bats/benchmarks')).json();
    const recipe = benchmarks.teams[0].default_recipe;
    const { draft } = await (await request.post('/api/preview', { data: { input: `1 E ${recipe.mutation} ${recipe.selection} ${recipe.echo} ${recipe.pace}` } })).json();
    const { run_id } = await (await request.post('/api/run', { data: { draft_id: draft.id, submission: draft } })).json();
    await expect.poll(async () => (await (await request.get(`/api/runs/${run_id}`)).json()).status).toBe('complete');
    await request.post(`/api/runs/${run_id}/control`, { data: { action: 'reset' } });
    await request.post(`/api/runs/${run_id}/control`, { data: { action: 'pause' } });
    const run = await (await request.get(`/api/runs/${run_id}`)).json();
    console.log(JSON.stringify({ duration_ms: run.playback.duration_ms, displayed_generations: run.result.replay_generations, milliseconds_per_flight: run.playback.duration_ms / run.result.replay_generations.length }));
    expect.soft(run.playback.duration_ms / run.result.replay_generations.length).toBeGreaterThanOrEqual(8_000);
    const replay = await (await request.get(`/api/runs/${run_id}/replay?repeat=${run.result.median_repeat_index}&generation=${run.result.replay_generations[0]}`)).json();
    await observeFlight(context);
    await page.goto('/wall');
    await expect(page.locator('.scene-status').first()).toContainText(`Поколение ${run.result.replay_generations[0]}`);
    await page.evaluate(() => { (window as unknown as { flightObservation: { samples: number[][] } }).flightObservation.samples.length = 0; });
    await request.post(`/api/runs/${run_id}/control`, { data: { action: 'resume' } });
    await page.waitForTimeout(450);
    await request.post(`/api/runs/${run_id}/control`, { data: { action: 'pause' } });
    const measured = await page.locator('canvas').first().evaluate((canvas, replay) => {
        const samples = (window as unknown as { flightObservation: { samples: number[][] } }).flightObservation.samples;
        const scale = Math.min((canvas.clientWidth - 24) / replay.course.width, (canvas.clientHeight - 24) / replay.course.height);
        const ox = (canvas.clientWidth - replay.course.width * scale) / 2;
        const oy = (canvas.clientHeight - replay.course.height * scale) / 2;
        const points = replay.individuals.flatMap((individual: { points: number[][] }) => individual.points);
        let offRoute = 0;
        const between = samples.filter(([px, py]) => {
            const x = (px - ox) / scale, y = (py - oy) / scale;
            const onRoute = replay.individuals.some((individual: { points: number[][] }) => individual.points.some(([ax, ay], index, route) => {
                const [bx, by] = route[Math.min(index + 1, route.length - 1)];
                return Math.abs((x - ax) * (by - ay) - (y - ay) * (bx - ax)) < 1e-5
                    && x >= Math.min(ax, bx) - 1e-5 && x <= Math.max(ax, bx) + 1e-5
                    && y >= Math.min(ay, by) - 1e-5 && y <= Math.max(ay, by) + 1e-5;
            }));
            if (!onRoute) offRoute++;
            return !points.some(([rx, ry]: number[]) => Math.abs(x - rx) < 1e-5 && Math.abs(y - ry) < 1e-5);
        }).length;
        return { samples: samples.length, positions_between_recorded_samples: between, positions_off_recorded_route: offRoute };
    }, replay);
    console.log(JSON.stringify(measured));
    expect(measured.samples).toBeGreaterThan(80);
    expect(measured.positions_between_recorded_samples).toBeGreaterThan(80);
    expect(measured.positions_off_recorded_route).toBe(0);
    await request.post(`/api/runs/${run_id}/control`, { data: { action: 'finish' } });
    await expect(page.locator('[data-metric="median"]').first()).toHaveText('80');
    const lastReplay = await (await request.get(`/api/runs/${run_id}/replay?repeat=${run.result.median_repeat_index}&generation=${run.result.replay_generations.at(-1)}`)).json();
    const expectedArrivals = lastReplay.individuals.filter((individual: { arrived: boolean }) => individual.arrived).map((individual: { points: number[][] }) => individual.points.at(-1));
    await expect.poll(() => observedPositions(page.locator('canvas').first(), lastReplay.course, true)).toEqual(expectedArrivals);
});


test('six flying panes retain smooth frames while teacher pause speed reset and result stay shared', async ({ page, context, request }) => {
    await request.post('/api/display', { data: { view: 'teams', game: 'bats', focus_team: null } });
    const benchmarks = await (await request.get('/api/bats/benchmarks')).json();
    const ids = await Promise.all(benchmarks.teams.map(async (team: { team: number; default_recipe: { mutation: number; selection: number; echo: number; pace: number } }) => {
        const r = team.default_recipe;
        const { draft } = await (await request.post('/api/preview', { data: { input: `${team.team} E ${r.mutation} ${r.selection} ${r.echo} ${r.pace}` } })).json();
        return (await (await request.post('/api/run', { data: { draft_id: draft.id, submission: draft } })).json()).run_id;
    }));
    for (const id of ids) await expect.poll(async () => (await (await request.get(`/api/runs/${id}`)).json()).status).toBe('complete');
    await observeFlight(context);
    await page.goto('/');
    const wall = await context.newPage(); await wall.goto('/wall');
    await expect(wall.getByTestId('wall-pane')).toHaveCount(6);
    const runner = page.getByTestId('runner').first();
    const projected = wall.getByTestId('wall-pane').first();
    await runner.getByRole('combobox', { name: 'Скорость команды 1' }).selectOption('2');
    await expect.poll(async () => (await (await request.get(`/api/runs/${ids[0]}`)).json()).playback.speed).toBe(2);
    const frames = await wall.evaluate(() => new Promise<number[]>(resolve => {
        const intervals: number[] = []; let previous = 0;
        function frame(now: number) { if (previous) intervals.push(now - previous); previous = now; if (intervals.length < 90) requestAnimationFrame(frame); else resolve(intervals.sort((a, b) => a - b)); }
        requestAnimationFrame(frame);
    }));
    console.log(JSON.stringify({ six_pane_animation_callback_median_ms: frames[Math.floor(frames.length * .5)], six_pane_animation_callback_p95_ms: frames[Math.floor(frames.length * .95)] }));
    expect(frames[Math.floor(frames.length * .95)]).toBeLessThan(40);
    await runner.getByRole('button', { name: 'Пауза', exact: true }).click();
    await expect(runner.getByRole('button', { name: 'Продолжить', exact: true })).toBeVisible();
    const paused = await (await request.get(`/api/runs/${ids[0]}`)).json();
    expect(paused.playback.paused).toBe(true);
    const course = paused.result.course;
    await expect.poll(async () => {
        const teacher = await observedPositions(runner.locator('canvas'), course);
        const wall = await observedPositions(projected.locator('canvas'), course);
        if (!teacher.length || teacher.length !== wall.length) return Infinity;
        // Canvas transforms have small viewport-dependent floating point rounding.
        return Math.max(...teacher.flatMap((point, i) => point.map((value, axis) => Math.abs(value - wall[i][axis]))));
    }).toBeLessThan(0.0001);
    const frozen = await observedPositions(projected.locator('canvas'), course);
    expect(frozen.length).toBeGreaterThan(0);
    await wall.waitForTimeout(200);
    expect(await observedPositions(projected.locator('canvas'), course)).toEqual(frozen);
    await expect(projected.locator('.run-metrics')).toBeHidden();
    await runner.getByRole('button', { name: 'Сначала', exact: true }).click();
    await runner.getByRole('button', { name: 'Пауза', exact: true }).click();
    const reset = await (await request.get(`/api/runs/${ids[0]}`)).json();
    expect(reset.playback.position_ms).toBeLessThan(500);
    await expect(projected.locator('.scene-status')).toHaveText('Поколение 1');
    await runner.getByRole('button', { name: 'Продолжить', exact: true }).click();
    await expect(runner.getByRole('button', { name: 'Пауза', exact: true })).toBeVisible();
    expect((await (await request.get(`/api/runs/${ids[0]}`)).json()).playback.paused).toBe(false);
    await runner.getByRole('button', { name: 'Результат', exact: true }).click();
    await expect(projected.locator('[data-metric="median"]')).toHaveText('80');
    const finished = await (await request.get(`/api/runs/${ids[0]}`)).json();
    expect(finished.playback.finished).toBe(true);
    expect(finished.playback.position_ms).toBe(finished.playback.duration_ms);
});

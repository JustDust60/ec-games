import { expect, test } from '@playwright/test';

test('four independent learning and ability choices remain editable without cluttering the wall', async ({ page, context, request }) => {
    await request.post('/api/display', { data: { view: 'teams', game: 'bats', focus_team: null } });
    await request.post('/api/preview', { data: { input: '1 E 2 2 2 2' } });
    await page.goto('/');
    const team = page.getByTestId('runner').first();
    await expect(team).toHaveAttribute('data-game', 'bats');
    if (await team.getByRole('button', { name: 'Изменить', exact: true }).isVisible()) await team.getByRole('button', { name: 'Изменить', exact: true }).click();
    for (const name of ['Изменения', 'Родители', 'Эхо', 'Темп']) {
        const choice = team.getByRole('group', { name, exact: true });
        await expect(choice).toBeVisible();
        await expect(choice.getByRole('button')).toHaveCount(3);
    }
    await team.getByRole('group', { name: 'Изменения', exact: true }).getByRole('button').nth(0).click();
    await team.getByRole('group', { name: 'Родители', exact: true }).getByRole('button').nth(2).click();
    await team.getByRole('group', { name: 'Эхо', exact: true }).getByRole('button').nth(0).click();
    await team.getByRole('group', { name: 'Темп', exact: true }).getByRole('button').nth(2).click();
    await page.waitForTimeout(900);
    for (const [name, index] of [['Изменения', 0], ['Родители', 2], ['Эхо', 0], ['Темп', 2]] as const) {
        await expect(team.getByRole('group', { name, exact: true }).getByRole('button').nth(index)).toHaveAttribute('aria-pressed', 'true');
    }
    const wall = await context.newPage();
    await wall.goto('/wall');
    await expect(wall.getByRole('group', { name: 'Эхо', exact: true })).toHaveCount(0);
    await expect(wall.getByTestId('wall-pane')).toHaveCount(6);
});

test('a legacy bats preview leaves both new traits unresolved until explicit teacher choices and Start', async ({ page, request }) => {
    await request.post('/api/display', { data: { view: 'teams', game: 'bats', focus_team: null } });
    await page.goto('/');
    await page.getByRole('textbox', { name: 'Быстрый ввод', exact: true }).fill('2 E 1 3');
    await page.getByRole('button', { name: 'Показать', exact: true }).click();
    const team = page.getByTestId('runner').nth(1);
    await expect(team.locator('.draft-team')).toBeVisible();
    for (const name of ['Эхо', 'Темп']) {
        await expect(team.getByRole('group', { name, exact: true }).locator('[aria-pressed="true"]')).toHaveCount(0);
    }
    const start = team.getByRole('button', { name: 'Старт', exact: true });
    await expect(start).toBeDisabled();
    await team.getByRole('group', { name: 'Эхо', exact: true }).getByRole('button').nth(2).click();
    await expect(start).toBeDisabled();
    await team.getByRole('group', { name: 'Темп', exact: true }).getByRole('button').nth(0).click();
    await expect(start).toBeEnabled();
    const started = page.waitForResponse(response => response.url().endsWith('/api/run') && response.request().method() === 'POST');
    await start.click();
    const response = await started;
    expect(response.status()).toBe(202);
    const { run_id } = await response.json();
    const run = await (await request.get(`/api/runs/${run_id}`)).json();
    expect(run.submission).toMatchObject({ team: 2, mutation: 1, selection: 3, echo: 3, pace: 1 });
});

test('map preparation and per-team replacement live in teacher controls rather than the projected wall', async ({ page, context, request }) => {
    await request.post('/api/display', { data: { view: 'teams', game: 'bats', focus_team: null } });
    for (let team = 1; team <= 6; team++) await request.post('/api/preview', { data: { input: `${team} E 2 2 2 2` } });
    await page.goto('/');
    await page.locator('.map-tools > summary').click();
    await expect(page.getByRole('button', { name: 'Подготовить карты', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Отменить подготовку', exact: true, includeHidden: true })).toBeDisabled();
    for (let team = 1; team <= 6; team++) {
        const pane = page.getByTestId('runner').nth(team - 1);
        await pane.getByText('Карта', { exact: true }).click();
        await expect(pane.getByRole('button', { name: `Новая карта для команды ${team}`, exact: true })).toBeVisible();
    }
    const wall = await context.newPage();
    await wall.goto('/wall');
    await expect(wall.getByRole('button', { name: 'Подготовить карты', exact: true })).toHaveCount(0);
    await expect(wall.getByRole('button', { name: 'Новая карта для команды 1', exact: true })).toHaveCount(0);
});

test('the bats lesson explains actual sensing and inherited controller values rather than timed movement arrows', async ({ page, request }) => {
    await request.post('/api/display', { data: { view: 'demo', demo: { kind: 'bats', stage: 0, motion: false, playing: false, loop: true } } });
    const started = page.waitForResponse(response => response.url().endsWith('/api/demos/bats') && response.request().method() === 'POST');
    await page.goto('/demo');
    const { run_id } = await (await started).json();
    await expect.poll(async () => (await (await request.get(`/api/runs/${run_id}`)).json()).status).toBe('complete');
    const run = await (await request.get(`/api/runs/${run_id}`)).json();
    expect(['rules', 'recurrent']).toContain(run.result.controller?.kind);
    await expect(page.locator('.demo-description')).toContainText('слыш');
    await expect(page.locator('.demo-senses')).toBeVisible();
    const firstReplay = await (await request.get(`/api/runs/${run_id}/replay?repeat=${run.result.median_repeat_index}&generation=${run.result.demo_generations[0]}`)).json();
    expect(firstReplay.leader_trace.memory_initial).toBe(0);
    await expect(page.locator('.demo-senses')).toHaveAttribute('data-memory-cells', String(firstReplay.leader_trace.observations[0].memory_cells));
    await expect(page.locator('.demo-senses')).toHaveAttribute('data-echo-range', String(firstReplay.leader_trace.observations[0].echo_range));
    await page.getByRole('button', { name: 'Дальше', exact: true }).click();
    await page.getByRole('button', { name: 'Дальше', exact: true }).click();
    const generation = run.result.demo_generations[2];
    const replay = await (await request.get(`/api/runs/${run_id}/replay?repeat=${run.result.median_repeat_index}&generation=${generation}`)).json();
    await expect(page.getByTestId('breeding-example')).toBeVisible();
    await expect(page.locator('.gene-panel')).not.toContainText('Часть плана: шаги');
    const sample = page.locator('.gene-panel [data-gene-index]').first();
    await expect(sample).toBeVisible();
    const index = Number(await sample.getAttribute('data-gene-index'));
    const values = await page.locator(`.gene-panel [data-row="2"][data-gene-index="${index}"]`).getAttribute('data-gene-value');
    expect(Number(values)).toBe(replay.breeding_example.child_genome.values[index]);
    await expect(page.getByRole('button', { name: 'Повторять', exact: true })).toBeDisabled();
});

test('reopening a running team and editing preserves all four choices from its actual submission', async ({ page, request }) => {
    await request.post('/api/display', { data: { view: 'teams', game: 'bats', focus_team: null } });
    const { draft } = await (await request.post('/api/preview', { data: { input: '5 E 1 3 1 3' } })).json();
    const { run_id } = await (await request.post('/api/run', { data: { draft_id: draft.id, submission: draft } })).json();
    await expect.poll(async () => (await (await request.get(`/api/runs/${run_id}`)).json()).status).toBe('complete');
    await page.goto('/');
    const team = page.getByTestId('runner').nth(4);
    await team.getByRole('button', { name: 'Изменить', exact: true }).click();
    for (const [name, index] of [['Изменения', 0], ['Родители', 2], ['Эхо', 0], ['Темп', 2]] as const) {
        await expect(team.getByRole('group', { name, exact: true }).getByRole('button').nth(index)).toHaveAttribute('aria-pressed', 'true');
    }
});

test('replacing one team map changes its future assignment and preserves every current replay and other team map', async ({ page, request }) => {
    await request.post('/api/display', { data: { view: 'teams', game: 'bats', focus_team: null } });
    const before = await (await request.get('/api/state')).json();
    expect(before.settings.courses).toHaveLength(6);
    expect(new Set(before.settings.courses.map((course: { id: string }) => course.id)).size).toBe(6);
    const { draft } = await (await request.post('/api/preview', { data: { input: '3 E 2 2 2 2' } })).json();
    const { run_id } = await (await request.post('/api/run', { data: { draft_id: draft.id, submission: draft } })).json();
    await expect.poll(async () => (await (await request.get(`/api/runs/${run_id}`)).json()).status).toBe('complete');
    const original = await (await request.get(`/api/runs/${run_id}`)).json();
    await request.post('/api/preview', { data: { input: '1 E 2 2 2 2' } });
    await page.goto('/');
    const team = page.getByTestId('runner').nth(2);
    await expect(team.getByRole('button', { name: 'Изменить', exact: true })).toBeVisible();
    await team.getByText('Карта', { exact: true }).click();
    await expect(team.locator('.course-description')).toContainText(String(original.result.course.seed));
    let release!: () => void, received!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    const serverReceived = new Promise<void>(resolve => { received = resolve; });
    await page.route('**/api/settings/maze', async route => {
        const response = await route.fetch();
        received();
        await gate;
        await route.fulfill({ response });
    });
    const previousDetails = await team.locator('.course-description').textContent();
    const changed = page.waitForResponse(response => response.url().endsWith('/api/settings/maze') && response.request().method() === 'POST');
    await team.getByRole('button', { name: 'Новая карта для команды 3', exact: true }).click();
    try {
        await serverReceived;
        await page.waitForTimeout(900);
        await expect(team.locator('.course-description')).toHaveText(previousDetails!);
        await expect(team.getByRole('button', { name: 'Новая карта для команды 3', exact: true })).toBeDisabled();
        await expect(page.getByTestId('runner').first().getByRole('button', { name: 'Старт', exact: true })).toBeDisabled();
    } finally { release(); }
    expect((await changed).status()).toBe(200);
    const after = await (await request.get('/api/state')).json();
    expect(after.settings.courses[2].id).not.toBe(before.settings.courses[2].id);
    for (const index of [0, 1, 3, 4, 5]) expect(after.settings.courses[index]).toEqual(before.settings.courses[index]);
    expect((await (await request.get(`/api/runs/${run_id}`)).json()).result).toEqual(original.result);
    await expect(team.locator('.course-description')).toContainText('Для следующего запуска');
    await expect(team.locator('.course-description')).toContainText(String(after.settings.courses[2].seed));
});

test('preparing and cancelling new maps shows real progress while assignments and local choices remain unchanged', async ({ page, request }) => {
    await request.post('/api/display', { data: { view: 'teams', game: 'bats', focus_team: null } });
    const before = await (await request.get('/api/state')).json();
    await page.goto('/');
    const team = page.getByTestId('runner').first();
    if (await team.getByRole('button', { name: 'Изменить', exact: true }).isVisible()) await team.getByRole('button', { name: 'Изменить', exact: true }).click();
    await team.getByRole('group', { name: 'Эхо', exact: true }).getByRole('button').nth(2).click();
    await team.getByRole('group', { name: 'Темп', exact: true }).getByRole('button').nth(0).click();
    await page.locator('.map-tools > summary').click();
    const preparing = page.waitForResponse(response => response.url().endsWith('/api/settings/maps/prepare') && response.request().method() === 'POST');
    await page.getByRole('button', { name: 'Подготовить карты', exact: true }).click();
    const response = await preparing;
    expect([200, 202]).toContain(response.status());
    const { job } = await response.json();
    expect(job.id).toBeTruthy();
    await expect(page.locator('.map-job')).toBeVisible();
    await expect(page.locator('.map-progress')).toBeVisible();
    const cancel = page.getByRole('button', { name: 'Отменить подготовку', exact: true });
    await expect(cancel).toBeEnabled();
    await cancel.click();
    await expect(page.locator('.map-job')).toHaveAttribute('data-status', 'cancelled');
    await expect(page.locator('.map-job')).toContainText(/отмен|остановлена/);
    const after = await (await request.get('/api/state')).json();
    expect(after.settings.courses).toEqual(before.settings.courses);
    await expect(team.getByRole('group', { name: 'Эхо', exact: true }).getByRole('button').nth(2)).toHaveAttribute('aria-pressed', 'true');
    await expect(team.getByRole('group', { name: 'Темп', exact: true }).getByRole('button').nth(0)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: 'Подготовить карты', exact: true })).toBeEnabled();
});

test('controller inheritance labels remain readable in a smaller teacher window and phone-sized view', async ({ page, request }) => {
    await request.post('/api/display', { data: { view: 'demo', demo: { kind: 'bats', stage: 2, motion: false, playing: false, loop: true } } });
    for (const viewport of [{ width: 900, height: 600 }, { width: 390, height: 844 }]) {
        await page.setViewportSize(viewport);
        await page.goto('/demo');
        await expect(page.getByTestId('breeding-example')).toBeVisible();
        const sizes = await page.locator('.gene-panel svg text').evaluateAll(nodes => nodes.map(node => {
            const text = node as SVGTextElement;
            const transform = text.getScreenCTM()!;
            return parseFloat(getComputedStyle(text).fontSize) * Math.hypot(transform.a, transform.b);
        }));
        expect(sizes.length).toBeGreaterThan(3);
        expect(Math.min(...sizes)).toBeGreaterThanOrEqual(12);
        const next = await page.getByRole('button', { name: 'Дальше', exact: true }).boundingBox();
        expect(next!.y + next!.height).toBeLessThanOrEqual(viewport.height);
    }
});


test('the terminal teaching flight hides sensors once no actual observation exists for the displayed step', async ({ page, request }) => {
    await request.post('/api/display', { data: { view: 'demo', demo: { kind: 'bats', stage: 1, motion: false, playing: false, loop: true } } });
    const started = page.waitForResponse(response => response.url().endsWith('/api/demos/bats') && response.request().method() === 'POST');
    await page.goto('/demo');
    const { run_id } = await (await started).json();
    await expect.poll(async () => (await (await request.get(`/api/runs/${run_id}`)).json()).status).toBe('complete');
    const run = await (await request.get(`/api/runs/${run_id}`)).json();
    const replay = await (await request.get(`/api/runs/${run_id}/replay?repeat=${run.result.median_repeat_index}&generation=${run.result.demo_generations[1]}`)).json();
    expect(replay.leader_trace.observations.at(-1).tick).toBeLessThan(replay.horizon);
    await expect(page.locator('.demo-step')).toContainText(String(run.result.demo_generations[1]));
    await expect(page.locator('.demo-senses')).toBeHidden();
    await expect(page.locator('.demo-board canvas')).toBeVisible();
});

test('a map-preparation connection failure preserves choices and clears after a successful explicit retry', async ({ page, request }) => {
    await request.post('/api/display', { data: { view: 'teams', game: 'bats', focus_team: null } });
    const before = await (await request.get('/api/state')).json();
    await page.goto('/');
    const team = page.getByTestId('runner').first();
    if (await team.getByRole('button', { name: 'Изменить', exact: true }).isVisible()) await team.getByRole('button', { name: 'Изменить', exact: true }).click();
    await team.getByRole('group', { name: 'Темп', exact: true }).getByRole('button').nth(0).click();
    await page.locator('.map-tools > summary').click();
    let abortOnce = true;
    await page.route('**/api/settings/maps/prepare', route => {
        if (route.request().method() === 'POST' && abortOnce) { abortOnce = false; return route.abort('connectionfailed'); }
        return route.continue();
    });
    const prepare = page.getByRole('button', { name: 'Подготовить карты', exact: true });
    await prepare.click();
    await expect(page.locator('.global-notice')).toBeVisible();
    await expect(prepare).toBeEnabled();
    expect((await (await request.get('/api/state')).json()).settings.courses).toEqual(before.settings.courses);
    await expect(team.getByRole('group', { name: 'Темп', exact: true }).getByRole('button').nth(0)).toHaveAttribute('aria-pressed', 'true');
    try {
        await prepare.click();
        await expect(page.locator('.map-job')).toHaveAttribute('data-status', /queued|running/);
        await expect(page.locator('.global-notice')).toBeHidden();
    } finally { await request.post('/api/settings/maps/cancel', { data: {} }); }
});

test('audited shared starts keep current runs and editable choices while their actual accepted response is pending', async ({ page, request }) => {
    await request.post('/api/display', { data: { view: 'teams', game: 'bats', focus_team: null } });
    const before = await (await request.get('/api/state')).json();
    expect(before.settings.qualified_start_sets).toHaveLength(3);
    const { draft } = await (await request.post('/api/preview', { data: { input: '6 E 2 2 2 2' } })).json();
    const { run_id } = await (await request.post('/api/run', { data: { draft_id: draft.id, submission: draft } })).json();
    await expect.poll(async () => (await (await request.get(`/api/runs/${run_id}`)).json()).status).toBe('complete');
    const original = await (await request.get(`/api/runs/${run_id}`)).json();
    await request.post('/api/preview', { data: { input: '1 E 2 2 2 2' } });
    await page.goto('/');
    const team = page.getByTestId('runner').first();
    await expect(team.getByRole('button', { name: 'Старт', exact: true })).toBeEnabled();
    let release!: () => void, received!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    const serverReceived = new Promise<void>(resolve => { received = resolve; });
    await page.route('**/api/settings/shuffle', async route => {
        const response = await route.fetch();
        received();
        await gate;
        await route.fulfill({ response });
    });
    const changed = page.waitForResponse(response => response.url().endsWith('/api/settings/shuffle') && response.request().method() === 'POST');
    await page.getByRole('button', { name: 'Новые старты', exact: true }).click();
    try {
        await serverReceived;
        await expect(page.getByRole('button', { name: 'Проверяем старты…', exact: true })).toBeDisabled();
        await expect(team.getByRole('button', { name: 'Старт', exact: true })).toBeDisabled();
        await expect(page.getByRole('combobox', { name: 'Голод', exact: true })).toBeDisabled();
        await team.getByRole('group', { name: 'Эхо', exact: true }).getByRole('button').nth(2).click();
        await page.waitForTimeout(900);
        expect((await (await request.get(`/api/runs/${run_id}`)).json()).result).toEqual(original.result);
    } finally { release(); }
    expect((await changed).status()).toBe(200);
    await expect(page.getByRole('button', { name: 'Новые старты', exact: true })).toBeEnabled();
    await expect(team.getByRole('button', { name: 'Старт', exact: true })).toBeEnabled();
    await expect(team.getByRole('group', { name: 'Эхо', exact: true }).getByRole('button').nth(2)).toHaveAttribute('aria-pressed', 'true');
    const after = await (await request.get('/api/state')).json();
    expect(after.settings.seeds).not.toEqual(before.settings.seeds);
    expect(before.settings.qualified_start_sets).toContainEqual(after.settings.seeds);
    expect(after.settings.courses).toEqual(before.settings.courses);
    expect((await (await request.get(`/api/runs/${run_id}`)).json()).result).toEqual(original.result);
});

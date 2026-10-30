import { expect, test } from './support/isolated-runtime';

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
        const unaffected = page.getByTestId('runner').first().getByRole('button', { name: 'Старт', exact: true });
        await expect(unaffected).toBeEnabled();
        const started = page.waitForResponse(response => response.url().endsWith('/api/run') && response.request().method() === 'POST');
        await unaffected.click();
        const launch = await started;
        expect(launch.status()).toBe(202);
        const { run_id: unaffectedRun } = await launch.json();
        await expect.poll(async () => (await (await request.get(`/api/runs/${unaffectedRun}`)).json()).status).toBe('complete');
        const actual = await (await request.get(`/api/runs/${unaffectedRun}`)).json();
        expect(actual.result.course).toEqual(before.settings.courses[0]);
    } finally { release(); }
    expect((await changed).status()).toBe(200);
    const after = await (await request.get('/api/state')).json();
    expect(after.settings.courses[2].id).not.toBe(before.settings.courses[2].id);
    for (const index of [0, 1, 3, 4, 5]) expect(after.settings.courses[index]).toEqual(before.settings.courses[index]);
    expect((await (await request.get(`/api/runs/${run_id}`)).json()).result).toEqual(original.result);
    await expect(team.locator('.course-description')).toContainText('Для следующего запуска');
    await expect(team.locator('.course-description')).toContainText(String(after.settings.courses[2].seed));
});

test('a pending Start keeps its confirmed settings through preview and launch without blocking another team', async ({ page, request }) => {
    await request.post('/api/display', { data: { view: 'teams', game: 'bats', focus_team: null } });
    const { draft } = await (await request.post('/api/preview', { data: { input: '1 E 2 2 2 2' } })).json();
    const { run_id } = await (await request.post('/api/run', { data: { draft_id: draft.id, submission: draft } })).json();
    await expect.poll(async () => (await (await request.get(`/api/runs/${run_id}`)).json()).status).toBe('complete');
    await request.post('/api/preview', { data: { input: '2 E 2 2 2 2' } });
    await page.goto('/');
    const team = page.getByTestId('runner').first();
    const other = page.getByTestId('runner').nth(1);
    await team.getByRole('button', { name: 'Изменить', exact: true }).click();
    await team.getByText('Карта', { exact: true }).click();
    await other.getByText('Карта', { exact: true }).click();
    await page.locator('.map-tools > summary').click();
    await page.locator('.bats-target > summary').click();
    const before = await (await request.get('/api/state')).json();
    let releasePreview!: () => void, previewSeen!: () => void;
    let releaseRun!: () => void, runSeen!: () => void;
    const previewGate = new Promise<void>(resolve => { releasePreview = resolve; });
    const previewReceived = new Promise<void>(resolve => { previewSeen = resolve; });
    const runGate = new Promise<void>(resolve => { releaseRun = resolve; });
    const runReceived = new Promise<void>(resolve => { runSeen = resolve; });
    await page.route('**/api/preview', async route => {
        if (route.request().postDataJSON()?.submission?.team !== 1) { await route.continue(); return; }
        const response = await route.fetch();
        previewSeen();
        await previewGate;
        await route.fulfill({ response });
    });
    await page.route('**/api/run', async route => {
        if (route.request().postDataJSON()?.submission?.team !== 1) { await route.continue(); return; }
        const response = await route.fetch();
        runSeen();
        await runGate;
        await route.fulfill({ response });
    });
    const started = page.waitForResponse(response => response.url().endsWith('/api/run') && response.request().postDataJSON()?.submission?.team === 1);
    try {
        await team.getByRole('button', { name: 'Старт', exact: true }).click();
        await previewReceived;
        for (const control of [team.getByRole('button', { name: 'Новая карта для команды 1', exact: true }),
            page.getByRole('button', { name: 'Новые старты', exact: true }),
            page.getByRole('button', { name: 'Новые карты всем', exact: true }),
            page.getByRole('combobox', { name: 'Голод', exact: true }),
            page.getByRole('spinbutton', { name: 'Цель: мышей у выхода', exact: true }),
            page.getByRole('button', { name: 'Задать', exact: true })]) await expect(control).toBeDisabled();
        await expect(other.getByRole('button', { name: 'Старт', exact: true })).toBeEnabled();
        const mapChanged = page.waitForResponse(response => response.url().endsWith('/api/settings/maze') && response.request().method() === 'POST');
        await other.getByRole('button', { name: 'Новая карта для команды 2', exact: true }).click();
        expect((await mapChanged).status()).toBe(200);
        const afterOtherMap = await (await request.get('/api/state')).json();
        expect(afterOtherMap.settings.courses[0]).toEqual(before.settings.courses[0]);
        expect(afterOtherMap.settings.courses[1].id).not.toBe(before.settings.courses[1].id);
        const otherStarted = page.waitForResponse(response => response.url().endsWith('/api/run') && response.request().postDataJSON()?.submission?.team === 2);
        await other.getByRole('button', { name: 'Старт', exact: true }).click();
        expect((await otherStarted).status()).toBe(202);
        releasePreview();
        await runReceived;
        await expect(team.getByRole('button', { name: 'Новая карта для команды 1', exact: true })).toBeDisabled();
        await expect(page.getByRole('button', { name: 'Новые старты', exact: true })).toBeDisabled();
        await expect(page.getByRole('combobox', { name: 'Голод', exact: true })).toBeDisabled();
    } finally { releasePreview(); releaseRun(); }
    const response = await started;
    expect(response.status()).toBe(202);
    const { run_id: confirmedRun } = await response.json();
    await expect.poll(async () => (await (await request.get(`/api/runs/${confirmedRun}`)).json()).status).toBe('complete');
    const actual = await (await request.get(`/api/runs/${confirmedRun}`)).json();
    expect(actual.result.course).toEqual(before.settings.courses[0]);
    expect(actual.result.seeds).toEqual(before.settings.seeds);
    expect(actual.result.course.hunger).toEqual(before.settings.courses[0].hunger);
    expect(actual.result.target_arrivals).toEqual(before.settings.target);
    await expect(page.getByRole('button', { name: 'Новые старты', exact: true })).toBeEnabled();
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

test('preparation and cancellation acknowledgments keep ordinary Starts available', async ({ page, request }) => {
    await request.post('/api/display', { data: { view: 'teams', game: 'bats', focus_team: null } });
    for (const team of [1, 2]) await request.post('/api/preview', { data: { input: `${team} E 2 2 2 2` } });
    const before = await (await request.get('/api/state')).json();
    await page.goto('/');
    await page.locator('.map-tools > summary').click();
    let releasePrepare!: () => void, prepareSeen!: () => void;
    let releaseCancel!: () => void, cancelSeen!: () => void;
    const prepareGate = new Promise<void>(resolve => { releasePrepare = resolve; });
    const prepareReceived = new Promise<void>(resolve => { prepareSeen = resolve; });
    const cancelGate = new Promise<void>(resolve => { releaseCancel = resolve; });
    const cancelReceived = new Promise<void>(resolve => { cancelSeen = resolve; });
    await page.route('**/api/settings/maps/prepare', async route => {
        if (route.request().method() !== 'POST') { await route.continue(); return; }
        const response = await route.fetch();
        prepareSeen();
        await prepareGate;
        await route.fulfill({ response });
    });
    await page.route('**/api/settings/maps/cancel', async route => {
        const response = await route.fetch();
        cancelSeen();
        await cancelGate;
        await route.fulfill({ response });
    });
    async function startTeam(team: number) {
        const start = page.getByTestId('runner').nth(team - 1).getByRole('button', { name: 'Старт', exact: true });
        await expect(start).toBeEnabled();
        const started = page.waitForResponse(response => response.url().endsWith('/api/run') && response.request().postDataJSON()?.submission?.team === team);
        await start.click();
        const response = await started;
        expect(response.status()).toBe(202);
        const { run_id } = await response.json();
        await expect.poll(async () => (await (await request.get(`/api/runs/${run_id}`)).json()).status).toBe('complete');
        expect((await (await request.get(`/api/runs/${run_id}`)).json()).result.course).toEqual(before.settings.courses[team - 1]);
    }
    try {
        await page.getByRole('button', { name: 'Подготовить карты', exact: true }).click();
        await prepareReceived;
        await startTeam(1);
        releasePrepare();
        const cancel = page.getByRole('button', { name: 'Отменить подготовку', exact: true });
        await expect(cancel).toBeEnabled();
        await cancel.click();
        await cancelReceived;
        await startTeam(2);
        releaseCancel();
        await expect(page.locator('.map-job')).toHaveAttribute('data-status', 'cancelled');
        expect((await (await request.get('/api/state')).json()).settings.courses).toEqual(before.settings.courses);
    } finally {
        releasePrepare(); releaseCancel();
        await request.post('/api/settings/maps/cancel', { data: {} });
    }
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

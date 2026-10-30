import { expect, test } from '@playwright/test';
import { resolve } from 'node:path';

test('a weak cell stays empty, blocks Start and can be explicitly confirmed empty once', async ({ page, request }) => {
    await request.post('/api/display', { data: { view: 'teams', game: 'life', focus_team: null } });
    await page.goto('/');
    const uploaded = page.waitForResponse(r => r.url().endsWith('/api/scans'));
    await page.locator('#desktop-photo').setInputFiles(resolve('../tests/fixtures/local-uncertain.png'));
    expect((await uploaded).status()).toBe(200);
    const runner = page.getByTestId('runner').nth(2);
    const start = runner.getByRole('button', { name: 'Старт', exact: true });
    await expect(runner.getByRole('button', { name: 'A1', exact: true })).toHaveAttribute('aria-pressed', 'false');
    await expect(start).toBeDisabled();
    await expect(runner.getByRole('button', { name: 'A1', exact: true })).toHaveAttribute('data-unresolved', 'true');
    await expect(runner.locator('.runner-warning')).toBeHidden();
    await runner.getByRole('button', { name: 'Оставить пустыми', exact: true }).click();
    await expect(start).toBeEnabled();
    const response = page.waitForResponse(r => r.url().endsWith('/api/run') && r.request().method() === 'POST');
    await start.click();
    const result = await response;
    expect(result.status()).toBe(202);
    expect(result.request().postDataJSON().reviewed_fields).toEqual(['A1']);
    expect(result.request().postDataJSON().submission.cells).not.toContainEqual([0,0]);
});

test('the real clear Life photo needs no edits and exactly one Start', async ({ page, request }) => {
    test.skip(!process.env.DB2_REAL_PHOTO, 'Private development photograph is supplied locally only.');
    await request.post('/api/display', { data: { view: 'teams', game: 'life', focus_team: null } });
    await page.goto('/');
    const scanned = page.waitForResponse(r => r.url().endsWith('/api/scans'));
    await page.locator('#desktop-photo').setInputFiles(process.env.DB2_REAL_PHOTO!);
    const response = await scanned;
    expect(response.status()).toBe(200);
    const { draft } = await response.json();
    expect(draft.team).toBe(1);
    expect(draft.cells).toEqual([[2,2],[5,2],[1,3],[1,4],[5,4],[1,5],[2,5],[3,5],[4,5]]);
    expect(draft.unresolved_fields).toEqual([]);
    expect(draft.warnings).toEqual([]);
    const runner = page.getByTestId('runner').first();
    await expect(runner.locator('.scan-review')).toBeHidden();
    await expect(runner.locator('.seed-cell[aria-pressed="true"]')).toHaveCount(9);
    let starts = 0;
    page.on('request', r => { if (r.url().endsWith('/api/run') && r.method() === 'POST') starts++; });
    const started = page.waitForResponse(r => r.url().endsWith('/api/run'));
    await runner.getByRole('button', { name: 'Старт', exact: true }).click();
    expect((await started).status()).toBe(202);
    expect(starts).toBe(1);
});

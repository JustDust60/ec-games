import { expect, test } from '@playwright/test';
import { resolve } from 'node:path';

test.beforeEach(async ({ request }) => {
    await request.post('/api/display', { data: { view: 'teams', game: 'life', focus_team: null, demo: { kind: 'life', preset: 'P1', stage: 0, motion: false, playing: false, loop: true } } });
});

test('a pending sheet can switch games in either direction and Start confirms the active editor', async ({ page }) => {
    await page.goto('/');
    const third = page.getByTestId('runner').nth(2);
    await page.getByRole('textbox', { name: 'Быстрый ввод' }).fill('3 L P6');
    await page.getByRole('button', { name: 'Показать', exact: true }).click();
    await expect(third.getByRole('button', { name: 'C4', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'Летучие мыши', exact: true }).click();
    let response = page.waitForResponse(response => response.url().endsWith('/api/run') && response.request().method() === 'POST');
    await third.getByRole('button', { name: 'Старт', exact: true }).click();
    expect((await response).status()).toBe(202);
    await expect(third.getByRole('button', { name: 'Результат', exact: true })).toBeVisible();
    await page.getByRole('textbox', { name: 'Быстрый ввод' }).fill('3 E 1 1');
    await page.getByRole('button', { name: 'Показать', exact: true }).click();
    await page.getByRole('button', { name: 'Жизнь', exact: true }).click();
    await third.getByRole('combobox', { name: 'Паттерн команды 3' }).selectOption('P3');
    response = page.waitForResponse(response => response.url().endsWith('/api/run') && response.request().method() === 'POST');
    await third.getByRole('button', { name: 'Старт', exact: true }).click();
    expect((await response).status()).toBe(202);
    await expect(third.getByRole('button', { name: 'Результат', exact: true })).toBeVisible();
});

for (const fixture of ['bats-missing.png', 'bats-conflicting.png']) test(`uncertain scanned bats choices stay unresolved until the teacher explicitly corrects both (${fixture})`, async ({ page }) => {
    await page.goto('/');
    await page.locator('#desktop-photo').setInputFiles(resolve('../tests/fixtures', fixture));
    const fourth = page.getByTestId('runner').nth(3);
    await expect(fourth.locator('.runner-warning')).toContainText('Выберите', { timeout: 20000 });
    await expect(fourth.locator('.choice-button[aria-pressed="true"]')).toHaveCount(0);
    await expect(fourth.getByRole('button', { name: 'Старт', exact: true })).toBeDisabled();
    await fourth.getByRole('button', { name: 'Средние', exact: true }).click();
    await expect(fourth.getByRole('button', { name: 'Старт', exact: true })).toBeDisabled();
    await fourth.getByRole('button', { name: 'Из 20 лучших', exact: true }).click();
    await expect(fourth.getByRole('button', { name: 'Старт', exact: true })).toBeEnabled();
    await fourth.getByRole('button', { name: 'Старт', exact: true }).click();
    await expect(fourth.getByRole('button', { name: 'Результат', exact: true })).toBeVisible();
});

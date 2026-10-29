import { expect, test } from '@playwright/test';
import { resolve } from 'node:path';

test.beforeEach(async ({ request }) => {
    await request.post('/api/display', { data: { view: 'teams', game: 'life', focus_team: null } });
});

test('local paper edits survive polling and game switching', async ({ page }) => {
    await page.goto('/');
    const fourth = page.getByTestId('runner').nth(3);
    await page.waitForTimeout(500);
    if (await fourth.getByRole('button', { name: 'Изменить', exact: true }).isVisible()) await fourth.getByRole('button', { name: 'Изменить', exact: true }).click();
    await fourth.getByRole('button', { name: 'Очистить', exact: true }).click();
    await fourth.getByRole('button', { name: 'C4', exact: true }).click();
    await page.waitForTimeout(900);
    await expect(fourth.getByRole('button', { name: 'C4', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'Летучие мыши', exact: true }).click();
    await page.getByRole('button', { name: 'Жизнь', exact: true }).click();
    await expect(fourth.getByRole('button', { name: 'C4', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('an uncertain uploaded team is explicitly assigned without starting a run', async ({ page }) => {
    await page.goto('/');
    const before = await (await page.request.get('/api/state')).json();
    await page.locator('#desktop-photo').setInputFiles(resolve('../tests/fixtures/multiple-team.png'));
    await expect(page.locator('.unassigned-entry')).toHaveCount(1, { timeout: 20000 });
    await page.getByRole('combobox', { name: 'Команда для бланка' }).selectOption('5');
    await page.getByRole('button', { name: 'Передать', exact: true }).click();
    const fifth = page.getByTestId('runner').nth(4);
    await expect(fifth.locator('.run-status')).toHaveText('Бланк готов');
    const after = await (await page.request.get('/api/state')).json();
    expect(after.teams[4].run?.id).toBe(before.teams[4].run?.id);
});

test('an oversized photo is rejected before upload', async ({ page }) => {
    await page.goto('/capture');
    let uploads=0;
    page.on('request',request=>{if(request.method()==='POST'&&request.url().includes('/api/scans'))uploads++;});
    await page.locator('#photo-file').setInputFiles({ name:'large.png',mimeType:'image/png',buffer:Buffer.alloc(15*1024*1024+1) });
    await expect(page.locator('.capture-status')).toContainText('не больше 15 МБ');
    expect(uploads).toBe(0);
});

test('a delayed real state snapshot cannot erase a new preview or its local corrections', async ({ page }) => {
    await page.request.post('/api/preview',{data:{input:'4 L P6'}});
    await page.goto('/');
    const fourth=page.getByTestId('runner').nth(3);
    await expect(fourth.getByRole('button',{name:'C4',exact:true})).toHaveAttribute('aria-pressed','true');
    let release!:()=>void;let captured!:()=>void;
    const gate=new Promise<void>(resolve=>{release=resolve;});
    const capturedState=new Promise<void>(resolve=>{captured=resolve;});
    let held=false;
    await page.route('**/api/state',async route=>{if(held){await route.continue();return;}held=true;const response=await route.fetch();captured();await gate;await route.fulfill({response});});
    try{
        await capturedState;
        await page.getByRole('textbox',{name:'Быстрый ввод'}).fill('4 L D3 D4 D5');
        await page.getByRole('button',{name:'Показать',exact:true}).click();
        await expect(fourth.getByRole('button',{name:'D3',exact:true})).toHaveAttribute('aria-pressed','true');
        await fourth.getByRole('button',{name:'E3',exact:true}).click();
        release();await page.waitForTimeout(1000);
        await expect(fourth.getByRole('button',{name:'C4',exact:true})).toHaveAttribute('aria-pressed','false');
        await expect(fourth.getByRole('button',{name:'E3',exact:true})).toHaveAttribute('aria-pressed','true');
    }finally{release();}
});

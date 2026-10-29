import { expect, test } from '@playwright/test';

test('castle art is locally available to an offline browser', async ({ page }) => {
    await page.goto('/');
    // These are the public runtime assets: a missing deployment file must fail.
    const images = await page.evaluate(async () => {
        const paths = ['/art/castle.png', '/art/bat.png', '/art/torch.png'];
        return Promise.all(paths.map(async path => {
            const image = new Image();
            image.src = path;
            await image.decode();
            return { path, width: image.naturalWidth, height: image.naturalHeight };
        }));
    });
    expect(images.every(image => image.width > 0 && image.height > 0)).toBe(true);
    await page.context().setOffline(true);
    const visible = await page.evaluate(async () => {
        const canvas = document.createElement('canvas');
        canvas.width = 192;
        canvas.height = 32;
        document.body.append(canvas);
        const context = canvas.getContext('2d')!;
        const image = new Image();
        image.src = '/art/torch.png';
        await image.decode();
        context.drawImage(image, 0, 0);
        return [...context.getImageData(0, 0, 192, 32).data].some((value, index) => index % 4 === 3 && value > 0);
    });
    expect(visible).toBe(true);
});

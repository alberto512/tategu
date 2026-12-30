/**
 * `make look name=StateLine`: one picture with all the examples of a component in the three
 * themes, light and dark, on a phone and with letters twice as large. The catalogue has to be on.
 */
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const root = join(import.meta.dirname, '..');
const name = process.argv[2] ?? '';
const address = process.env.LOOK_URL ?? 'http://127.0.0.1:47910';
const screens = join(root, 'catalogue/src/screens');
if (
    !existsSync(join(root, `catalogue/src/examples/${name}.astro`)) &&
    !existsSync(join(screens, `${name}.astro`))
)
    throw new Error(`"${name}" is not a component nor a screen. As in: make look name=Button`);
const slug = name.replace(/(?<=[a-z])(?=[A-Z])/g, '-').toLowerCase();
const path = existsSync(join(root, `catalogue/src/examples/${name}.astro`))
    ? `/preview/${slug}/all`
    : `/preview/screens/${slug}`;

const views = ['light', 'dark'].flatMap((mode) => [
    ...['plain', 'dense', 'soft'].map((theme) => ({ theme, mode, width: 900, size: 100 })),
    { theme: 'plain', mode, width: 390, size: 100 },
    { theme: 'plain', mode, width: 390, size: 200 },
]);
const browser = await chromium.launch();
const shots: string[] = [];
for (const { theme, mode, width, size } of views) {
    const page = await browser.newPage({ viewport: { width, height: 800 } });
    await page.goto(`${address}${path}?theme=${theme}&mode=${mode}`);
    await page.evaluate((size) => {
        document.documentElement.style.setProperty('font-size', `${size}%`);
    }, size);
    // What enters has arrived.
    await page.waitForTimeout(700);
    const picture = (await page.screenshot({ fullPage: true })).toString('base64');
    shots.push(
        `<figure>${theme}, ${mode}, ${width} px, ${size} %<br><img width="${width * 0.6}" src="data:image/png;base64,${picture}"></figure>`,
    );
    await page.close();
}
const sheet = await browser.newPage({ viewport: { width: 2230, height: 800 } });
await sheet.setContent(
    `<style>body{display:flex;flex-wrap:wrap;gap:12px;align-items:start;background:#888;font:12px sans-serif}figure{margin:0}</style>${shots.join('')}`,
);
const folder = join(root, 'node_modules/.cache/look');
mkdirSync(folder, { recursive: true });
const file = join(folder, `${slug}.png`);
await sheet.screenshot({ path: file, fullPage: true });
await browser.close();
console.log(file);

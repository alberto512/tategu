import { readdirSync, readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { heavyIn, tiesIn } from './styles';
import { test as base, components, expect, screens, settled } from './test';

/**
 * One window for all of them, and one phone. A new one for each page loads everything again,
 * and that was half of the time. After a fault, Playwright opens others.
 */
const test = base.extend<object, { desk: Page; phone: Page }>({
    desk: [
        async ({ browser }, use, { project }) => {
            const context = await browser.newContext(project.use);
            await use(await context.newPage());
            await context.close();
        },
        { scope: 'worker' },
    ],
    phone: [
        async ({ browser }, use, { project }) => {
            const context = await browser.newContext({
                ...project.use,
                hasTouch: true,
                isMobile: true,
                viewport: { width: 390, height: 844 },
            });
            await use(await context.newPage());
            await context.close();
        },
        { scope: 'worker' },
    ],
    page: async ({ desk }, use) => {
        await desk.setViewportSize({ width: 1280, height: 720 });
        await use(desk);
    },
    watched: ({ desk, phone }, use) => use([desk, phone]),
});

/** What is asked of every component and every screen, and is not seen by looking at them. */
const pages = [
    ...components.map((name) => `${name}/all`),
    ...screens.map((name) => `screens/${name}`),
];

async function faults(page: Page, rules?: string[]): Promise<string[]> {
    await settled(page);
    const axe = new AxeBuilder({ page })
        // What is disabled has no contrast to reach. The tool knows it of a label, and not of this.
        .exclude('.tg-field:has(input:disabled) .tg-slider-text')
        // There is nothing of another site inside: without it, each look opens one more page.
        .setLegacyMode();
    if (rules) axe.withRules(rules);
    else axe.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']);
    const { violations } = await axe.analyze();
    return violations.map(({ id, nodes }) => `${id}: ${nodes.map((n) => n.html.slice(0, 120))}`);
}

/** The names and the roles are the same in the dark: there, only the colours are looked at. */
async function faultsInBoth(page: Page): Promise<void> {
    expect.soft(await faults(page), 'light').toEqual([]);
    await page.evaluate(() => {
        document.documentElement.dataset.mode = 'dark';
    });
    expect.soft(await faults(page, ['color-contrast']), 'dark').toEqual([]);
}

/** How much is out of the page, after a frame: a Table measures itself again before it is painted. */
const outOf = (page: Page, letters: number) =>
    page.evaluate(
        (size) =>
            new Promise<number>((done) => {
                const { documentElement: html } = document;
                html.style.setProperty('font-size', `${size}%`);
                requestAnimationFrame(() =>
                    requestAnimationFrame(() => done(html.scrollWidth - html.clientWidth)),
                );
            }),
        letters,
    );

/** What has less than 44 px for a finger. Not what it measures, but what answers: some are drawn smaller. */
const smallIn = (page: Page) =>
    page.evaluate(() =>
        [
            // Under a modal nothing can be pressed.
            ...(document.querySelector('dialog:modal') ?? document).querySelectorAll<HTMLElement>(
                'button, a, input, select, textarea, [role="slider"]',
            ),
        ]
            .filter((element) => element.checkVisibility({ visibilityProperty: true }))
            // Only to look at it.
            .filter((element) => !element.closest('[inert]'))
            // A link inside a text is as high as its line.
            .filter(
                (element) =>
                    !element.matches(
                        '.tg-link, .tg-prose a, .tg-shell-skip, .tg-site-skip, :disabled',
                    ),
            )
            .filter((element) => {
                const target = element.matches('.tg-press')
                    ? (element.offsetParent ?? element)
                    : (element.closest('[data-tg-target], .tg-box') ?? element);
                target.scrollIntoView({ block: 'center', inline: 'center' });
                const { left, right, top, bottom } = target.getBoundingClientRect();
                const x = (left + right) / 2;
                const y = (top + bottom) / 2;
                return [
                    [x, y - 21],
                    [x, y + 21],
                    [x - 21, y],
                    [x + 21, y],
                ].some(([a = 0, b = 0]) => {
                    const hit = document.elementFromPoint(a, b);
                    return !hit || !(target.contains(hit) || element.contains(hit));
                });
            })
            .map((element) => element.outerHTML.slice(0, 90)),
    );

for (const path of pages)
    test(`${path}: accessible, whole at any width, and right in any project`, async ({
        page,
        phone,
    }) => {
        await page.goto(`/preview/${path}?theme=plain&mode=light`);
        await faultsInBoth(page);
        expect.soft(await tiesIn(page), 'the order of loading').toEqual([]);
        // The last one, with letters twice as large.
        for (const [width, letters] of [
            [900, 100],
            [600, 100],
            [320, 100],
            [390, 200],
        ] as const) {
            await page.setViewportSize({ width, height: 800 });
            const what = `${width} px, letters at ${letters} %`;
            expect.soft(await outOf(page, letters), what).toBeLessThanOrEqual(0);
        }

        await phone.goto(`/preview/${path}`);
        await settled(phone);
        expect.soft(await smallIn(phone), 'less than 44 px for a finger').toEqual([]);
        const wide = await phone.evaluate(() => document.documentElement.scrollWidth);
        expect.soft(wide, 'on a phone').toBe(390);
    });

for (const [what, path, open] of [
    ['menu', 'menu/choice', 'Due date'],
    ['panel', 'screens/repairs', 'Oak side table'],
    ['dialog', 'confirm-dialog/danger', 'Delete the workshop'],
    ['message', 'toast/basic', 'Print'],
    ['calendar', 'date-picker/basic', 'Choose a day'],
] as const)
    test(`${what}: accessible when it is open`, async ({ page }) => {
        await page.goto(`/preview/${path}?theme=plain&mode=light`);
        await page.getByRole('button', { name: open }).first().click();
        await faultsInBoth(page);
    });

// Every page of the catalogue has the styles of all the components.
test('no rule makes the whole page be calculated again', async ({ page }) => {
    await page.goto('/preview/table/all');
    expect(await heavyIn(page)).toEqual([]);
});

/** The browser of the tests knows it without its prefix, and the Safari that people have does not. */
test('what cannot be chosen says it to Safari too', async () => {
    const home = new URL('../../library/src/', import.meta.url);
    const all = readdirSync(home, { recursive: true, encoding: 'utf8' }).filter((one) =>
        /\.(astro|css)$/.test(one),
    );
    expect(all.length).toBeGreaterThan(90);
    const wrong = all.filter((one) => {
        const text = readFileSync(new URL(one, home), 'utf8');
        const count = (what: RegExp) => text.match(what)?.length ?? 0;
        return count(/^\s*user-select:/gm) !== count(/^\s*-webkit-user-select:/gm);
    });
    expect(wrong).toEqual([]);
});

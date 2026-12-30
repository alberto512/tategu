import { readdirSync } from 'node:fs';
import { test as base, type ConsoleMessage, expect, type Page } from '@playwright/test';

/** Every component that has examples, as it is written in the address. */
export const components = readdirSync(new URL('../src/examples', import.meta.url)).map((file) =>
    file
        .replace('.astro', '')
        .replace(/([a-z])([A-Z])/g, '$1-$2')
        .toLowerCase(),
);
export const screens = [
    'booking',
    'estimate',
    'guide',
    'invoices',
    'messages',
    'overview',
    'planning',
    'repair',
    'repairs',
    'settings',
    'sign-in',
    'site',
    'work',
];

/** Every test fails with an error in the console: that is also how the CSP complains. */
export const test = base.extend<{ watched: Page[]; quiet: undefined }>({
    watched: ({ page }, use) => use([page]),
    quiet: [
        async ({ watched }, use) => {
            const errors: string[] = [];
            const thrown = (error: Error) => errors.push(String(error));
            const said = (message: ConsoleMessage) => {
                // One example of Loading fails on purpose.
                if (message.location().url.includes('/_server-islands/')) return;
                // And so does the server of customers, when it is asked for `fail`.
                if (message.location().url.endsWith('q=fail')) return;
                if (message.type() === 'error') errors.push(message.text());
            };
            for (const page of watched) page.on('pageerror', thrown).on('console', said);
            await use(undefined);
            // Some pages are used by the next test too.
            for (const page of watched) page.off('pageerror', thrown).off('console', said);
            expect(errors).toEqual([]);
        },
        { auto: true },
    ],
});

/** Until what was entering has stopped, so that it can be measured. A spinner never stops. */
export async function settled(page: Page): Promise<void> {
    await page.evaluate(async () => {
        const ending = document
            .getAnimations()
            .filter((animation) => animation.effect?.getComputedTiming().endTime !== Infinity)
            .filter((animation) => animation.timeline instanceof DocumentTimeline);
        await Promise.allSettled(ending.map((animation) => animation.finished));
    });
}

/**
 * The time of the page only passes with `page.clock.runFor()`. For what lasts a moment: a slow
 * computer looks when it is over. It needs `page.clock.install()` before the page is opened.
 */
export async function stopTime(page: Page): Promise<void> {
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 10_000);
}

/** What a Repeater gives when one of its lines goes: the function puts back the last one. */
export async function listenTaken(page: Page): Promise<() => Promise<void>> {
    const taken = await page.evaluateHandle(() => {
        const all: (() => void)[] = [];
        document.addEventListener('tg-remove', (event) => {
            all.push((event as CustomEvent<{ restore: () => void }>).detail.restore);
        });
        return all;
    });
    return async () => {
        await expect.poll(() => taken.evaluate((all) => all.length)).toBeGreaterThan(0);
        await taken.evaluate((all) => all.pop()?.());
    };
}

export { expect };

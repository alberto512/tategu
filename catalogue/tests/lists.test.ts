import type { Page } from '@playwright/test';
import { expect, settled, stopTime, test } from './test';

/** Lists, tables and charts: with the keyboard, in the order that is said, and where somebody reads. */

test('a table is ordered by its columns, and says so', async ({ page }) => {
    await page.goto('/preview/table/basic');
    const first = page.locator('tbody tr:first-child td').first();
    const price = page.getByRole('columnheader', { name: 'Price' });
    await price.getByRole('button').click();
    await expect(price).toHaveAttribute('aria-sort', 'ascending');
    await expect(first).toHaveText('Beech stool');
    await price.getByRole('button').click();
    await expect(price).toHaveAttribute('aria-sort', 'descending');
    // 1,210 is more than 140: as a number and not as a text.
    await expect(first).toHaveText('Extending table');
    await page.getByRole('columnheader', { name: 'Piece' }).getByRole('button').press('Enter');
    await expect(first).toHaveText('Beech stool');
    await expect(price).not.toHaveAttribute('aria-sort');
});

test('figures are ordered as numbers, written as people write them', async ({ page }) => {
    await page.goto('/preview/table/basic');
    const order = await page.evaluate(() => {
        const body = document.querySelector('table')?.tBodies[0];
        const head = document.querySelector<HTMLElement>('[data-tg-sort="number"]');
        const column = head?.closest('th')?.cellIndex ?? 0;
        const texts = ['1.200,50 €', '140 €', '–', '90 €', '1000 €'];
        body?.replaceChildren(
            ...texts.map((text) => {
                const row = document.createElement('tr');
                for (let index = 0; index <= column; index++) row.insertCell().textContent = text;
                return row;
            }),
        );
        // It came in order, so this turns it.
        head?.click();
        return [...(body?.rows ?? [])].map((row) => row.cells[column]?.textContent);
    });
    expect(order).toEqual(['1.200,50 €', '1000 €', '140 €', '90 €', '–']);
});

test('a row that is taken out gives the focus to the next one', async ({ page }) => {
    await page.goto('/preview/list/removed');
    const rows = page.getByRole('listitem');
    await rows.nth(1).getByRole('button').press('Enter');
    await expect(rows).toHaveCount(3);
    await expect(rows.nth(1).getByRole('button')).toBeFocused();
    await expect(rows.nth(1)).toContainText('Beech stool');
});

test('rows are chosen, with Shift too, and the bar says how many', async ({ page }) => {
    await page.goto('/preview/selection-bar/in-a-table');
    const pick = (name: string) => page.getByRole('checkbox', { name: `Choose: ${name}` });
    const bar = page.getByRole('region', { name: 'Chosen repairs' });
    await expect(bar).toBeHidden();
    await pick('Walnut dining chair').click();
    await expect(bar).toContainText('1 chosen');
    await pick('Beech stool').click({ modifiers: ['Shift'] });
    await expect(bar).toContainText('3 chosen');
    await expect(pick('Oak side table')).toBeChecked();
    await bar.getByRole('button', { name: 'Choose all' }).click();
    await expect(bar).toContainText('5 chosen');
    await expect(bar.getByRole('button', { name: 'Choose all' })).toBeHidden();
    await bar.getByRole('button', { name: 'Choose none' }).press('Enter');
    await expect(bar).toBeHidden();
    await expect(pick('Beech stool')).toBeFocused();
    await expect(pick('Beech stool')).not.toBeChecked();
});

test('what was chosen and is taken out is not counted', async ({ page }) => {
    await page.goto('/preview/selection-bar/in-a-list');
    const bar = page.getByRole('region', { name: 'Chosen repairs' });
    await page.getByRole('checkbox', { name: 'Choose: Oak side table' }).click();
    await page.getByRole('checkbox', { name: 'Choose: Beech stool' }).click();
    await bar.getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByRole('listitem')).toHaveCount(3);
    await expect(bar).toBeHidden();
});

test('what is chosen goes on being chosen when a search takes it away', async ({ page }) => {
    await page.goto('/preview/screens/invoices');
    await page.getByLabel('Choose: 118', { exact: false }).check();
    await page.getByLabel('Choose: 116', { exact: false }).check();
    const bar = page.getByRole('region', { name: 'Chosen invoices' });
    const search = page.getByRole('searchbox', { name: 'Search invoices' });
    await search.fill('nora');
    await expect(bar).toContainText('2 chosen, 1 not shown');
    await expect(page.getByLabel('Choose: 118', { exact: false })).toBeChecked();
    await search.fill('');
    await expect(page.getByLabel('Choose: 116', { exact: false })).toBeChecked();
    await expect(bar).toContainText('2 chosen');
    await expect(bar).not.toContainText('not shown');
    // Who has paid is left out, and nothing is sent before asking.
    await bar.getByRole('button', { name: 'Send a reminder' }).click();
    const dialog = page.getByRole('alertdialog');
    await expect(dialog).toContainText(
        'It goes to Nora Lindqvist. 1 of the chosen is paid already.',
    );
    await dialog.getByRole('button', { name: 'Send' }).click();
    await expect(page.locator('.tg-toast', { hasText: '1 reminder was sent' })).toBeVisible();
    await expect(bar).toBeHidden();
});

test('the rows of a list are put in order with the arrows and with the pointer', async ({
    page,
}) => {
    await page.goto('/preview/list/in-order');
    const titles = () => page.locator('.tg-row-title').allTextContents();
    const handle = page.getByRole('button', { name: 'Move: Glue the joint' });
    await handle.press('ArrowDown');
    expect((await titles()).slice(0, 3)).toEqual([
        'Take the old glue away',
        'Leave it a day with clamps',
        'Glue the joint',
    ]);
    await expect(handle).toBeFocused();
    await page.evaluate(() => {
        document.addEventListener('tg-move', (event) => {
            const { value, index, restore } = (event as CustomEvent).detail;
            document.documentElement.dataset.moved = `${value} ${index}`;
            document.addEventListener('undo', restore, { once: true });
        });
    });
    await settled(page);
    const [from, to] = [
        await handle.boundingBox(),
        await page.locator('.tg-row').first().boundingBox(),
    ];
    if (!from || !to) throw new Error('not seen');
    await page.mouse.move(from.x + 10, from.y + 10);
    await page.mouse.down();
    await page.mouse.move(from.x, to.y, { steps: 5 });
    await page.mouse.up();
    expect((await titles())[0]).toBe('Glue the joint');
    await expect(page.locator('html')).toHaveAttribute('data-moved', '1 0');
    await page.evaluate(() => document.dispatchEvent(new Event('undo')));
    expect((await titles())[2]).toBe('Glue the joint');
});

const columnsOf = (page: Page) =>
    page
        .locator('.tg-board-list')
        .evaluateAll((all) =>
            all.map((list) =>
                [...list.querySelectorAll('.tg-board-card')]
                    .map((card) => (card as HTMLElement).dataset.value)
                    .join(' '),
            ),
        );

async function take(page: Page, from: string, to: string, by = { x: 40, y: 12 }): Promise<void> {
    const start = await page.locator(from).boundingBox();
    const end = await page.locator(to).boundingBox();
    if (!start || !end) throw new Error('not seen');
    await page.mouse.move(start.x + by.x, start.y + by.y);
    await page.mouse.down();
    await page.mouse.move(start.x + by.x + 12, start.y + by.y, { steps: 2 });
    await page.mouse.move(end.x + by.x, end.y + by.y, { steps: 6 });
}

test.describe('a board', () => {
    test.use({ viewport: { width: 1100, height: 700 } });

    test('takes a card to another column, and does not open it', async ({ page }) => {
        await page.goto('/preview/board/basic');
        await page.evaluate(() => {
            document.addEventListener('tg-move', (event) => {
                const { value, from, to, index } = (event as CustomEvent).detail;
                document.documentElement.dataset.moved = [value, from, to, index].join(' ');
            });
        });
        await take(page, '[data-value="2041"]', '[data-value="ready"]');
        await expect(page.locator('.tg-board-column').nth(3).locator('[data-over]')).toHaveCount(1);
        await page.mouse.up();
        expect(await columnsOf(page)).toEqual(['2047 2046', '2038 2044', '2035', '2041']);
        await expect(page.locator('html')).toHaveAttribute('data-moved', '2041 bench ready 0');
        await expect(page.getByRole('heading', { name: 'On the bench 2' })).toBeVisible();
        expect(page.url()).not.toContain('#');
        // A click is still a click.
        await settled(page);
        await page.getByRole('link', { name: 'Pine door' }).click();
        expect(page.url()).toContain('#2044');
    });

    test('does the same from its menu, and goes back when it is not saved', async ({ page }) => {
        await page.goto('/preview/board/ordered');
        const more = page.getByRole('button', { name: 'More: Oak side table' });
        await more.press('Enter');
        await expect(page.getByRole('menuitem', { name: 'Up' })).toBeDisabled();
        await page.getByRole('menuitem', { name: 'Down' }).click();
        await expect
            .poll(() => columnsOf(page))
            .toEqual(['2047 2046', '2038 2041 2044', '2035', '']);
        await expect(more).toBeFocused();
        // It is there until the server refuses it: too little for a slow computer to see it.
        await page.evaluate(() =>
            document.addEventListener('tg-move', () => {
                const list = document
                    .querySelector('[data-value="2041"]')
                    ?.closest('.tg-board-list');
                document.body.dataset.at = (list as HTMLElement).dataset.value;
            }),
        );
        await more.press('Enter');
        await page.getByRole('menuitemradio', { name: 'Ready' }).press('Enter');
        await expect(page.locator('body')).toHaveAttribute('data-at', 'ready');
        await expect(
            page.getByRole('region', { name: 'Messages' }).getByText('It was not saved'),
        ).toBeVisible();
        expect(await columnsOf(page)).toEqual(['2047 2046', '2038 2041 2044', '2035', '']);
        await expect(more).toBeFocused();
        await more.press('Enter');
        await expect(page.getByRole('menuitemradio', { name: 'On the bench' })).toBeChecked();
    });
});

test('with a finger, a card is taken after a moment, and the page moves before it', async ({
    browser,
    browserName,
}) => {
    test.skip(browserName !== 'chromium', 'Only there can a finger be moved.');
    const page = await browser.newPage({
        viewport: { width: 390, height: 700 },
        hasTouch: true,
        isMobile: true,
    });
    await page.clock.install();
    await page.goto('/preview/board/basic');
    // However long it takes to move it, the finger did not wait.
    await stopTime(page);
    const finger = await page.context().newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) =>
        finger.send('Input.dispatchTouchEvent', {
            type,
            touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
        });
    const box = await page.locator('[data-value="2046"]').boundingBox();
    if (!box) throw new Error('not seen');
    const [x, y] = [box.x + 40, box.y + 20];

    await touch('touchStart', x, y);
    for (const step of [20, 60, 100, 160]) {
        await touch('touchMove', x - step, y);
        await page.waitForTimeout(16);
    }
    await touch('touchEnd');
    await expect
        .poll(() => page.locator('.tg-board-columns').evaluate((one) => one.scrollLeft))
        .toBeGreaterThan(40);
    expect((await columnsOf(page))[0]).toBe('2047 2046');
    await page.clock.resume();
    await page.reload();
    const again = await page.locator('[data-value="2046"]').boundingBox();
    if (!again) throw new Error('not seen');
    await touch('touchStart', again.x + 40, again.y + 20);
    await expect(page.locator('[data-moving]')).toHaveCount(1);
    for (const step of [60, 140, 240]) await touch('touchMove', again.x + 40 + step, again.y);
    await expect.poll(async () => (await columnsOf(page))[1]).toContain('2046');
    await touch('touchEnd');
    await expect(page.locator('[data-moving]')).toHaveCount(0);
    expect(page.url()).not.toContain('#');
    await page.close();
});

test('a conversation stays at the last one, unless the person went up', async ({ page }) => {
    await page.goto('/preview/messages/conversation');
    const view = page.getByRole('log');
    const away = () => view.evaluate((one) => one.scrollHeight - one.clientHeight - one.scrollTop);
    const write = (isOwn = false) =>
        view.evaluate((one, own) => {
            const model = one.querySelector('.tg-message:not([data-own])')?.cloneNode(true);
            if (!(model instanceof HTMLElement)) return;
            model.toggleAttribute('data-own', own);
            one.querySelector('ol')?.append(model);
        }, isOwn);
    const back = page.getByRole('button', { name: 'Go to the last one' });
    await expect.poll(away).toBeLessThan(2);
    await expect(back).toBeHidden();
    await write();
    await expect.poll(away).toBeLessThan(2);

    await view.evaluate((one) => one.scrollTo({ top: 0 }));
    await expect(back).toBeVisible();
    await write();
    await page.waitForTimeout(100);
    expect(await view.evaluate((one) => one.scrollTop)).toBe(0);
    await back.click();
    await expect.poll(away).toBeLessThan(2);
    await expect(back).toBeHidden();
    // What one writes is always seen.
    await view.evaluate((one) => one.scrollTo({ top: 0 }));
    await expect(back).toBeVisible();
    await write(true);
    await expect.poll(away).toBeLessThan(2);
    // Comments are as long as they are: they are not a stop of the keyboard.
    await page.goto('/preview/messages/comments');
    await expect(view).not.toHaveAttribute('tabindex');
});

const placeOf = (page: Page) =>
    page.locator('#shop-log .tg-log-view').evaluate((view) => ({
        top: Math.round(view.scrollTop),
        toEnd: Math.round(view.scrollHeight - view.clientHeight - view.scrollTop),
    }));

test.describe('a log', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/preview/log/basic');
        await expect.poll(async () => (await placeOf(page)).toEnd).toBeLessThan(2);
    });

    test('it stays where somebody reads, counts, and goes back', async ({ page }) => {
        const view = page.locator('#shop-log .tg-log-view');
        const end = page.locator('.tg-log-end');
        await view.evaluate((one) => {
            one.scrollTop = 300;
        });
        await expect(end).toHaveText('Go to the last line');
        const more = page.getByRole('button', { name: 'Three more lines arrive' });
        await more.click();
        await expect(end).toHaveText('New lines: 3');
        await more.click();
        await expect(end).toHaveText('New lines: 6');
        expect((await placeOf(page)).top).toBe(300);
        await end.click();
        await expect.poll(async () => (await placeOf(page)).toEnd).toBeLessThan(2);
        await expect(end).toBeHidden();
        await view.evaluate((one) => {
            one.scrollTop = 300;
        });
        await expect(end).toHaveText('Go to the last line');
    });

    test('one line is copied, with the pointer or with the keyboard', async ({ page }) => {
        await page.addInitScript(() => {
            Object.defineProperty(navigator, 'clipboard', {
                value: {
                    writeText: async (text: string) => {
                        document.body.dataset.copied = text;
                    },
                },
            });
        });
        await page.reload();
        const copied = () => page.locator('body').getAttribute('data-copied');
        const button = page.getByRole('button', { name: 'Copy this line' });
        const line = page.locator('#shop-log .tg-log-item').nth(56);
        await expect(button).toHaveCSS('opacity', '0');
        await line.hover();
        await expect(button).toHaveCSS('opacity', '1');
        const [own, over] = [await button.boundingBox(), await line.boundingBox()];
        expect(own?.y).toBeGreaterThanOrEqual((over?.y ?? 0) - 1);
        expect((own?.y ?? 0) + (own?.height ?? 0)).toBeLessThanOrEqual(
            (over?.y ?? 0) + (over?.height ?? 0) + 1,
        );
        await button.click();
        await expect(button).toHaveAttribute('data-state', 'done');
        expect(await copied()).toMatch(/^10:44:40 Info shop /);
        // It goes with the arrows, and says which one it is over.
        await button.press('ArrowDown');
        await expect(button).toHaveAttribute('aria-description', /^10:44:45 /);
        await expect(button).not.toHaveAttribute('data-state', 'done');
        await button.press('Home');
        await expect.poll(async () => (await placeOf(page)).top).toBeLessThan(40);
        await button.press('Enter');
        await expect.poll(copied).toMatch(/^10:40:00 /);
        expect(page.url()).not.toContain('#line');
    });

    test('one stop of the keyboard, and the arrows', async ({ page }) => {
        const lines = page.locator('#shop-log a.tg-log-line');
        await expect(page.locator('#shop-log a[tabindex="0"]')).toHaveCount(1);
        await lines.last().focus();
        await page.keyboard.press('ArrowUp');
        await expect(lines.nth(58)).toBeFocused();
        await page.keyboard.press('Home');
        await expect(lines.first()).toBeFocused();
        await expect(page.locator('#shop-log a[tabindex="0"]')).toHaveCount(1);
        await expect(lines.first()).toHaveAttribute('tabindex', '0');
        await page.keyboard.press('End');
        await expect(lines.last()).toBeFocused();
    });
});

test('a copy says that it was done, and keeps its width', async ({ page }) => {
    await page.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', {
            value: {
                writeText: async (text: string) => {
                    document.body.dataset.copied = text;
                },
            },
        });
    });
    await page.goto('/preview/copy-button/all');
    const button = page.locator('[data-tg-copy="REP-2041"]').first();
    await settled(page);
    const before = (await button.boundingBox())?.width;
    await button.click();
    await expect(button).toHaveAccessibleName('Copied');
    expect((await button.boundingBox())?.width).toBeCloseTo(before ?? 0, 0);
    await expect(page.locator('body')).toHaveAttribute('data-copied', 'REP-2041');
    await expect(button).toHaveAccessibleName('Copy the number');

    await page.getByRole('button', { name: 'Copy the account' }).click();
    await expect(page.locator('body')).toHaveAttribute('data-copied', 'NL12 3456 7890');
    await expect(page.locator('[role="status"], [aria-live]').first()).toContainText('Copied');
});

test('a copy that the browser stops says so', async ({ page }) => {
    await page.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', {
            value: { writeText: () => Promise.reject(new Error('Not allowed')) },
        });
        document.execCommand = () => false;
    });
    await page.goto('/preview/copy-button/basic');
    const button = page.getByRole('button', { name: 'Copy the number' }).first();
    await button.click();
    await expect(page.locator('.tg-tooltip')).toHaveText('It was not copied');
    await expect(page.locator('[aria-live="assertive"]')).toContainText('It was not copied');
    await expect(button).toBeFocused();
});

test('a chart says its values with the pointer and with the arrows', async ({ page }) => {
    await page.goto('/preview/line-chart/compared');
    const plot = page.getByRole('slider');
    const tip = page.locator('[data-tg-tip]');
    await expect(tip).toBeHidden();
    await plot.hover({ position: { x: 2, y: 40 } });
    await expect(tip).toContainText('Jan');
    await expect(tip).toContainText('Last year');
    await page.mouse.move(0, 0);
    await expect(tip).toBeHidden();

    await page.keyboard.press('Tab');
    await expect(plot).toBeFocused();
    await page.keyboard.press('Home');
    await expect(plot).toHaveAttribute('aria-valuetext', /^Jan: This year/);
    await page.keyboard.press('ArrowRight');
    await expect(plot).toHaveAttribute('aria-valuetext', /^Feb/);
    await expect(plot).toHaveAttribute('aria-valuenow', '2');
    await expect(page.locator('tbody tr')).toHaveCount(12);
});

test('each state is said with the pointer and with the arrows', async ({ page }) => {
    await page.goto('/preview/state-line/basic');
    const plot = page.getByRole('slider');
    await expect(plot).toHaveAttribute('aria-valuetext', /^6:52 – 7:03: Awake, 11 mins$/);
    await page.keyboard.press('Tab');
    await expect(plot).toBeFocused();
    await expect(page.locator('[data-tg-tip]')).toContainText('Awake, 11 mins');
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(plot).toHaveAttribute('aria-valuetext', '23:43 – 0:31: Deep, 48 mins');
    await expect(plot).toHaveAttribute('aria-valuenow', '3');
    await expect(page.locator('[data-over]')).toHaveCount(1);
    await expect(page.locator('tbody tr')).toHaveCount(23);
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-tg-tip]')).toBeHidden();
});

test('a figure of a heatmap is read with a press and with the arrows', async ({ page }) => {
    await page.goto('/preview/heatmap/basic');
    const now = page.locator('[data-tg-heat-now]');
    await page.locator('tbody tr:nth-child(2) .tg-heat-cell').nth(3).click();
    await expect(now).toHaveText('Tuesday, 11:00: 11 visits');
    await page.locator('.tg-heat-table').focus();
    await page.keyboard.press('ArrowRight');
    await expect(now).toHaveText('Tuesday, 12:00: 7 visits');
    await page.keyboard.press('End');
    await page.keyboard.press('ArrowDown');
    await expect(now).toContainText('Wednesday, 19:00');
});

test('a favourite stays pressed, says it, and keeps its name', async ({ page }) => {
    await page.goto('/preview/toggle-button/basic');
    const button = page.getByRole('button', { name: 'Favourite' }).first();
    await page.evaluate(() => {
        document.addEventListener('tg-toggle', (event) => {
            document.title = String((event as CustomEvent).detail.pressed);
        });
    });
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(page).toHaveTitle('true');
    await button.press('Space');
    await expect(button).toHaveAttribute('aria-pressed', 'false');
    await expect(page).toHaveTitle('false');
});

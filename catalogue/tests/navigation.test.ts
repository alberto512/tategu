import { expect, settled, test } from './test';

/** Going from one place to another, with the keyboard and on a phone. */

test('tabs are used with the keyboard, the address and the search of the page', async ({
    page,
}) => {
    await page.goto('/preview/tabs/basic#history');
    const tab = (name: string) => page.getByRole('tab', { name });
    await expect(tab('History')).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel')).toContainText('collected');

    await tab('History').focus();
    await page.keyboard.press('ArrowRight');
    await expect(tab('Photographs')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(tab('Details')).toBeFocused();
    await expect(page.getByRole('tabpanel')).toContainText('The left leg');
    await page.keyboard.press('End');
    await expect(tab('Photographs')).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Home');
    await expect(page.getByRole('tab', { selected: true })).toHaveText('Details');
    await expect(page.getByRole('tabpanel')).toHaveCount(1);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('tabpanel')).toBeFocused();
});

test('the palette finds, goes, does, and opens with its keys', async ({ page }) => {
    await page.goto('/preview/command-palette/basic');
    const dialog = page.getByRole('dialog', { name: 'Search' });
    await page.keyboard.press('ControlOrMeta+k');
    await expect(dialog).toBeVisible();
    const field = page.getByRole('combobox', { name: 'Search' });
    await expect(field).toBeFocused();
    await expect(page.getByRole('option')).toHaveCount(4);
    // A word that is not seen finds it too.
    await field.fill('jobs');
    await expect(page.getByRole('option')).toHaveText(['Repairs']);
    await field.fill('zzz');
    await expect(dialog.locator('.tg-palette-empty')).toHaveText('Nothing has those words');
    await expect(dialog.locator('.tg-palette-empty')).toBeVisible();
    await field.fill('');
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('option', { name: 'Customers' })).toHaveAttribute(
        'aria-selected',
        'true',
    );
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#customers$/);
    await expect(dialog).toBeHidden();

    const chosen = page.evaluate(
        () =>
            new Promise((done) =>
                document.addEventListener('tg-select', (event) =>
                    done((event as CustomEvent).detail.value),
                ),
            ),
    );
    await page.keyboard.press('ControlOrMeta+k');
    await expect(field).toHaveValue('');
    await field.fill('new');
    await page.keyboard.press('Enter');
    expect(await chosen).toBe('new');
    await expect(dialog).toBeHidden();
});

test('the palette asks the server, and says when it does not answer', async ({ page }) => {
    await page.goto('/preview/command-palette/with-a-server');
    await page.getByRole('button', { name: 'Search' }).click();
    const field = page.getByRole('combobox', { name: 'Search' });
    await field.fill('nor');
    await expect(page.getByRole('option', { name: /Nora/ }).first()).toBeVisible();
    await field.fill('fail');
    await expect(
        page.locator('.tg-palette-empty', { hasText: 'The search did not answer' }),
    ).toBeVisible();
});

test('on a phone all of the navigation is behind its button', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto('/preview/app-shell/menu');
    const nav = page.getByRole('navigation', { name: 'Main' });
    await expect(nav).toBeHidden();
    await page.getByRole('button', { name: 'Open the menu' }).click();
    await settled(page);
    await expect(nav.getByRole('link', { name: 'Repairs' })).toHaveAttribute(
        'aria-current',
        'page',
    );
    await expect(page.getByRole('button', { name: 'Ines Duarte' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(nav).toBeHidden();
    await page.setViewportSize({ width: 1200, height: 800 });
    await expect(nav).toBeVisible();
});

test('the first Tab jumps over the navigation', async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.goto('/preview/app-shell/menu');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Go to the content' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#tg-content')).toBeFocused();
});

test('the side of an application is left with its icons, and is remembered', async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 700 });
    await page.goto('/preview/app-shell/narrow');
    const side = page.locator('.tg-shell-side');
    const width = () => side.evaluate((element) => element.getBoundingClientRect().width);
    const wide = await width();
    await page.getByRole('button', { name: 'Make the menu narrow' }).click();
    await expect.poll(width).toBeLessThan(wide / 3);
    await settled(page);
    // The names are still there: aloud, and beside the icon.
    const link = page.getByRole('link', { name: 'Customers' });
    await link.hover();
    const tip = page.locator('.tg-tooltip');
    await expect(tip).toHaveText('Customers');
    const [from, to] = [await link.boundingBox(), await tip.boundingBox()];
    expect(to?.x).toBeGreaterThanOrEqual((from?.x ?? 0) + (from?.width ?? 0));
    await expect(page.getByRole('button', { name: 'Ines Duarte' })).toBeVisible();
    // The server already draws it so.
    await page.goto('/preview/app-shell/narrow');
    await expect(page.locator('.tg-shell[data-folded]')).toHaveCount(1);
    await page.getByRole('button', { name: 'Make the menu wide' }).click();
    await expect.poll(width).toBe(wide);
    await page.reload();
    expect(await width()).toBe(wide);
});

test('the pages of a site go in a button on a phone', async ({ page }) => {
    await page.goto('/preview/site-header/basic');
    const link = page
        .getByRole('navigation', { name: 'Main' })
        .getByRole('link', { name: 'Prices' });
    await expect(link).toBeVisible();
    await page.setViewportSize({ width: 390, height: 700 });
    await expect(link).toBeHidden();
    await page.getByRole('button', { name: 'Pages' }).click();
    await expect(link).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(link).toBeHidden();
});

test('the contents say which title is being read', async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 700 });
    await page.goto('/preview/screens/guide');
    const contents = page.getByRole('navigation', { name: 'On this page' });
    const current = contents.locator('[aria-current="location"]');
    // With room everything is seen, and there is nothing to open.
    await expect(contents.locator('summary')).toBeHidden();
    await expect(contents.getByRole('link')).toHaveCount(5);

    await contents.getByRole('link', { name: 'What it answers' }).click();
    await expect(current).toHaveText('What it answers');
    // The header that stays does not cover the title.
    const title = page.getByRole('heading', { name: 'What it answers' });
    const top = (await title.boundingBox())?.y ?? 0;
    expect(top).toBeGreaterThan(56);
    await expect(contents).toBeInViewport({ ratio: 0.9 });

    // The last ones never reach the top, and the one that is pressed is the one that is said.
    await contents.getByRole('link', { name: 'When it goes wrong' }).click();
    await expect(current).toHaveText('When it goes wrong');
    await page.mouse.move(600, 400);
    await page.mouse.wheel(0, -5000);
    await expect(current).toHaveCount(0);
});

test('the mode that is chosen is remembered', async ({ page }) => {
    await page.goto('/preview/theme-switch/basic');
    await page.locator('label', { hasText: 'Dark' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark');
    expect(await page.evaluate(() => document.cookie)).toContain('tg-mode=dark');
    await page.locator('label', { hasText: 'System' }).click();
    await expect(page.locator('html')).not.toHaveAttribute('data-mode', 'dark');
    expect(await page.evaluate(() => document.cookie)).not.toContain('tg-mode=dark');
});

test('on paper there is only the content, with light colours', async ({ page }) => {
    await page.goto('/preview/screens/estimate?mode=dark');
    await page.getByLabel('Price').last().fill('80');
    await expect(page.getByText('Not saved')).toBeVisible();
    await page.emulateMedia({ media: 'print' });
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden();
    await expect(page.getByText('Not saved')).toBeHidden();
    await expect(page.getByRole('heading', { name: 'Invoice 118' })).toBeVisible();
    const scheme = await page.evaluate(
        () => getComputedStyle(document.documentElement).colorScheme,
    );
    expect(scheme).toBe('light');
});

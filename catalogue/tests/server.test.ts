import type { Page } from '@playwright/test';
import { expect, test } from './test';

/** What is asked for without loading the page again, what fails, Astro's router, and a page without scripts. */

const address = '/preview/filters/basic';
const rows = (page: Page) => page.locator('#found li');
const summary = (page: Page) => page.locator('[data-tg-filters-summary]');

test('a list changes while it is written, and the address says it', async ({ page }) => {
    await page.goto(address);
    await expect(summary(page)).toHaveText('8 repairs');
    await page.evaluate(() => {
        document.body.dataset.same = '';
    });
    const search = page.getByRole('searchbox', { name: 'Search repairs' });
    const steps = await page.evaluate(() => history.length);
    await search.pressSequentially('oak');
    await expect(rows(page)).toHaveCount(1);
    await expect(summary(page)).toHaveText('1 repair');
    await expect(search).toBeFocused();
    await expect(page.locator('body')).toHaveAttribute('data-same', '');
    expect(new URL(page.url()).searchParams.get('q')).toBe('oak');
    expect(await page.evaluate(() => history.length)).toBe(steps);
    await page.reload();
    await expect(rows(page)).toHaveCount(1);
    await expect(search).toHaveValue('oak');
    // What is empty is not in the address.
    await search.fill('');
    await expect(rows(page)).toHaveCount(8);
    expect(new URL(page.url()).searchParams.has('q')).toBe(false);
});

test('nothing found, and a failure that can be tried again', async ({ page }) => {
    await page.goto(address);
    const search = page.getByRole('searchbox', { name: 'Search repairs' });
    await search.fill('zzz');
    await expect(page.getByText('No repair matches')).toBeVisible();
    // The answer of a session that ended has no list.
    await page.route('**/preview/filters/basic?*', (route) =>
        route.fulfill({ contentType: 'text/html', body: '<p>Sign in</p>' }),
    );
    await search.fill('pine');
    const fail = page.getByText('The repairs did not arrive.');
    await expect(fail).toBeVisible();
    // What there was is still there.
    await expect(page.getByText('No repair matches')).toBeVisible();
    await page.unroute('**/preview/filters/basic?*');
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(fail).toBeHidden();
    await expect(page.getByText('Pine chest of drawers')).toBeVisible();
    await expect(search).toBeFocused();
});

test('only the last answer of a search counts', async ({ page }) => {
    await page.goto(address);
    let answer = () => {};
    const isLate = new Promise<void>((done) => {
        answer = done;
    });
    await page.route('**/preview/filters/basic?*', async (route) => {
        if (route.request().url().includes('q=oak')) await isLate;
        await route.continue().catch(() => {});
    });
    const search = page.getByRole('searchbox', { name: 'Search repairs' });
    await search.fill('oak');
    await expect(page.locator('#found')).toHaveAttribute('aria-busy', 'true');
    await search.fill('pine');
    await expect(page.getByText('Pine chest of drawers')).toBeVisible();
    answer();
    await page.waitForTimeout(300);
    await expect(page.getByText('Pine chest of drawers')).toBeVisible();
    await expect(page.locator('#found')).not.toHaveAttribute('aria-busy');
});

type Refresh = (ids: string | string[], options?: { url?: string }) => Promise<boolean>;
type Hooks = { __tg: { refreshParts: Refresh; answers: (boolean | string)[] } };

/** The catalogue keeps the function in the page of the example that uses it. */
const refresh = (page: Page, ids: string | string[], url?: string) =>
    page.evaluate(
        ([ids, url]) => {
            const { __tg } = window as unknown as Hooks;
            __tg.answers ??= [];
            const at = __tg.answers.push('waiting') - 1;
            void __tg
                .refreshParts(ids as string[], url ? { url: url as string } : {})
                .then((is) => {
                    __tg.answers[at] = is;
                });
        },
        [ids, url] as const,
    );
const answers = (page: Page) =>
    page.evaluate(() => (window as unknown as Hooks).__tg.answers.join(' '));

test('an older answer never goes over a newer one', async ({ page }) => {
    await page.route('**/late.css', async (route) => {
        await new Promise((done) => setTimeout(done, 400));
        await route.fulfill({ contentType: 'text/css', body: '' });
    });
    await page.goto('/preview/parts');
    await refresh(page, 'rows', '?n=1&style');
    await page.waitForTimeout(120);
    await refresh(page, 'rows', '?n=2');
    await expect(page.locator('#rows')).toContainText('Rows 2');
    await page.waitForTimeout(600);
    await expect(page.locator('#rows')).toContainText('Rows 2');
});

test('a part says no, and changes nothing, when one of them did not come', async ({ page }) => {
    await page.goto('/preview/parts');
    await refresh(page, ['rows', 'count'], '?n=3&without=count');
    await expect.poll(() => answers(page)).toBe('false');
    await expect(page.locator('#rows')).toContainText('Rows 0');
});

test('a part that is drawn again keeps the focus in its row, and never in another one', async ({
    page,
}) => {
    await page.goto('/preview/parts');
    const third = page.getByRole('button', { name: 'More' }).nth(2);
    await third.focus();
    await refresh(page, 'rows', '?n=4');
    await expect(page.locator('#rows')).toContainText('Rows 4');
    await expect(page.getByRole('button', { name: 'More' }).nth(2)).toBeFocused();
    // Without anything that tells it apart, the place has it.
    await page.getByRole('button', { name: 'Same' }).nth(1).focus();
    await refresh(page, 'rows', '?n=5');
    await expect(page.locator('#rows')).toContainText('Rows 5');
    await expect(page.locator('#rows')).toBeFocused();
});

test('a page that is watched asks until it is done, and says when nothing arrives', async ({
    page,
}) => {
    await page.goto('/preview/parts');
    const said = await page.evaluate(
        () =>
            new Promise<string>((done) => {
                type Watch = (
                    id: string,
                    seconds: number,
                    ask: () => Promise<boolean | 'done'>,
                    say: (is: boolean) => void,
                ) => void;
                const { watch } = (window as unknown as { __tg: { watch: Watch } }).__tg;
                const all: string[] = [];
                const answers = [true, false, 'done'] as const;
                let at = 0;
                const say = (is: boolean) => {
                    all.push(is ? 'right' : 'late');
                    if (at === 3) done(all.join(' '));
                };
                const ask = async () => answers[at++] ?? true;
                watch('rows', 0.02, ask, say);
                // The same one is not asked for twice.
                watch('rows', 0.02, ask, say);
            }),
    );
    expect(said).toBe('right late right');
});

test('a part that answers with another page goes to it', async ({ page }) => {
    await page.goto('/preview/parts');
    await page.evaluate(() => {
        void (window as unknown as Hooks).__tg.refreshParts('rows', { url: '?gone' });
    });
    await expect(page).toHaveURL(/\/preview\/router/);
});

test('a server island that fails says so, and is asked for again alone', async ({ page }) => {
    let fails = true;
    await page.route('**/_server-islands/**', (route) =>
        fails ? route.fulfill({ status: 500, body: '' }) : route.continue(),
    );
    await page.goto('/preview/loading/server-island');
    const retry = page.getByRole('button', { name: 'Try again' });
    await expect(retry).toBeVisible();
    await expect(page.getByRole('alert')).toContainText('The repairs did not arrive.');
    await expect(page.locator('[aria-busy="true"]')).toBeHidden();
    await page.evaluate(() => {
        document.body.dataset.same = '';
    });
    fails = false;
    await retry.click();
    await expect(page.getByText('Walnut dining chair')).toBeVisible();
    await expect(page.locator('body[data-same]')).toBeAttached();
});

test('to try again never goes to another site, whatever the address is', async ({
    page,
    baseURL,
}) => {
    const answer = await page.request.get('/preview/loading/list');
    const body = await answer.text();
    // A path that starts with two bars is the name of a site when it is written alone.
    const strange = `${baseURL}//evil.example/a`;
    await page.route(strange, (route) => route.fulfill({ contentType: 'text/html', body }));
    await page.goto(strange);
    await page.waitForLoadState('networkidle');
    const again = page.waitForRequest((request) => request.isNavigationRequest());
    await page.evaluate(() =>
        document.querySelector<HTMLElement>('[data-tg-loading] button')?.click(),
    );
    expect((await again).url()).toBe(strange);
});

test('with the router, a form is sent once, and its button says it', async ({ page }) => {
    await page.goto('/preview/router');
    const sent: string[] = [];
    page.on('request', (request) => request.method() === 'POST' && sent.push(request.url()));
    const send = page.getByRole('button', { name: 'Send' });
    await send.dblclick();
    await expect(page.getByRole('heading', { name: 'Sent: Oak' })).toBeVisible();
    expect(sent).toHaveLength(1);
    await expect(send).not.toHaveAttribute('aria-busy');
});

test('with the router, what is not saved is asked about before going', async ({ page }) => {
    await page.goto('/preview/router');
    await page.getByRole('button', { name: 'Open the panel' }).click();
    await page.getByLabel('Notes').fill('One leg is shorter');
    const asked = page.waitForEvent('dialog');
    const link = page.getByRole('link', { name: 'The other page' });
    void link.click().catch(() => undefined);
    const dialog = await asked;
    expect(dialog.type()).toBe('beforeunload');
    await dialog.accept();
    await expect(page.getByRole('heading', { name: 'Page two' })).toBeVisible();
});

test('with the router, everything works in the page that comes, and once', async ({ page }) => {
    await page.goto('/preview/router');
    await page.getByRole('link', { name: 'The other page' }).click();
    await expect(page.getByRole('heading', { name: 'Page two' })).toBeVisible();
    const face = page.getByRole('textbox', { name: 'Due' });
    await expect(face).toHaveValue('8 Jan 2027');
    await page.getByRole('button', { name: /Choose a day/ }).click();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await expect(page.locator('[data-tg-month]')).toHaveText('February 2027');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Open the panel' }).click();
    await expect(page.getByRole('dialog', { name: 'Detail' })).toBeVisible();
});

test('with the router, a message goes on in the next page, and undoes from there', async ({
    page,
}) => {
    await page.goto('/preview/router');
    await page.getByRole('button', { name: 'Delete' }).click();
    await page.getByRole('link', { name: 'The other page' }).click();
    await expect(page.getByRole('heading', { name: 'Page two' })).toBeVisible();
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.locator('.tg-toast', { hasText: 'It is back' })).toBeVisible();
    await expect(page.locator('.tg-toast', { hasText: 'Deleted' })).toHaveCount(0);
});

test.describe('without scripts', () => {
    test.use({ javaScriptEnabled: false });

    test('a search, a file, a dialog with an error, tabs and fields that depend still work', async ({
        page,
    }) => {
        await page.goto(address);
        await page.locator('input[name="q"]').fill('oak');
        await page.getByRole('button', { name: 'Search', exact: true }).click();
        await expect(rows(page)).toHaveCount(1);
        await page.goto('/preview/file-button/basic');
        await expect(page.locator('input[type="file"]')).toBeVisible();
        await expect(page.locator('button[type="submit"]')).toBeVisible();
        await page.goto('/preview/dialog/refused');
        await expect(page.locator('dialog[open]').first()).toBeVisible();
        await page.goto('/preview/screens/settings');
        await page.getByRole('tab', { name: 'Storage' }).click();
        await expect(page).toHaveURL(/#storage$/);
        await page.goto('/preview/fields/when?payer=company');
        await expect(page.getByLabel('Tax number')).toBeVisible();
        await page.goto('/preview/fields/when');
        await expect(page.getByLabel('Tax number')).toBeHidden();
    });
});

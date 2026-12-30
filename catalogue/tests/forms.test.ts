import type { Page } from '@playwright/test';
import { expect, listenTaken, settled, stopTime, test } from './test';

/** What is seen is what is sent, an error is said when it should, and nothing that was written is lost. */

const sent = (page: Page, name: string) =>
    page.locator(`[name="${name}"]`).evaluate((control: HTMLInputElement) => control.value);

test('an error waits until the field is left', async ({ page }) => {
    await page.goto('/preview/screens/repairs');
    await page.getByRole('button', { name: 'Oak side table' }).click();
    const email = page.getByRole('dialog').getByLabel('Email');
    // Not by its words: a screen reader is told the same, a moment later.
    const error = page.locator('#repair .tg-field-error', { hasText: 'Write an email like' });
    await settled(page);

    await email.fill('nora@');
    await expect(error).toBeHidden();
    await email.blur();
    await expect(error).toBeVisible();
    await expect(email).toHaveAttribute('aria-invalid', 'true');
    await email.fill('nora@example.com');
    await expect(error).toBeHidden();
});

test('an error that is heard says of which field it is', async ({ page }) => {
    await page.goto('/preview/date-picker/basic');
    const field = page.locator('.tg-field input:visible').first();
    const label = (await page.locator('.tg-field-label').first().textContent()) ?? '-';
    await field.fill('banana');
    await field.press('Tab');
    await expect(page.locator('[data-tg-live="polite"]')).toContainText(`${label.trim()}: `);
});

test('an error of the server stays until the field is written again', async ({ page }) => {
    await page.goto('/preview/field/error');
    const wrong = page.getByLabel('Email');
    await wrong.evaluate((control: HTMLInputElement) => {
        // Right for the browser: only the server knows that it is taken.
        control.value = 'nora@example.com';
    });
    await wrong.focus();
    await page.keyboard.press('Tab');
    await expect(wrong).toHaveAttribute('aria-invalid', 'true');
    await wrong.fill('nora@example.org');
    await expect(wrong).not.toHaveAttribute('aria-invalid', 'true');
});

test('a group with several answers asks for at least one, and forgives at once', async ({
    page,
}) => {
    await page.goto('/preview/checkbox-group/at-least-one');
    const group = page.getByRole('group', { name: 'Finishes' });
    await page.getByRole('button', { name: 'Ask for a price' }).click();
    await expect(group.getByText('Choose at least one')).toBeVisible();
    await expect(page.getByRole('checkbox', { name: 'Oil' })).toBeFocused();
    await page.getByRole('checkbox', { name: 'Soap' }).check();
    await expect(group.getByText('Choose at least one')).toBeHidden();
    await page.getByRole('button', { name: 'Ask for a price' }).click();
    await expect(page).toHaveURL(/least=soap/);
});

test('a number has its limits, as it is written', async ({ page }) => {
    await page.goto('/preview/field/number');
    const hours = page.getByLabel('Hours');
    for (const [text, isRight] of [
        ['12,5', true],
        ['41', false],
        ['0', false],
        ['40', true],
    ] as const) {
        await hours.fill(text);
        await hours.blur();
        await expect(hours).toHaveJSProperty('validity.valid', isRight);
        // Not by its text: what a screen reader is told stays for a while.
        await expect(page.locator('[data-tg-error-text]')).toBeVisible({ visible: !isRight });
    }
});

test('a form that is sent puts its button to work, only once', async ({ page }) => {
    await page.goto('/preview/button/saving');
    const sent = await page.evaluate(() => {
        const form = document.createElement('form');
        const button = document.querySelector<HTMLButtonElement>('[data-demo-save]');
        if (!button) return -1;
        button.replaceWith(form);
        const copy = button.cloneNode(true) as HTMLButtonElement;
        copy.type = 'submit';
        form.append(copy);
        let count = 0;
        // It would leave the page: it is enough to know that nobody stopped it.
        window.addEventListener('submit', (event) => {
            if (!event.defaultPrevented) count++;
            event.preventDefault();
        });
        copy.click();
        const isBusy = copy.ariaBusy;
        copy.click();
        form.requestSubmit();
        return { count, isBusy };
    });
    expect(sent).toEqual({ count: 1, isBusy: 'true' });
});

test('what is not saved is said, is brought back, and is not lost by leaving', async ({ page }) => {
    await page.goto('/preview/save-bar/basic');
    const name = page.getByLabel('Name of the workshop');
    const text = page.getByText('Not saved').first();
    const discard = page.getByRole('button', { name: 'Discard' });
    await expect(discard).toBeHidden();
    await name.fill('Holm');
    await expect(text).toBeVisible();
    // It floats, also with the end of the form far away.
    await page.setViewportSize({ width: 900, height: 320 });
    await expect(page.getByRole('button', { name: 'Save changes' }).first()).toBeInViewport();
    await discard.press('Enter');
    await expect(name).toHaveValue('Lindqvist & Holm');
    await expect(page.getByRole('button', { name: 'Save changes' }).first()).toBeFocused();
    await expect(discard).toBeHidden();

    await name.fill('Lindqvist');
    let asked = 0;
    page.on('dialog', async (dialog) => {
        asked++;
        await dialog.dismiss();
    });
    await page.close({ runBeforeUnload: true });
    await expect.poll(() => asked).toBe(1);
    await page.getByRole('button', { name: 'Save changes' }).first().click();
    await expect(discard).toBeHidden();
});

test('what is written while it is being saved goes on not saved', async ({ page }) => {
    await page.clock.install();
    await page.goto('/preview/save-bar/basic');
    await page.getByLabel('Street').fill('Rua Nova 4');
    await stopTime(page);
    await page.getByRole('button', { name: 'Save changes' }).click();
    await page.getByLabel('City').fill('Porto');
    await page.clock.runFor(1000);
    await expect(page.getByRole('button', { name: 'Saved' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Discard' })).toBeVisible();
    await expect(page.getByText('Not saved')).toBeVisible();
    await page.clock.resume();
    await page.getByRole('button', { name: 'Discard' }).click();
    await expect(page.getByLabel('City')).toHaveValue('');
    await expect(page.getByLabel('Street')).toHaveValue('Rua Nova 4');
});

test('a form is filled with every kind of control, and has nothing to save', async ({ page }) => {
    await page.goto('/preview/screens/repairs');
    await page.getByRole('button', { name: /Oak side table/ }).click();
    const panel = page.getByRole('dialog');
    await expect(panel.getByLabel('Customer')).toHaveValue('Nora Lindqvist');
    // Its face too, that has no name of its own.
    await expect(panel.getByRole('textbox', { name: 'Due' })).toHaveValue('8 Jan 2027');
    await expect(panel).not.toContainText('not saved');
    await panel.getByLabel('Customer').fill('Somebody');
    await page.getByRole('button', { name: /Beech stool/ }).click();
    await expect(panel.getByLabel('Customer')).toHaveValue('Pau Serra');
    await expect(panel.getByLabel('Notes')).toHaveValue('');
    await page.getByRole('button', { name: /Oak side table/ }).click();
    await expect(panel.getByLabel('Customer')).toHaveValue('Somebody');
    await expect(panel).toContainText('not saved');
});

test('the state of what saves itself is only news when it is', async ({ page }) => {
    await page.clock.install();
    await page.goto('/preview/save-state/while-it-is-written');
    const state = page.locator('#notes-state');
    const said = page.locator('[data-tg-live="polite"]');
    const seen = await state.evaluateHandle((element) => {
        const all: string[] = [];
        new MutationObserver(() => all.push(element.dataset.state ?? '')).observe(element, {
            attributeFilter: ['data-state'],
        });
        return all;
    });
    await stopTime(page);
    // A fast one is not seen, nor heard.
    await page.getByLabel('Notes').pressSequentially(' And');
    await page.clock.runFor(900);
    expect(new Set(await seen.jsonValue()).has('saving')).toBe(false);
    await expect(said).toHaveCount(0);
    await page.getByRole('button', { name: 'It is slow' }).click();
    await page.clock.runFor(1000);
    await expect(state.getByText('Saving')).toBeVisible();
    await page.clock.runFor(1000);
    await expect(state.getByText('Saved', { exact: true })).toBeVisible();
    // One that fails is, and it can be tried again.
    await page.getByRole('button', { name: 'It fails' }).click();
    await page.clock.runFor(1000);
    await expect(said).toContainText('It was not saved');
    await state.getByRole('button', { name: 'Try again' }).press('Enter');
    // If it fails again it is news again, and meanwhile the focus does not fall into nothing.
    await expect(state).toHaveAttribute('data-said', 'retry');
    await page.clock.runFor(1000);
    await expect(state.getByText('Saving')).toBeVisible();
    await expect(state).toBeFocused();
    await page.clock.runFor(1000);
    await expect(state.getByText('Saved', { exact: true })).toBeVisible();
    await expect(state).toBeFocused();
    await expect(said).toContainText('Saved');
});

test('a name is changed where it is read', async ({ page }) => {
    await page.goto('/preview/editable-text/basic');
    const name = page.getByRole('textbox', { name: 'Name of the piece' });
    const saved = () => page.evaluate(() => document.body.dataset.saved?.split('|') ?? []);
    await page.evaluate(() =>
        document.addEventListener('change', ({ target }) => {
            const { dataset } = document.body;
            const { value } = target as HTMLInputElement;
            dataset.saved = dataset.saved ? `${dataset.saved}|${value}` : value;
        }),
    );
    await name.fill('Something else');
    await name.press('Escape');
    await expect(name).toHaveValue('Oak side table');
    // Who works with the keyboard goes on from there.
    await expect(name).toBeFocused();
    // Never empty by mistake, and nothing is saved.
    await name.fill('  ');
    await name.press('Enter');
    await expect(name).toHaveValue('Oak side table');
    expect(await saved()).toEqual([]);
    await name.fill(' Oak table ');
    await name.press('Enter');
    await expect(name).toHaveValue('Oak table');
    expect(await saved()).toEqual(['Oak table']);
});

test('fields that depend on an answer are asked with it, are not sent without it, and keep what was written', async ({
    page,
}) => {
    await page.goto('/preview/fields/when');
    const tax = page.getByLabel('Tax number');
    await expect(tax).toBeHidden();
    const sent = () =>
        page.evaluate(() => Object.keys(Object.fromEntries(new FormData(document.forms[0]))));
    expect(await sent()).not.toContain('tax');
    // What is hidden and required does not stop the form.
    await page.getByLabel('Notes').fill('Ring twice');
    expect(await page.evaluate(() => document.forms[0]?.checkValidity())).toBe(true);
    // With the keyboard: Safari does not give the focus to what is pressed with the mouse.
    await page.getByRole('radio', { name: 'A person' }).focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('radio', { name: 'A company' })).toBeFocused();
    await tax.fill('NL 2041');
    expect(await sent()).toEqual(expect.arrayContaining(['tax', 'country']));
    // One that depends on another one that is not asked.
    await page.getByLabel('Country').selectOption('de');
    await expect(page.getByLabel('District court')).toBeVisible();
    await page.getByText('A person').click();
    await expect(tax).toBeHidden();
    await expect(page.getByLabel('District court')).toBeHidden();
    expect(await sent()).not.toContain('court');
    await page.getByText('A company').click();
    await expect(tax).toHaveValue('NL 2041');
    await expect(page.getByLabel('District court')).toBeVisible();
});

test('a quantity goes up and down, and stops at its ends', async ({ page }) => {
    await page.goto('/preview/quantity-field/basic');
    const field = page.getByRole('spinbutton', { name: 'Chairs' });
    const more = page.getByRole('button', { name: 'One more: Chairs' });
    const less = page.getByRole('button', { name: 'One less: Chairs' });
    await more.click();
    await expect(field).toHaveValue('5');
    await less.click({ clickCount: 2 });
    await expect(field).toHaveValue('3');
    await field.press('ArrowUp');
    await expect(field).toHaveValue('4');
    await field.press('PageUp');
    await expect(field).toHaveValue('12');
    await expect(more).toHaveAttribute('aria-disabled', 'true');
    await more.click({ force: true });
    await expect(field).toHaveValue('12');
    // Written, and out of its limits: it says so when it is left.
    await field.fill('20');
    await field.blur();
    await expect(page.locator('.tg-field-error').getByText('From 1 to 12 chairs')).toBeVisible();
    await less.click();
    await expect(field).toHaveValue('12');
    await expect(page.locator('.tg-field-error').getByText('From 1 to 12 chairs')).toBeHidden();
});

test('a code takes what is pasted with spaces, and says when it is complete', async ({ page }) => {
    await page.goto('/preview/code-field/basic');
    const field = page.getByRole('textbox', { name: 'Code' });
    await page.evaluate(() => {
        document.addEventListener('tg-complete', () => {
            document.title += '!';
        });
    });
    const title = await page.title();
    await field.focus();
    await field.evaluate((input) => {
        const data = new DataTransfer();
        data.setData('text', '123 456');
        const paste = new ClipboardEvent('paste', { bubbles: true, cancelable: true });
        Object.defineProperty(paste, 'clipboardData', { value: data });
        input.dispatchEvent(paste);
    });
    await expect(field).toHaveValue('123456');
    await expect(page).toHaveTitle(`${title}!`);
    await field.press('Backspace');
    await expect(field).toHaveValue('12345');
    await field.pressSequentially('a7');
    await expect(field).toHaveValue('123457');
    await expect(page).toHaveTitle(`${title}!!`);
});

test('a filter says how many are chosen, and takes them all out at once', async ({ page }) => {
    await page.goto('/preview/filter-menu/basic');
    const button = page.locator('[popovertarget="state"]');
    await expect(button).toHaveText(/State\s*2/);
    const { width } = (await button.boundingBox()) ?? { width: 0 };
    await button.focus();
    await page.keyboard.press('Enter');
    const first = page.getByRole('checkbox', { name: 'Waiting for wood' });
    await expect(first).toBeFocused();
    await page.keyboard.press('Space');
    await expect(button).toHaveText(/State\s*3/);
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('checkbox', { name: 'On the bench' })).toBeFocused();
    await page.evaluate(() => {
        document.addEventListener('change', () => {
            document.title += '!';
        });
    });
    const title = await page.title();
    await page.getByRole('button', { name: 'Show all' }).click();
    await expect(page).toHaveTitle(`${title}!`);
    await expect(first).not.toBeChecked();
    await expect(button).toHaveText('State');
    expect((await button.boundingBox())?.width).toBe(width);
    await page.keyboard.press('Escape');
    await expect(first).toBeHidden();
});

test('the filter by days says them, sends them and takes them out', async ({ page }) => {
    await page.goto('/preview/filter-dates/chosen');
    const button = page.locator('[popovertarget="chosen"]');
    await expect(button).toHaveText(/8\s–\s19 Dec/);
    const { width } = (await button.boundingBox()) ?? { width: 0 };
    const over = await button.boundingBox();
    await button.click();
    // Its button becomes it, as in a FilterMenu.
    await settled(page);
    const opened = await page.locator('#chosen').boundingBox();
    expect(Math.abs((opened?.y ?? 99) - (over?.y ?? 0))).toBeLessThan(1);
    await page.getByRole('textbox', { name: 'To' }).fill('12/12');
    await page.getByRole('textbox', { name: 'To' }).press('Enter');
    await expect(button).toHaveText(/8\s–\s12 Dec/);
    await page.getByRole('button', { name: 'Any day', exact: true }).last().click();
    await expect(page.locator('[name="first"]')).toHaveValue('');
    await expect(button.locator('[data-tg-filter-now]')).toHaveText('Dates');
    expect((await button.boundingBox())?.width).toBe(width);
});

test('a combobox finds with the keyboard, without accents, and never invents a value', async ({
    page,
}) => {
    await page.goto('/preview/combobox/basic');
    const customer = page.getByRole('combobox', { name: 'Customer' });
    await customer.focus();
    await expect(page.getByRole('listbox')).toBeHidden();
    await page.keyboard.type('nune');
    await expect(page.getByRole('option')).toHaveCount(1);
    await expect(customer).toHaveAttribute('aria-activedescendant', /customer-list-0/);
    await page.keyboard.press('Enter');
    await expect(customer).toHaveValue('Álvaro Núñez');
    await expect(page.getByRole('listbox')).toBeHidden();
    expect(await sent(page, 'customer')).toBe('alvaro@example.com');

    // Two with the same name are told apart by their second line.
    await customer.fill('nora l');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Tab');
    expect(await sent(page, 'customer')).toBe('nora.l@example.com');

    await customer.fill('zzz');
    await expect(
        page.locator('.tg-options-note', { hasText: 'Nobody has that name' }),
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(customer).toHaveValue('Nora Lindqvist, nora.l@example.com');
    // Touched and left as it was, it is still the same one.
    await customer.press('End');
    await page.keyboard.type('x');
    await page.keyboard.press('Backspace');
    await customer.blur();
    expect(await sent(page, 'customer')).toBe('nora.l@example.com');
    await customer.fill('');
    await customer.blur();
    expect(await sent(page, 'customer')).toBe('');
});

test('a combobox does not choose from the answer to something else', async ({ page }) => {
    await page.goto('/preview/combobox/from-the-server');
    const customer = page.getByRole('combobox');
    await customer.click();
    await expect(
        page.locator('.tg-options-note', { hasText: 'Nobody has that name' }),
    ).toBeHidden();
    await customer.fill('a');
    await expect(page.getByRole('option').first()).toBeVisible();
    let answer = () => {};
    const isAsked = new Promise<void>((done) => {
        answer = done;
    });
    await page.route('**/api/customers?q=nora', async (route) => {
        await isAsked;
        await route.continue();
    });
    await customer.fill('nora');
    await page.keyboard.press('Enter');
    expect(await sent(page, 'remote')).toBe('');
    answer();
    await expect(page.getByRole('option')).toHaveCount(1);
    await page.keyboard.press('Enter');
    expect(await sent(page, 'remote')).toBe('nora@example.com');

    await customer.fill('');
    await page.keyboard.press('Enter');
    expect(await sent(page, 'remote')).toBe('');
    await expect(customer).toHaveValue('');
});

test('a combobox asks the server, and says when it does not answer', async ({ page }) => {
    await page.goto('/preview/combobox/from-the-server');
    const customer = page.getByRole('combobox');
    await customer.fill('nora');
    await expect(page.getByRole('option')).toHaveCount(1);
    await page.keyboard.press('Enter');
    await expect(customer).toHaveValue('Nora Lindqvist');
    expect(await sent(page, 'remote')).toBe('nora@example.com');
    await customer.fill('fail');
    await expect(
        page.locator('.tg-options-note', { hasText: 'The customers did not arrive' }),
    ).toBeVisible();
    await customer.blur();
    await expect(customer).toHaveValue('Nora Lindqvist');
});

test('a list of hundreds is drawn little by little, and all of it can be reached', async ({
    page,
}) => {
    await page.goto('/preview/combobox/basic');
    const field = page.getByRole('combobox', { name: 'Customer' });
    await page
        .locator('select')
        .nth(1)
        .evaluate((select: HTMLSelectElement) => {
            for (let index = 1; index <= 600; index++)
                select.add(new Option(`Person ${index}`, `p${index}`));
        });
    await field.press('ArrowDown');
    const options = page.getByRole('option');
    await expect(options).toHaveCount(100);
    await expect(options.first()).toHaveAttribute('aria-setsize', /^6\d\d$/);
    await page.getByRole('listbox').evaluate((list) => list.scrollTo(0, list.scrollHeight));
    await expect(options).toHaveCount(200);
    // From the first one, up: the last one of all.
    await field.press('ArrowDown');
    await field.press('Home');
    await field.fill('person');
    await field.press('ArrowUp');
    await field.press('Enter');
    await expect(field).toHaveValue('Person 600');
});

test('a combobox with several answers chooses some with the keyboard, and takes them out', async ({
    page,
}) => {
    await page.goto('/preview/combobox/several');
    const face = page.getByRole('combobox', { name: 'Woods' });
    const select = page.locator('select[name="woods"]');
    const chosen = () =>
        select.evaluate((one: HTMLSelectElement) =>
            [...one.selectedOptions].map(({ value }) => value).join(),
        );
    await face.pressSequentially('pi');
    await face.press('Enter');
    // It goes on open, and empty, for the next one.
    await expect(face).toHaveValue('');
    await expect(page.getByRole('listbox')).toBeVisible();
    await face.pressSequentially('elm');
    await face.press('Enter');
    expect(await chosen()).toBe('elm,oak,pine,walnut');
    await face.press('Escape');
    await expect(page.getByRole('listbox')).toBeHidden();
    // The first Backspace only goes to the last one.
    await face.press('Backspace');
    await expect(page.getByRole('button', { name: 'Take out: Walnut' })).toBeFocused();
    await page.keyboard.press('Backspace');
    expect(await chosen()).toBe('elm,oak,pine');
    await page.getByRole('button', { name: 'Take out: Oak' }).click();
    expect(await chosen()).toBe('elm,pine');
});

test('a date is written in many ways, and a mistake is kept to correct it', async ({ page }) => {
    await page.goto('/preview/date-picker/basic');
    const due = page.getByLabel('Due', { exact: true });
    await expect(due).toHaveValue('8 Jan 2027');
    for (const [text, iso] of [
        ['9/2/27', '2027-02-09'],
        ['3 march 2027', '2027-03-03'],
        ['040527', '2027-05-04'],
        ['2027-06-07', '2027-06-07'],
        ['1.12.98', '1998-12-01'],
    ] as const) {
        await due.fill(text);
        await due.blur();
        expect(await sent(page, 'due'), text).toBe(iso);
    }
    await due.fill('31/2/27');
    await due.blur();
    await expect(due).toHaveAttribute('aria-invalid', 'true');
    await expect(due).toHaveValue('31/2/27');
    await expect(page.getByText('Write a day, such as 8/1', { exact: true })).toBeVisible();
    expect(await sent(page, 'due')).toBe('');
    await due.fill('28/2/27');
    await due.blur();
    await expect(due).toHaveValue('28 Feb 2027');
    await expect(due).not.toHaveAttribute('aria-invalid', 'true');
});

test('a date is chosen in its calendar with the keyboard', async ({ page }) => {
    await page.goto('/preview/date-picker/basic');
    const due = page.getByLabel('Due', { exact: true });
    const day = (iso: string) => page.locator(`[data-date="${iso}"]`);
    await due.focus();
    await page.keyboard.press('ArrowDown');
    await expect(day('2027-01-08')).toBeFocused();
    await expect(day('2027-01-08')).toHaveAccessibleName(/Friday,? 8 January 2027/);
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowDown');
    await expect(day('2027-01-16')).toBeFocused();
    await page.keyboard.press('Home');
    await expect(day('2027-01-11')).toBeFocused();
    await page.keyboard.press('PageDown');
    await expect(day('2027-02-11')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(due).toBeFocused();
    await expect(due).toHaveValue('11 Feb 2027');

    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
});

test('a date has limits, and other languages', async ({ page }) => {
    await page.goto('/preview/date-picker/limits');
    const van = page.getByLabel('Day of the van', { exact: true });
    await page.getByRole('button', { name: 'Choose a day' }).click();
    const early = page.locator('[data-date="2027-01-08"]');
    await expect(early).toHaveAttribute('aria-disabled', 'true');
    await early.click({ force: true });
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.locator('[data-date="2027-01-13"]').click();
    await expect(van).toHaveValue('13 Jan 2027');
    await van.fill('25/1/27');
    await van.blur();
    await expect(
        page.locator('.tg-field-error').getByText('Choose a day from 11 to 22 January'),
    ).toBeVisible();

    await page.goto('/preview/date-picker/spanish');
    const entrega = page.getByLabel('Entrega', { exact: true });
    await entrega.fill('12 de marzo de 2027');
    await entrega.blur();
    expect(await sent(page, 'entrega')).toBe('2027-03-12');
    await page.getByRole('button', { name: 'Elegir un día' }).click();
    await expect(page.getByText('marzo de 2027')).toBeVisible();
});

test('with a finger a date is the one of the phone', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ hasTouch: true, isMobile: true, baseURL });
    const page = await context.newPage();
    await page.goto('/preview/date-picker/basic');
    await expect(page.getByLabel('Due', { exact: true })).toHaveAttribute('type', 'date');
    await expect(page.getByRole('button', { name: 'Choose a day' })).toHaveCount(0);
    await context.close();
});

test('a date sent with the focus still in it', async ({ page }) => {
    await page.goto('/preview/date-picker/basic');
    await page.evaluate(() => {
        const form = document.createElement('form');
        form.addEventListener('submit', (event) => {
            event.preventDefault();
            document.body.dataset.sent = String(new FormData(form).get('due'));
        });
        const content = document.querySelector('.grid');
        content?.before(form);
        if (content) form.append(content);
    });
    const send = () => page.locator('form').evaluate((one: HTMLFormElement) => one.requestSubmit());
    const due = page.getByLabel('Due', { exact: true });
    const body = page.locator('body');
    await due.fill('9/2/2027');
    await send();
    await expect(body).toHaveAttribute('data-sent', '2027-02-09');

    // Wrong, it is not sent. Emptied, it is: Safari said that it was wrong.
    await due.fill('8/1/202');
    await send();
    await expect(due).toHaveAttribute('aria-invalid', 'true');
    await expect(body).toHaveAttribute('data-sent', '2027-02-09');
    await due.fill('');
    await send();
    await expect(body).toHaveAttribute('data-sent', '');
});

test('what is seen is what is sent, also when the browser goes back', async ({ page }) => {
    await page.goto('/preview/date-picker/basic');
    const due = page.getByLabel('Due', { exact: true });
    await due.fill('9/2/27');
    await due.blur();
    await page.goto('/preview/combobox/basic');
    const wood = page.getByRole('combobox', { name: 'Wood' });
    await wood.fill('elm');
    await page.keyboard.press('Enter');
    await page.goto('/preview/badge/all');
    await page.goBack();
    await page.waitForTimeout(200);
    const shown = (await wood.inputValue()).toLowerCase();
    expect(await sent(page, 'wood')).toBe(shown);
    await page.goBack();
    await page.waitForTimeout(200);
    const iso = await sent(page, 'due');
    await expect(due).toHaveValue(iso === '2027-02-09' ? '9 Feb 2027' : '8 Jan 2027');
});

test('the last day of a range cannot be before the first one', async ({ page }) => {
    await page.goto('/preview/date-range/basic');
    const first = page.getByRole('textbox', { name: 'First day' });
    const last = page.getByRole('textbox', { name: 'Last day' });
    const message = page
        .locator('.tg-field-error')
        .getByText('The last day is before the first one');
    await first.fill('25/8/2027');
    await first.blur();
    await expect(message).toBeVisible();
    await expect(first).not.toHaveAttribute('aria-invalid', 'true');
    await last.fill('30/8/2027');
    await last.blur();
    await expect(message).toBeHidden();
    await last.fill('1/8/2027');
    await last.blur();
    await expect(last).toHaveAttribute('aria-invalid', 'true');
    // In its calendar, what is before the first one cannot be chosen.
    await page.getByRole('button', { name: 'Choose a day: Last day' }).click();
    const day = (name: RegExp) => page.getByRole('button', { name });
    await expect(day(/ 24 August 2027/)).toHaveAttribute('aria-disabled', 'true');
    await expect(day(/ 25 August 2027/)).not.toHaveAttribute('aria-disabled');
});

test('files are added, refused with a reason, and taken out', async ({ page }) => {
    await page.goto('/preview/file-upload/basic');
    const input = page.locator('input[type="file"]');
    const file = (name: string, mimeType: string, size = 2_340_000) => ({
        name,
        mimeType,
        buffer: Buffer.alloc(size),
    });
    const names = () =>
        input.evaluate((one: HTMLInputElement) => [...(one.files ?? [])].map(({ name }) => name));

    await input.setInputFiles([file('before.jpg', 'image/jpeg'), file('notes.txt', 'text/plain')]);
    await expect(
        page.locator('.tg-field-error').getByText('notes.txt: it is not a photograph'),
    ).toBeVisible();
    await expect(page.getByText('2.3 MB')).toBeVisible();
    expect(await names()).toEqual(['before.jpg']);

    // Choosing again adds.
    await input.setInputFiles([
        file('after.jpg', 'image/jpeg'),
        file('big.jpg', 'image/jpeg', 11_000_000),
    ]);
    await expect(
        page.locator('.tg-field-error').getByText('big.jpg: it is more than 10 MB'),
    ).toBeVisible();
    expect(await names()).toEqual(['before.jpg', 'after.jpg']);

    await settled(page);
    await page.getByRole('button', { name: 'Take out before.jpg' }).click();
    expect(await names()).toEqual(['after.jpg']);
    await expect(page.getByRole('button', { name: 'Take out after.jpg' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('listitem')).toHaveCount(0);
    await expect(input).toBeFocused();
});

const csv = (name: string, size = 10) => ({
    name,
    mimeType: 'text/csv',
    buffer: Buffer.alloc(size, 'a'),
});

test('a file is sent as soon as it is chosen, and a wrong one says why', async ({ page }) => {
    await page.goto('/preview/file-button/basic');
    const button = page.getByRole('button', { name: 'Import prices' });
    const choose = async (file: ReturnType<typeof csv>) => {
        const chooser = page.waitForEvent('filechooser');
        await button.press('Enter');
        await (await chooser).setFiles(file);
    };
    await page.evaluate(() => {
        const { dataset } = document.body;
        document.addEventListener('submit', () => {
            dataset.times = String(Number(dataset.times ?? 0) + 1);
        });
    });
    const body = page.locator('body');
    await choose({ ...csv('table.png'), mimeType: 'image/png' });
    await expect(button).toHaveAccessibleDescription(/table\.png: it is not a CSV file/);
    await expect(button).not.toHaveAttribute('aria-busy');
    await choose(csv('prices.csv', 1_200_000));
    await expect(button).toHaveAccessibleDescription(/it is more than 1 MB/);
    await expect(body).not.toHaveAttribute('data-times');
    await choose(csv('prices.csv'));
    await expect(body).toHaveAttribute('data-times', '1');
    await expect(page.locator('.tg-field-error')).toBeHidden();
    await expect(page.getByText('prices.csv was imported.')).toBeVisible();
    await expect(button).not.toHaveAttribute('aria-busy');
});

const values = (page: Page) =>
    page
        .locator('[data-example="basic"] ol input')
        .evaluateAll((all) => all.map((one) => (one as HTMLInputElement).value.slice(0, 4)));

test('lines are added, moved with the arrows, taken out and brought back', async ({ page }) => {
    await page.goto('/preview/repeater/basic');
    const putBack = await listenTaken(page);
    await page.getByRole('button', { name: 'Add a step' }).click();
    await page.keyboard.type('Wait');
    expect(await values(page)).toEqual(['Sand', 'Give', 'Take', 'Wait']);
    await expect(page.locator('input[name="steps[3]"]')).toHaveValue('Wait');
    const handle = page.getByRole('button', { name: 'Move: 4' });
    await handle.press('ArrowUp');
    await expect(page.getByRole('button', { name: 'Move: 3' })).toBeFocused();
    await page.keyboard.press('ArrowUp');
    expect(await values(page)).toEqual(['Sand', 'Wait', 'Give', 'Take']);

    await page.getByRole('button', { name: 'Take out: 1' }).click();
    await expect.poll(() => values(page)).toEqual(['Wait', 'Give', 'Take']);
    await putBack();
    expect(await values(page)).toEqual(['Sand', 'Wait', 'Give', 'Take']);

    // It is a change of the form, and it goes back as it was.
    await page.getByRole('button', { name: 'Discard' }).click();
    await expect.poll(() => values(page)).toEqual(['Sand', 'Give', 'Take']);
    await expect(page.getByRole('button', { name: 'Discard' })).toBeHidden();
});

test('the handle of a line, only pressed, moves it up or down', async ({ page }) => {
    await page.goto('/preview/repeater/basic');
    await page.getByRole('button', { name: 'Move: 1' }).click();
    await expect(page.getByRole('menuitem', { name: 'Up' })).toBeDisabled();
    await settled(page);
    await page.getByRole('menuitem', { name: 'Down' }).click();
    await expect(page.getByRole('textbox').nth(1)).toHaveValue('Sand along the grain');
    await expect(page.getByRole('menu')).toBeHidden();
    // Safari does not give the focus to what is pressed.
    await expect(page.getByRole('button', { name: 'Move: 2' })).toBeFocused();
});

test('lines have a least and a most, and their pieces work', async ({ page }) => {
    await page.goto('/preview/repeater/several-fields');
    const add = page.getByRole('button', { name: 'Add wood' });
    await add.click();
    await page.keyboard.type('ch');
    await page.keyboard.press('Enter');
    await expect(page.locator('select[name="wood[2].kind"]')).toHaveValue('cherry');
    await page
        .getByRole('button', { name: /^One more/ })
        .last()
        .click();
    await expect(page.locator('input[name="wood[2].many"]')).toHaveValue('2');
    await add.click();
    await expect(add).toBeHidden();
    for (let time = 0; time < 3; time++) {
        await page.getByRole('button', { name: 'Take out: 1' }).click();
        await expect(page.locator('.tg-repeater-line')).toHaveCount(3 - time);
    }
    await expect(page.getByRole('button', { name: 'Take out: 1' })).toBeDisabled();
});

test('each new line has its own names, also the ones without brackets', async ({ page }) => {
    await page.goto('/preview/repeater/with-more-inside');
    const lines = page.locator('.tg-repeater-line');
    await page.getByRole('button', { name: 'Add another' }).click();
    await page.getByRole('button', { name: 'Add another' }).click();
    await expect(lines).toHaveCount(4);
    const ids = await page
        .locator('.tg-repeater-lines [id]')
        .evaluateAll((all) => all.map(({ id }) => id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.filter((id) => /new/.test(id))).toEqual([]);

    // The dots of the third one open its own, and it is as wide as two fields need.
    await lines.nth(2).getByRole('button', { name: 'More' }).click();
    const more = lines.nth(2).getByRole('dialog', { name: 'More' });
    await expect(more).toBeVisible();
    await expect.poll(async () => (await more.boundingBox())?.width ?? 0).toBeGreaterThan(200);

    // The label of what is closed does not move the handle.
    const [handle, field] = await Promise.all([
        lines.nth(1).locator('[data-tg-move]').boundingBox(),
        lines.nth(1).locator('.tg-box').first().boundingBox(),
    ]);
    const middle = (box: typeof field) => (box ? box.y + box.height / 2 : 0);
    expect(Math.abs(middle(handle) - middle(field))).toBeLessThan(1.5);
});

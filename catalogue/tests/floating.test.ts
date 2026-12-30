import { expect, settled, stopTime, test } from './test';

/** What opens over the page: where the focus goes, what closes it, and what is not lost. */

test('a dialog starts in its field, asks before it loses it, and Back closes it', async ({
    page,
}) => {
    await page.goto('/preview/button/variants');
    await page.goto('/preview/dialog/basic');
    const dialog = page.getByRole('dialog', { name: 'Invite somebody' });
    const open = page.getByRole('button', { name: 'Invite somebody' });

    await open.click();
    const email = page.getByLabel('Email');
    await expect(email).toBeFocused();
    await email.fill('nora@example.com');
    await page.keyboard.press('Escape');
    await expect(dialog.getByText('Leave without sending it?')).toBeVisible();
    await page.getByRole('button', { name: 'Go on' }).click();
    await expect(email).toHaveValue('nora@example.com');

    await page.goBack();
    await expect(dialog.getByText('Leave without sending it?')).toBeVisible();
    await page.getByRole('button', { name: 'Leave' }).click();
    await expect(dialog).toBeHidden();
    await expect(open).toBeFocused();
    await expect(page).toHaveURL(/dialog\/basic/);
});

test('a panel asks before it loses what was typed, inside itself', async ({ page }) => {
    await page.goto('/preview/panel/basic');
    await page.getByRole('button', { name: 'Oak side table' }).click();
    await page.getByLabel('Notes').fill('One leg is shorter');
    const panel = page.getByRole('dialog');
    await page.keyboard.press('Escape');
    await expect(panel.getByText('Leave without saving?')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Save repair' })).toBeHidden();
    const keep = page.getByRole('button', { name: 'Keep editing' });
    await expect(keep).toBeFocused();
    await keep.click();
    await expect(page.getByLabel('Notes')).toHaveValue('One leg is shorter');
    await expect(page.getByRole('button', { name: 'Save repair' })).toBeVisible();

    await page.getByRole('button', { name: 'Close' }).click();
    await page.getByRole('button', { name: 'Discard' }).click();
    await expect(panel).toBeHidden();
    await page.getByRole('button', { name: 'Oak side table' }).click();
    await expect(page.getByLabel('Notes')).toHaveValue(/^The left leg/);
});

test('a panel closes without asking after it is saved', async ({ page }) => {
    await page.clock.install();
    await page.goto('/preview/panel/basic');
    await page.getByRole('button', { name: 'Oak side table' }).click();
    await page.getByLabel('Notes').fill('One leg is shorter');
    const save = page.locator('button[type="submit"]');
    await stopTime(page);
    await save.click();
    await page.clock.runFor(1000);
    await expect(save).toHaveAccessibleName('Saved');
    await page.clock.resume();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
});

test('on a phone a panel is modal, and Back closes it', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/preview/button/variants');
    await page.goto('/preview/panel/basic');
    const panel = page.getByRole('dialog');
    const open = page.getByRole('button', { name: 'Oak side table' });

    await open.click();
    await expect(panel).toBeVisible();
    await page.goBack();
    await expect(panel).toBeHidden();
    await expect(page).toHaveURL(/panel\/basic/);
    await expect(open).toBeFocused();

    // Closed in another way, it leaves no step behind.
    await open.click();
    await settled(page);
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(panel).toBeHidden();
    await expect.poll(() => page.evaluate(() => history.state?.tgDialog)).toBeUndefined();
    await page.goBack();
    await expect(page).toHaveURL(/button\/variants/);
});

test('a dialog that destroys starts on what is safe, and says what was chosen', async ({
    page,
}) => {
    await page.goto('/preview/confirm-dialog/danger');
    await page.evaluate(() => {
        document.addEventListener('tg-confirm', () => {
            document.body.dataset.confirmed = '';
        });
    });
    const dialog = page.getByRole('alertdialog', { name: 'Delete the workshop?' });
    const open = page.getByRole('button', { name: 'Delete the workshop' }).first();

    await open.click();
    await expect(dialog).toHaveAccessibleDescription(/cannot be brought back/);
    await expect(page.getByRole('button', { name: 'Keep it' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(dialog).toBeHidden();
    await expect(page.locator('body')).not.toHaveAttribute('data-confirmed');

    await open.click();
    // The press that opened it is not its answer.
    await page.waitForTimeout(450);
    await dialog.getByRole('button', { name: 'Delete the workshop' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.locator('body')).toHaveAttribute('data-confirmed');
    await expect(open).toBeFocused();
});

test('a dialog that the server draws with an error starts open, in that field', async ({
    page,
}) => {
    await page.goto('/preview/dialog/refused');
    await expect(page.getByRole('dialog', { name: 'Invite somebody' })).toBeVisible();
    await expect(page.getByLabel('Email')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(page.url()).toContain('/dialog/refused');
});

test('a password is not written in the page when it is sent', async ({ page }) => {
    await page.goto('/preview/dialog/all');
    const dialog = page.locator('dialog:has(form)').first();
    await dialog.evaluate((one: HTMLDialogElement) => {
        // One that is really sent, to a place that is not this page.
        const form = document.createElement('form');
        one.append(form);
        const frame = document.createElement('iframe');
        frame.name = 'away';
        document.body.append(frame);
        form.target = 'away';
        form.noValidate = true;
        const secret = Object.assign(document.createElement('input'), {
            type: 'password',
            name: 'secret',
            value: 'oak and glue',
        });
        const plain = Object.assign(document.createElement('input'), {
            name: 'plain',
            value: 'pine',
        });
        form.append(secret, plain);
        form.requestSubmit();
    });
    await expect(dialog.locator('[name="plain"]')).toHaveAttribute('value', 'pine');
    expect(await dialog.locator('[name="secret"]').getAttribute('value')).toBeNull();
});

test('a menu is used with the keyboard', async ({ page }) => {
    await page.goto('/preview/screens/repairs');
    const trigger = page.getByRole('button', { name: 'Due date' });
    const item = (name: string) => page.getByRole('menuitemradio', { name });

    await trigger.focus();
    await page.keyboard.press('ArrowDown');
    await expect(item('Due date')).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(item('Price')).toBeFocused();
    await page.keyboard.press('c');
    await expect(item('Customer')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu')).toBeHidden();
    await expect(trigger).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(item('Due date')).toBeFocused();
    await page.keyboard.press('End');
    await page.keyboard.press('Home');
    await page.keyboard.press('p');
    await expect(item('Price')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menu')).toBeHidden();
    await expect(page.locator('[data-row]').first()).toContainText('Elm table top');
    await expect(page.locator('#order [data-value="price"]')).toHaveAttribute(
        'aria-checked',
        'true',
    );
});

test('a panel follows the list, and closes without losing anything', async ({ page }) => {
    await page.goto('/preview/screens/repairs');
    const panel = page.getByRole('dialog');
    const row = (name: string) => page.getByRole('button', { name });

    await row('Oak side table').click();
    await expect(panel.getByRole('heading')).toHaveText('Oak side table');
    await row('Beech stool').click({ position: { x: 40, y: 20 } });
    await expect(panel.getByRole('heading')).toHaveText('Beech stool');
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(row('Beech stool')).toBeFocused();

    await row('Beech stool').click();
    await page.mouse.click(20, 600);
    await expect(panel).toBeHidden();

    await row('Beech stool').click();
    await panel.getByLabel('Notes').fill('One leg is shorter');
    await page.mouse.click(20, 600);
    await expect(panel).toBeVisible();

    // Neither Escape nor another row loses what was typed.
    await row('Oak side table').click({ position: { x: 40, y: 20 } });
    await expect(panel.getByLabel('Notes')).toHaveValue(/^The left leg/);
    await page.keyboard.press('Escape');
    await expect(row('Beech stool')).toContainText('not saved');
    await row('Beech stool').click();
    await expect(panel.getByLabel('Notes')).toHaveValue('One leg is shorter');
});

test('Escape closes the menu before the panel', async ({ page }) => {
    await page.goto('/preview/screens/repairs');
    const panel = page.getByRole('dialog');
    await page.getByRole('button', { name: 'Oak side table' }).click();
    await panel.getByRole('button', { name: 'More actions' }).click();
    await expect(page.getByRole('menu')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu')).toBeHidden();
    await expect(panel).toBeVisible();
});

test('a message goes away alone, but not while it is being used', async ({ page }) => {
    await page.clock.install();
    await page.goto('/preview/toast/basic');
    await stopTime(page);
    const saved = page.locator('.tg-toast').filter({ hasText: 'Repair saved' });
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(saved).toBeVisible();
    await page.clock.runFor(6000);
    await expect(saved).toBeHidden();

    await page.getByRole('button', { name: 'Delete' }).first().click();
    const deleted = page.locator('.tg-toast').filter({ hasText: 'Beech stool deleted' });
    await deleted.hover();
    await page.clock.runFor(60_000);
    await expect(deleted).toBeVisible();

    // The focus holds it too.
    const undo = page.getByRole('button', { name: 'Undo' });
    await undo.focus();
    await page.mouse.move(5, 5);
    await page.clock.runFor(60_000);
    await expect(undo).toBeVisible();
    await undo.press('Enter');
    await page.clock.runFor(300);
    await expect(deleted).toBeHidden();
    await expect(page.locator('.tg-toast', { hasText: 'Beech stool is back' })).toBeVisible();
});

test('a message is over an open dialog, and stays when it closes', async ({ page }) => {
    await page.clock.install();
    await page.goto('/preview/toast/basic');
    await page.getByRole('button', { name: 'Inside a dialog' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Delete' }).click();
    const undo = page.getByRole('button', { name: 'Undo' });
    await expect(undo).toBeVisible();
    await undo.click({ trial: true });
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await undo.click();
    await expect(page.locator('.tg-toast', { hasText: 'Beech stool is back' })).toBeVisible();
});

test('a tooltip is there for the keyboard, and Escape hides only it', async ({ page }) => {
    await page.goto('/preview/tooltip/basic');
    const button = page.getByRole('button', { name: '8 Jan' });
    const tip = page.locator('.tg-tooltip');
    await button.hover();
    await expect(tip).toHaveText('Friday, 8 January 2027');
    await page.mouse.move(5, 300);
    await expect(tip).toBeHidden();

    await page.keyboard.press('Shift');
    await button.focus();
    await expect(tip).toBeVisible();
    await expect(button).toHaveAccessibleDescription('Friday, 8 January 2027');
    await page.keyboard.press('Escape');
    await expect(tip).toBeHidden();
    await expect(button).toBeFocused();
});

test('a popover takes the focus, and gives it back', async ({ page }) => {
    await page.goto('/preview/popover/with-fields');
    const button = page.getByRole('button', { name: 'Change the budget' });
    await button.press('Enter');
    await expect(page.getByLabel('Budget of December')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(button).toBeFocused();
});

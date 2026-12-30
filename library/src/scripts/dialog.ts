/**
 * Dialogs and panels: a <dialog data-tg-dialog>.
 *
 * A button opens one with commandfor and command="show-modal", and closes it
 * with command="close": the browser's own commands, so both work before this
 * script arrives. This adds what the browser does not do:
 *
 * - a panel is not modal when there is room, so the page stays in use;
 * - a press on nothing, outside, closes it; the browser's Back too when it is modal;
 * - the page behind a modal does not move;
 * - what was typed and not saved is asked about, inside the dialog itself;
 * - the focus goes back to what opened it, also in Safari.
 *
 * `tg-close` is sent before it closes, and can be prevented.
 */
import { isComposing } from './composing';
import { whenAdded } from './face';
import { elementsOf, isChanged, isPassword, nameFiles, sentFiles, sentPasswords } from './form';
import { isFirst, leaveToBrowser } from './once';
import './quiet';
import { inOrder, noteOpen, openedAt, topModal } from './top';

export { isChanged };

const DIALOG = 'dialog[data-tg-dialog]';
/** Under this width a panel would hide the page: then it is modal. */
const NARROW = '(width < 64rem)';
/** What does something when it is pressed: then a panel stays as it is. */
const CONTROL =
    'a, button, input, select, textarea, label, summary, [tabindex]:not([tabindex="-1"]), [contenteditable], :popover-open';
/** The second click of a double one is not to close what the first opened. */
const DOUBLE_MS = 400;
const DOUBLE_PX = 8;

/** What a listener of the closing does, as going to another page, has started by then. */
const SETTLE_MS = 100;
const openers = new WeakMap<HTMLDialogElement, HTMLElement>();
let pressed = { x: 0, y: 0, at: Number.NEGATIVE_INFINITY, isDouble: false };
/** A step back in the history that is ours has not arrived yet. */
let isLeaving = false;
/** Our step is still there, because the page seemed to be going away. */
let isLeftOver = false;
let leaveTimer = 0;
let unloadedAt = Number.NEGATIVE_INFINITY;

function dialogOf(target: EventTarget | null): HTMLDialogElement | null {
    return target instanceof HTMLDialogElement && target.matches(DIALOG) ? target : null;
}

function openDialogs(): HTMLDialogElement[] {
    return inOrder(document.querySelectorAll<HTMLDialogElement>(`${DIALOG}[open]`));
}

function hasModal(): boolean {
    return openDialogs().some(isModal);
}

function isModal(dialog: HTMLDialogElement): boolean {
    return dialog.matches(':modal');
}

/**
 * Call it when the form was saved without leaving the page: this is now what it has. With
 * `sent`, the `FormData` that was sent, what was written meanwhile is still not saved.
 */
export function markSaved(form: HTMLFormElement, sent?: FormData): void {
    for (const control of elementsOf(form)) {
        const own = control as HTMLInputElement;
        const values = sent && own.name ? sent.getAll(own.name).map(String) : null;
        const has = (value: string, isNow: boolean) => values?.includes(value) ?? isNow;
        if (control instanceof HTMLSelectElement)
            for (const option of control.options) {
                const { selected } = option;
                option.defaultSelected = has(option.value, selected);
                if (option.selected !== selected) option.selected = selected;
            }
        else if (own.type === 'file')
            sentFiles.set(own, nameFiles(sent ? sent.getAll(own.name) : (own.files ?? [])));
        else if (isPassword(own)) sentPasswords.set(own, values?.[0] ?? own.value);
        else if (own.type === 'checkbox' || own.type === 'radio') {
            const { checked } = own;
            own.defaultChecked = has(own.value, checked);
            if (own.checked !== checked) own.checked = checked;
        } else if (
            control instanceof HTMLTextAreaElement ||
            (control instanceof HTMLInputElement && own.type !== 'hidden')
        ) {
            const [value] = values ?? [];
            const now = own.value;
            if (values?.length === 1 && value !== undefined) own.defaultValue = value;
            else if (has(now, true)) own.defaultValue = now;
            // Where nobody has written, the browser shows the default: it would change what is seen.
            if (own.value !== now) own.value = now;
        }
    }
    delete form.closest<HTMLElement>(DIALOG)?.dataset.asking;
    form.dispatchEvent(new CustomEvent('tg-saved', { bubbles: true, detail: sent }));
}

function changedForm(dialog: HTMLDialogElement): HTMLFormElement | undefined {
    return [...dialog.querySelectorAll('form')].find(isChanged);
}

/** What is in the same dialog as the form that is sent goes with it. */
function hasUnsaved(sent?: HTMLFormElement): boolean {
    return openDialogs().some(
        (dialog) =>
            !(sent && dialog.contains(sent)) &&
            dialog.querySelector('[data-tg-unsaved]') &&
            changedForm(dialog),
    );
}

function hasStep(): boolean {
    return Boolean(history.state?.tgDialog);
}

/**
 * Astro's router hears each step back before us in Chromium, and would load the page again.
 * There, the Back of a phone already closes a dialog without help.
 */
const isOfBrowser = () =>
    'CloseWatcher' in window &&
    document.querySelector('meta[name="astro-view-transitions-enabled"]') !== null;

/** The browser's Back closes a modal instead of leaving the page: one step for all that are open. */
function addStep(): void {
    if (isOfBrowser()) return;
    clearTimeout(leaveTimer);
    isLeftOver = false;
    if (!isLeaving && !hasStep()) history.pushState({ ...history.state, tgDialog: true }, '');
}

/** Not at once: another one may open, and a step back would stop the page that was called. */
function removeStep(): void {
    clearTimeout(leaveTimer);
    leaveTimer = window.setTimeout(() => {
        if (isLeaving || !hasStep() || hasModal()) return;
        isLeftOver = performance.now() - unloadedAt < 1000;
        if (isLeftOver) return;
        isLeaving = true;
        history.back();
    }, SETTLE_MS);
}

/** The page behind stays where it is, and as wide as it was. */
function lockPage(): void {
    const { dataset, clientWidth } = document.documentElement;
    dataset.tgLocked ??= window.innerWidth > clientWidth ? 'bar' : '';
}

function unlockPage(): void {
    if (!hasModal()) delete document.documentElement.dataset.tgLocked;
}

/** Drawn again, or taken out: its `close` goes to nobody, and the page would stay still. */
function watchLeave(dialog: HTMLDialogElement): void {
    const seen = new MutationObserver(() => {
        if (dialog.isConnected && dialog.open) return;
        seen.disconnect();
        if (dialog.isConnected) return;
        unlockPage();
        removeStep();
    });
    seen.observe(document, { childList: true, subtree: true });
}

/** The item of a menu is gone when the dialog closes: its button is still there. */
function stays(opener: HTMLElement): HTMLElement {
    const menu = opener.closest('[popover][id]');
    const button = menu && document.querySelector(`[popovertarget="${CSS.escape(menu.id)}"]`);
    return button instanceof HTMLElement ? button : opener;
}

/** Opens it, or only moves the focus to it if it is open. `false` when another panel has to be saved first. */
export function openDialog(dialog: HTMLDialogElement, opener?: HTMLElement | null): boolean {
    if (!dialog.open) {
        const asModal = dialog.dataset.tgDialog !== 'panel' || matchMedia(NARROW).matches;
        // Two panels would be one over the other.
        if (!asModal)
            for (const other of openDialogs())
                if (!isModal(other) && !requestClose(other)) return false;

        if (opener) {
            openers.set(dialog, stays(opener));
            // It grows from the height of what was pressed.
            const from = opener.getBoundingClientRect();
            dialog.style.setProperty('--tg-from-y', `${from.top + from.height / 2}px`);
        }
        delete dialog.dataset.asking;
        noteOpen(dialog);
        if (asModal) {
            lockPage();
            dialog.showModal();
            addStep();
            watchLeave(dialog);
        } else dialog.show();
    } else if (opener) openers.set(dialog, stays(opener));

    // What is marked, or the dialog itself and not the first button that it has. Also
    // when only its content changes, so that its new title is read.
    const first = dialog.querySelector<HTMLElement>('[autofocus]') ?? dialog;
    first.focus({ preventScroll: true });
    return true;
}

/**
 * Closes it for good, without asking. The focus goes back to what opened it, or to
 * `returnTo` when that is gone too, as after deleting its row.
 */
export function closeDialog(dialog: HTMLDialogElement, returnTo?: HTMLElement | null): void {
    if (!dialog.open) return;
    // In Safari a button that is pressed does not have it.
    const { activeElement } = document;
    const hadFocus = dialog.contains(activeElement) || activeElement === document.body;
    dialog.close();
    if (hadFocus) (returnTo ?? openers.get(dialog))?.focus({ preventScroll: true });
}

/** Closes it, unless something typed would be lost or a `tg-close` listener prevents it. */
export function requestClose(dialog: HTMLDialogElement): boolean {
    if (!dialog.open) return true;

    const question = dialog.querySelector<HTMLElement>('[data-tg-unsaved]');
    if (question && changedForm(dialog)) {
        dialog.dataset.asking = '';
        question.querySelector<HTMLElement>('[data-tg-keep]')?.focus();
        return false;
    }
    if (!dialog.dispatchEvent(new CustomEvent('tg-close', { bubbles: true, cancelable: true })))
        return false;

    closeDialog(dialog);
    return true;
}

function isInside(element: Element, { x, y }: { x: number; y: number }): boolean {
    const box = element.getBoundingClientRect();
    return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
}

function onPointerdown(event: PointerEvent): void {
    const isDouble =
        event.timeStamp - pressed.at < DOUBLE_MS &&
        Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) < DOUBLE_PX;
    pressed = { x: event.clientX, y: event.clientY, at: event.timeStamp, isDouble };
}

/** Pressed and let go outside. Selecting a text, or missing with something typed, is not that. */
function onClick(event: MouseEvent): void {
    const target = event.target instanceof Element ? event.target : null;
    if (event.detail === 0 || pressed.isDouble || event.defaultPrevented) return;

    const dialog = openDialogs().at(-1);
    if (!dialog || isInside(dialog, pressed) || isInside(dialog, event)) return;
    // Over a modal, everything outside it is the dialog itself, as its backdrop.
    if (isModal(dialog) ? target !== dialog : target?.closest(`${CONTROL}, dialog`)) return;
    if (changedForm(dialog) || getSelection()?.isCollapsed === false) return;
    requestClose(dialog);
}

/** A list or a menu that is open: Escape is for it. */
function hasListOpen(): boolean {
    const lists = ['[popover]:not([popover="manual"]):popover-open'];
    if (CSS.supports('selector(:open)')) lists.push('select:open');
    return document.querySelector(lists.join()) !== null;
}

/** The button of a ConfirmDialog that says yes. */
function yesOf(target: EventTarget | null): HTMLElement | null {
    return target instanceof Element ? target.closest<HTMLElement>('[data-tg-confirm]') : null;
}

/** The `close` of these is only half of a turn. */
const turning = new WeakSet<HTMLDialogElement>();
let isTurning = false;
/** A tablet was turned with a panel open: it is modal or not as the window is now, and nothing in it is lost. */
function turn(dialog: HTMLDialogElement, asModal: boolean): void {
    const { activeElement } = document;
    const body = dialog.querySelector('.tg-dialog-body');
    const top = body?.scrollTop ?? 0;
    turning.add(dialog);
    isTurning = true;
    dialog.close();
    if (asModal) {
        lockPage();
        dialog.showModal();
        addStep();
        watchLeave(dialog);
    } else {
        dialog.show();
        unlockPage();
        removeStep();
    }
    if (body) body.scrollTop = top;
    if (activeElement instanceof HTMLElement && dialog.contains(activeElement))
        activeElement.focus({ preventScroll: true });
    isTurning = false;
}

/** All of the panels, from the one that was opened first. Under a question, when it closes. */
function turnAll(): void {
    const isPanel = (dialog: Element) => (dialog as HTMLElement).dataset.tgDialog === 'panel';
    if (![...document.querySelectorAll('dialog:modal')].every(isPanel)) return;
    const { matches } = matchMedia(NARROW);
    for (const dialog of openDialogs().filter(isPanel))
        if (isModal(dialog) !== matches) turn(dialog, matches);
}

if (isFirst('dialogs')) {
    matchMedia(NARROW).addEventListener('change', turnAll);
    // Nobody has left the field: what is half written in it is not finished, nor looked at.
    for (const type of ['blur', 'focus', 'focusout', 'focusin'])
        window.addEventListener(
            type,
            (event) => {
                if (isTurning) event.stopImmediatePropagation();
            },
            true,
        );
    window.addEventListener(
        'close',
        (event) => {
            const dialog = dialogOf(event.target);
            if (dialog && turning.delete(dialog)) event.stopImmediatePropagation();
        },
        true,
    );
    // `command`, `cancel` and `close` do not bubble.
    document.addEventListener(
        'command',
        (event) => {
            const dialog = dialogOf(event.target);
            if (!dialog) return;
            const { command, source } = event as CommandEvent;
            if (command === 'show-modal') {
                event.preventDefault();
                openDialog(dialog, source as HTMLElement | null);
            } else if (command === 'close' || command === 'request-close') {
                event.preventDefault();
                requestClose(dialog);
            }
        },
        true,
    );
    document.addEventListener(
        'cancel',
        (event) => {
            const dialog = dialogOf(event.target);
            if (!dialog) return;
            event.preventDefault();
            requestClose(dialog);
        },
        true,
    );
    // However it was closed: its step in the history goes with it.
    document.addEventListener(
        'close',
        (event) => {
            const dialog = dialogOf(event.target);
            if (!dialog || dialog.open) return;
            unlockPage();
            removeStep();
            turnAll();
        },
        true,
    );

    document.addEventListener('pointerdown', onPointerdown, true);
    document.addEventListener('click', onClick);

    // On the window: after everything that has its own Escape. Also for a modal, because
    // the browser only asks once, and the next Escape would close it without an answer.
    window.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape' || event.defaultPrevented || isComposing(event)) return;
        const dialog = openDialogs().at(-1);
        const modal = topModal();
        if (!dialog || (modal && modal !== dialog) || hasListOpen()) return;
        event.preventDefault();
        requestClose(dialog);
    });

    // The press that opened a question is not its answer: held, or given twice.
    document.addEventListener(
        'keydown',
        (event) => {
            if (event.repeat && event.key === 'Enter' && yesOf(event.target))
                event.preventDefault();
        },
        true,
    );
    document.addEventListener(
        'click',
        (event) => {
            // Somebody quick, who has already gone to the button, means it.
            if (event.detail > 0 && !pressed.isDouble) return;
            const dialog = yesOf(event.target)?.closest('dialog');
            if (!dialog || performance.now() - openedAt(dialog) > DOUBLE_MS) return;
            event.preventDefault();
            event.stopImmediatePropagation();
        },
        true,
    );

    document.addEventListener('click', (event) => {
        const button =
            event.target instanceof Element ? event.target.closest('[data-tg-confirm=""]') : null;
        const asked = button?.closest<HTMLDialogElement>(DIALOG);
        if (!asked) return;
        // Prevented, it stays open: whoever does the work closes it when it is done.
        const answer = new CustomEvent('tg-confirm', { bubbles: true, cancelable: true });
        if (asked.dispatchEvent(answer)) closeDialog(asked);
    });

    document.addEventListener('click', (event) => {
        const button =
            event.target instanceof Element
                ? event.target.closest('[data-tg-keep], [data-tg-discard]')
                : null;
        const dialog = button?.closest<HTMLDialogElement>(DIALOG);
        if (!button || !dialog) return;
        delete dialog.dataset.asking;
        if (button.matches('[data-tg-keep]')) {
            dialog.focus({ preventScroll: true });
            return;
        }
        for (let form = changedForm(dialog); form; form = changedForm(dialog)) {
            form.reset();
            // What a reset does not bring back is not asked about again.
            markSaved(form);
        }
        requestClose(dialog);
    });

    // Whoever goes on writing has already answered.
    for (const type of ['input', 'tg-face-input'])
        document.addEventListener(type, (event) => {
            const dialog = event.target instanceof Element ? event.target.closest(DIALOG) : null;
            if (dialog instanceof HTMLElement) delete dialog.dataset.asking;
        });
    // On the window: after everything that could have stopped it. Then a script says when it is saved.
    window.addEventListener('submit', (event) => {
        if (event.target instanceof HTMLFormElement && !event.defaultPrevented)
            if (event.target.closest(DIALOG)) markSaved(event.target);
    });
    // With something else that is not saved, Astro's router does not send it: the browser asks.
    window.addEventListener('submit', ({ target }) => leaveToBrowser(target, hasUnsaved), true);
    // Leaving the page would lose it too.
    window.addEventListener('beforeunload', (event) => {
        unloadedAt = performance.now();
        if (hasUnsaved()) event.preventDefault();
    });

    // Astro's router does not leave the page: without it, the browser asks as always.
    document.addEventListener('astro:before-preparation', (event) => {
        const { sourceElement, formData } = event as Event & {
            sourceElement?: Element;
            formData?: FormData;
        };
        const form =
            sourceElement instanceof HTMLButtonElement ? sourceElement.form : sourceElement;
        if (formData) {
            if (form instanceof HTMLFormElement && form.closest(DIALOG)) markSaved(form);
        } else if (hasUnsaved()) event.preventDefault();
    });

    // First, before a router that also listens: this step back is only ours.
    window.addEventListener(
        'popstate',
        (event) => {
            const modal = openDialogs().filter(isModal).at(-1);
            if (isLeaving) {
                isLeaving = false;
                event.stopImmediatePropagation();
                // Opened again while its old step was going.
                if (modal) addStep();
                return;
            }
            if (!modal) {
                // Back or forward to a step that is of nobody now.
                if (hasStep()) removeStep();
                else if (isLeftOver) {
                    isLeftOver = false;
                    event.stopImmediatePropagation();
                    history.back();
                }
                return;
            }
            if (hasStep()) return;
            event.stopImmediatePropagation();
            requestClose(modal);
            // It may stay open, with its question, or there may be another one under it.
            if (hasModal()) addStep();
        },
        true,
    );
    // Drawn again by the server, with what was wrong.
    whenAdded(`${DIALOG}[data-tg-open]`, (dialog) => {
        delete dialog.dataset.tgOpen;
        // Until here it was open without covering the page, so that it works without this script.
        dialog.removeAttribute('open');
        openDialog(dialog as HTMLDialogElement);
        const wrong = dialog.querySelector<HTMLElement>('[data-tg-control][aria-invalid="true"]');
        wrong?.focus({ preventScroll: true });
    });
    // The page was loaded again with one open, or the browser had kept it.
    window.addEventListener('pageshow', () => {
        if (hasStep()) removeStep();
    });
}

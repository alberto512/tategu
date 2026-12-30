/**
 * The button that tells its own state: what it does, that it is doing it, and
 * that it is done. All its labels are in the markup, one over the other, so its
 * width never changes.
 *
 * A form that is really sent puts its button to work alone, and is not sent
 * twice. When a script sends it, the script says the state.
 */

import { announce } from './announce';
import { elementsOf } from './form';
import { isFirst } from './once';

export type ButtonState = 'idle' | 'busy' | 'done';

/** Without a button nothing happens: a form that a script sends has no `submitter`. */
export function setButtonState(button: HTMLElement | null | undefined, state: ButtonState): void {
    if (!button) return;
    if (state === 'idle') delete button.dataset.state;
    else button.dataset.state = state;

    if (state === 'busy') button.setAttribute('aria-busy', 'true');
    else button.removeAttribute('aria-busy');

    const label = button.querySelector(`[data-face="${state}"]`)?.textContent?.trim();
    if (state !== 'idle' && label) announce(label, button);
}

function submittersOf(form: HTMLFormElement): HTMLButtonElement[] {
    return elementsOf(form).filter(
        (element): element is HTMLButtonElement =>
            element instanceof HTMLButtonElement && element.type === 'submit',
    );
}

if (isFirst('buttons')) {
    /** The one that this script has made busy, while its page goes. */
    let sending: HTMLElement | undefined;

    // A busy button is not pressed twice. It is not `disabled`, or it would lose the focus.
    document.addEventListener(
        'click',
        (event) => {
            if (!(event.target instanceof Element)) return;
            if (!event.target.closest('.tg-button[aria-busy="true"]')) return;
            event.preventDefault();
            event.stopImmediatePropagation();
        },
        true,
    );
    // Nor with Enter in a field.
    document.addEventListener(
        'submit',
        (event) => {
            const form = event.target as HTMLFormElement;
            if (!submittersOf(form).some((button) => button.ariaBusy === 'true')) return;
            event.preventDefault();
            event.stopImmediatePropagation();
        },
        true,
    );
    // On the window: after everything that could have stopped it.
    window.addEventListener('submit', (event) => {
        const form = event.target as HTMLFormElement;
        const button = event.submitter ?? submittersOf(form)[0];
        // Sent to another tab, or only to close a dialog: this page stays.
        const target = form.getAttribute('target') || '_self';
        const stays = form.getAttribute('method') === 'dialog' || target !== '_self';
        if (event.defaultPrevented || stays || !button?.querySelector('[data-face="busy"]')) return;
        setButtonState(button, 'busy');
        sending = button;
    });
    // The browser asked if it should leave, because of something else that is not saved, and the
    // person stays: nothing was sent.
    window.addEventListener('beforeunload', (event) => {
        setTimeout(() => {
            if (event.defaultPrevented && sending) setButtonState(sending, 'idle');
            sending = undefined;
        });
    });
    // Astro's router sends the form itself, and says when it starts and when it has ended.
    document.addEventListener('astro:before-preparation', (event) => {
        const { sourceElement, formData } = event as Event & {
            sourceElement?: Element;
            formData?: FormData;
        };
        const button =
            sourceElement instanceof HTMLFormElement
                ? submittersOf(sourceElement)[0]
                : sourceElement;
        if (!formData || !(button instanceof HTMLButtonElement)) return;
        if (!button.querySelector('[data-face="busy"]')) button.ariaBusy = 'true';
        else setButtonState(button, 'busy');
    });
    // Back to a page that the browser had kept: nothing is being sent there.
    window.addEventListener('pageshow', (event) => {
        if (!event.persisted) return;
        for (const button of document.querySelectorAll<HTMLElement>('.tg-button[data-state]'))
            setButtonState(button, 'idle');
    });
}

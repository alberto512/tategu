/**
 * Filters: asks the server for the same page with what was chosen, and changes only the
 * list. Without this script the form is sent as any other.
 */
import { elementsOf, isChanged } from './form';
import { isFirst } from './once';
import { askPage, claimParts, hasParts, putParts } from './refresh';

const FORM = 'form[data-tg-filters]';
/** After the last letter. What is chosen does not wait. */
const WAIT_MS = 220;

const timers = new WeakMap<HTMLFormElement, number>();

const idsOf = (form: HTMLFormElement) =>
    (form.dataset.tgFilters ?? '').split(/\s+/).filter(Boolean);

/** The address of what is chosen. What is empty is not written in it. */
function addressOf(form: HTMLFormElement): URL {
    const url = new URL(form.getAttribute('action') ?? '', location.href);
    url.search = '';
    const own = new Set(elementsOf(form).map((one) => (one as HTMLInputElement).name));
    // Another Filters of the page keeps its own in the address.
    const others = [...document.querySelectorAll<HTMLFormElement>(FORM)]
        .filter((one) => one !== form)
        .flatMap((one) => [...new FormData(one)])
        .filter(([name]) => !own.has(name));
    for (const [name, value] of [...new FormData(form), ...others])
        if (typeof value === 'string' && value !== '') url.searchParams.append(name, value);
    return url;
}

/** How many there are now. */
function sayHowMany(form: HTMLFormElement, page: Document): void {
    const at = [...document.querySelectorAll(FORM)].indexOf(form);
    const other = page.querySelectorAll<HTMLElement>(FORM)[at];
    const summary = form.querySelector('[data-tg-filters-summary]');
    const text = other?.querySelector('[data-tg-filters-summary]')?.textContent ?? '';
    // It is a live region: it is read when it changes.
    if (summary && summary.textContent !== text) summary.textContent = text;
}

export interface RefreshOptions {
    /** The same address, with its page: for when something was done with what is seen. */
    keepPage?: boolean;
}

/** Asks again with what is chosen now. It starts at the first page, unless `keepPage` is said. */
export async function refreshResults(
    form: HTMLFormElement,
    { keepPage = false }: RefreshOptions = {},
): Promise<void> {
    // Astro's router has gone to another page meanwhile.
    if (!form.isConnected) return;
    // Something was being written: what was asked for is older than that.
    const isWaiting = timers.has(form);
    clearTimeout(timers.get(form));
    timers.delete(form);
    const url = keepPage && !isWaiting ? new URL(location.href) : addressOf(form);
    // At once, so whoever asks for a part meanwhile asks for the same list. In the same place
    // of the history: Back leaves the list, and does not go letter by letter.
    history.replaceState(history.state, '', url);
    const claim = claimParts(idsOf(form), form);
    const fail = form.querySelector<HTMLElement>('[data-tg-filters-fail]');
    const page = await askPage(url, claim.signal);
    // Something else was chosen meanwhile.
    if (claim.signal.aborted) return;
    // Its page is not here any more, and what it had asked for may be.
    if (!form.isConnected) {
        claim.release();
        return;
    }
    const isRight = hasParts(claim, page);
    if (fail) fail.hidden = isRight;
    if (isRight) {
        await putParts(claim, page);
        if (!claim.signal.aborted) sayHowMany(form, page);
    }
    claim.release();
}

if (isFirst('filterForms')) {
    const formOf = (target: EventTarget | null) => {
        const { form } = target as HTMLInputElement;
        return form instanceof HTMLFormElement && form.matches(FORM) ? form : null;
    };
    const isWritten = (target: EventTarget | null) =>
        target instanceof HTMLInputElement &&
        !/^(checkbox|radio|range|date|hidden)$/.test(target.type);
    const wait = (form: HTMLFormElement) => {
        clearTimeout(timers.get(form));
        timers.set(
            form,
            window.setTimeout(() => void refreshResults(form), WAIT_MS),
        );
    };

    document.addEventListener('input', (event) => {
        const form = formOf(event.target);
        if (form && isWritten(event.target) && !(event as InputEvent).isComposing) wait(form);
    });
    // Firefox sends `input` after it, and the others before: with the same wait, it asks once.
    document.addEventListener('compositionend', ({ target }) => {
        const form = formOf(target);
        if (form) wait(form);
    });
    document.addEventListener('change', ({ target }) => {
        const form = formOf(target);
        if (form && !isWritten(target)) void refreshResults(form);
    });
    document.addEventListener('submit', (event) => {
        const form = event.target as HTMLFormElement;
        if (event.defaultPrevented || !form.matches(FORM)) return;
        event.preventDefault();
        void refreshResults(form);
    });
    document.addEventListener('click', ({ target }) => {
        const retry = target instanceof Element ? target.closest('[data-tg-filters-retry]') : null;
        const form = retry?.closest<HTMLFormElement>(FORM);
        if (!form) return;
        // The button goes with the message.
        form.querySelector<HTMLElement>('input:not([type="hidden"])')?.focus();
        void refreshResults(form);
    });
    // The browser brings back what was written, and the list is of the address.
    window.addEventListener('pageshow', () =>
        setTimeout(() => {
            for (const form of document.querySelectorAll<HTMLFormElement>(FORM))
                if (isChanged(form)) void refreshResults(form);
        }),
    );
}

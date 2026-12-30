/** SaveBar: it knows if its form has something that was not saved. */
import { whenAdded } from './face';
import { isChanged } from './form';
import { isCalm, timing } from './motion';
import { isFirst, leaveToBrowser } from './once';

const BAR = '[data-tg-save]';
/** The button says that it is saved, and there is time to read it. */
const READ_MS = 900;
/** The form that was sent: the page is being left because of it. */
let sent: Element | null = null;

function barsOf(form: HTMLFormElement | null): HTMLElement[] {
    return [...document.querySelectorAll<HTMLElement>(BAR)].filter(
        (bar) => bar.closest('form') === form,
    );
}

/** What another form of the page does is not saving this one. */
const hasUnsaved = (now = sent) =>
    [...document.querySelectorAll(`${BAR}[data-changed]:not([data-going])`)].some(
        (bar) => bar.closest('form') !== now,
    );

/** It comes and goes where it is seen: its place at the end of the form may be far away. */
async function float(bar: HTMLElement, has: boolean, isRead: boolean): Promise<void> {
    if (has === (bar.hasAttribute('data-changed') && !bar.hasAttribute('data-going'))) return;
    // Not of the bar itself: with a transparent one, its glass would not blur what is behind.
    const pieces = [...bar.children];
    for (const one of [bar, ...pieces]) for (const move of one.getAnimations()) move.cancel();
    delete bar.dataset.going;
    const topOf = () => bar.getBoundingClientRect().top;
    const before = topOf();
    bar.toggleAttribute('data-changed', has);
    if (topOf() === before) return;
    if (has) {
        for (const one of pieces) one.animate({ opacity: [0, 1] }, timing('fast'));
        if (!isCalm()) bar.animate({ transform: ['translateY(1rem)', 'none'] }, timing('base'));
        return;
    }
    bar.dataset.changed = '';
    bar.dataset.going = isRead ? 'late' : '';
    const leaving = pieces.map((one) => {
        const move = one.animate(
            { opacity: 0 },
            {
                ...timing('fast', 'exit'),
                delay: isRead ? READ_MS : 0,
                duration: 120,
                fill: 'forwards',
            },
        );
        return move.finished.then(() => move);
    });
    try {
        for (const move of await Promise.all(leaving)) move.cancel();
        delete bar.dataset.going;
        delete bar.dataset.changed;
    } catch {
        // It has something to save again.
    }
}

function follow(bar: HTMLElement, isSaved = false): void {
    const form = bar.closest('form');
    const has = Boolean(form && isChanged(form));
    const submit = bar.querySelector<HTMLElement>('[type="submit"]');
    const isBusy = submit?.ariaBusy === 'true';
    void float(bar, has, isSaved && Boolean(submit?.dataset.state));
    // It calls only when there is something to save.
    if (submit) submit.dataset.variant = has ? 'primary' : 'secondary';
    const text = bar.querySelector<HTMLElement>('[data-tg-save-text]');
    // While it is being saved, the button says it.
    const words = has && !isBusy ? (text?.dataset.text ?? '') : '';
    if (text && text.textContent !== words) text.textContent = words;
    const discard = bar.querySelector<HTMLButtonElement>('[data-tg-save-discard]');
    if (!discard) return;
    // The focus does not fall into nothing when the button goes.
    if ((!has || isBusy) && discard === document.activeElement) submit?.focus();
    // What has been sent cannot be taken back here.
    discard.disabled = isBusy;
    discard.hidden = !has;
}

if (isFirst('saves')) {
    whenAdded(BAR, (bar) => {
        follow(bar);
        new MutationObserver(() => follow(bar)).observe(bar, {
            attributeFilter: ['aria-busy'],
            subtree: true,
        });
    });
    const look = ({ target, type }: Event) => {
        const form =
            target instanceof HTMLFormElement
                ? target
                : ((target as HTMLInputElement).form ?? (target as Element).closest('form'));
        if (form) for (const bar of barsOf(form)) follow(bar, type === 'tg-saved');
    };
    for (const type of ['input', 'change'])
        document.addEventListener(type, (event) => {
            // It is still here: what was sent did not take it to another page.
            sent = null;
            look(event);
        });
    document.addEventListener('tg-saved', (event) => {
        for (const bar of barsOf(event.target as HTMLFormElement)) delete bar.dataset.tgChanged;
        look(event);
    });
    // The controls have their value again a moment later.
    document.addEventListener('reset', (event) => setTimeout(() => look(event)));
    window.addEventListener('pageshow', () => {
        sent = null;
        for (const bar of document.querySelectorAll<HTMLElement>(BAR)) follow(bar);
    });
    window.addEventListener('submit', (event) => {
        const form = event.target as HTMLFormElement;
        const to = event.submitter?.getAttribute('formtarget') ?? form.getAttribute('target');
        const isLeft = form.getAttribute('method') !== 'dialog' && (!to || to === '_self');
        if (!event.defaultPrevented && isLeft) sent = form;
    });
    window.addEventListener('submit', ({ target }) => leaveToBrowser(target, hasUnsaved), true);
    window.addEventListener('beforeunload', (event) => {
        if (hasUnsaved()) event.preventDefault();
    });
    // Astro's router does not leave the page: without it, the browser asks as always.
    document.addEventListener('astro:before-preparation', (event) => {
        const { sourceElement, formData } = event as Event & {
            sourceElement?: HTMLElement;
            formData?: FormData;
        };
        if (formData && sourceElement)
            sent = (sourceElement as HTMLButtonElement).form ?? sourceElement.closest('form');
        // Prevented, it would go to the page without sending anything.
        if (!formData && hasUnsaved()) event.preventDefault();
    });
    document.addEventListener('astro:after-swap', () => {
        sent = null;
    });
}

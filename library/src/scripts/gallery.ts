/** Gallery: opens the picture that was pressed, and passes to the next ones. */
import { announce } from './announce';
import './dialog';
import { isCalm } from './motion';
import { isFirst } from './once';

const STRIP = '[data-tg-viewer]';

const stripOf = (target: EventTarget | null) =>
    target instanceof Element
        ? (target.closest('[data-tg-dialog="viewer"]')?.querySelector<HTMLElement>(STRIP) ?? null)
        : null;
/** Where it is going, while it moves: whoever presses three times goes three further. */
const goals = new WeakMap<HTMLElement, number>();
const seenOf = (strip: HTMLElement) => Math.round(Math.abs(strip.scrollLeft) / strip.clientWidth);
const atOf = (strip: HTMLElement) => goals.get(strip) ?? seenOf(strip);

/** The one that it goes back to. */
const aimed = new WeakMap<HTMLElement, number>();
function mark(strip: HTMLElement): void {
    const at = atOf(strip);
    const last = strip.childElementCount - 1;
    const dialog = strip.closest('dialog');
    if (!dialog) return;
    if (aimed.get(strip) !== at) {
        aimed.set(strip, at);
        const picture = `[data-tg-picture="${at}"][commandfor="${CSS.escape(dialog.id)}"]`;
        aim(dialog, document.querySelector<HTMLElement>(picture));
    }
    for (const button of dialog.querySelectorAll<HTMLElement>('[data-tg-viewer-go]'))
        button.ariaDisabled = String(button.dataset.tgViewerGo === '-1' ? at === 0 : at === last);
}

/** The one that was said last. */
const said = new WeakMap<HTMLElement, number>();
/** Another picture, for who does not see it: the focus is still in the same button. */
function say(strip: HTMLElement): void {
    const at = atOf(strip);
    if (said.get(strip) === at) return;
    said.set(strip, at);
    const alt = strip.children[at]?.querySelector('img')?.alt ?? '';
    announce(`${at + 1} / ${strip.childElementCount}. ${alt}`, strip);
}

/** It comes from this picture, and goes back to it. One that is not seen leaves it in the middle. */
function aim(dialog: HTMLElement, picture?: HTMLElement | null): void {
    const { left, top, width, height } = picture?.getBoundingClientRect() ?? new DOMRect();
    const isSeen = width > 0 && top + height > 0 && top < window.innerHeight;
    dialog.style.setProperty(
        'transform-origin',
        isSeen ? `${left + width / 2}px ${top + height / 2}px` : 'center',
    );
}

function go(strip: HTMLElement, index: number, isSmooth: boolean): void {
    const at = Math.min(strip.childElementCount - 1, Math.max(0, index));
    const slide = strip.children[at];
    if (!(slide instanceof HTMLElement)) return;
    if (isSmooth && at !== atOf(strip)) goals.set(strip, at);
    else if (!isSmooth) goals.delete(strip);
    strip.scrollTo({
        left: slide.offsetLeft - strip.offsetLeft,
        behavior: isSmooth && !isCalm() ? 'smooth' : 'instant',
    });
    mark(strip);
    if (isSmooth) say(strip);
    else said.set(strip, at);
}

if (isFirst('galleries')) {
    document.addEventListener('click', ({ target }) => {
        if (!(target instanceof Element)) return;
        const picture = target.closest<HTMLElement>('[data-tg-picture]');
        if (picture) {
            const dialog = document.getElementById(picture.getAttribute('commandfor') ?? '');
            const strip = dialog?.querySelector<HTMLElement>(STRIP);
            if (dialog) aim(dialog, picture);
            requestAnimationFrame(() => {
                if (!strip) return;
                go(strip, Number(picture.dataset.tgPicture), false);
            });
        }
        const by = target.closest<HTMLElement>('[data-tg-viewer-go]')?.dataset.tgViewerGo;
        const strip = by ? stripOf(target) : null;
        if (strip) go(strip, atOf(strip) + Number(by), true);
    });
    document.addEventListener('keydown', (event) => {
        const strip = stripOf(event.target);
        if (!strip || event.altKey || event.ctrlKey || event.metaKey) return;
        const turn = getComputedStyle(strip).direction === 'rtl' ? -1 : 1;
        const by = { ArrowRight: turn, ArrowLeft: -turn }[event.key];
        if (!by) return;
        event.preventDefault();
        go(strip, atOf(strip) + by, true);
    });
    document.addEventListener(
        'scroll',
        ({ target }) => {
            if (target instanceof HTMLElement && target.matches(STRIP)) mark(target);
        },
        { capture: true, passive: true },
    );
    // It has stopped, or a finger takes it somewhere else.
    for (const type of ['scrollend', 'touchmove', 'wheel'])
        document.addEventListener(
            type,
            ({ target }) => {
                const strip = target instanceof Element && target.closest<HTMLElement>(STRIP);
                if (!strip) return;
                // The end of the movement before this one: it still goes to its place.
                if (type === 'scrollend' && atOf(strip) !== seenOf(strip)) return;
                if (goals.delete(strip)) mark(strip);
                if (type === 'scrollend' && strip.closest('dialog[open]')) say(strip);
            },
            { capture: true, passive: true },
        );
}

import { isFirst } from './once';

/**
 * Tooltips: any element with data-tg-tooltip="its words", or empty to say all that it has.
 *
 * There is one for the whole page. Its words are the name of the element, or else
 * they become its description. It appears after a moment with the mouse and
 * at once with the keyboard, never with a finger. After the first, the next ones
 * do not wait. Escape hides it, and the pointer can go over it. With data-tg-tooltip-cut,
 * only if a part of those words does not fit. With data-tg-tooltip-beside, at its side and
 * not over it: for what is in a column.
 */
const HOST = '[data-tg-tooltip]';
const WAIT_MS = 500;
/** Time to go from one to the next, or to the tooltip itself. */
const LEAVE_MS = 120;
const FADE_MS = 120;
/** After one has gone, how long the next one is still instant. */
const WARM_MS = 400;

let tip: HTMLElement | null = null;
let host: HTMLElement | null = null;
let timer = 0;
/** What it is beside. It keeps its name while the tooltip fades, or this would jump to a corner. */
let anchored: HTMLElement | null = null;
let hiddenAt = Number.NEGATIVE_INFINITY;
/** It was pressed: it does not say its name again until the pointer has gone. */
let pressed: HTMLElement | null = null;

function hostOf(target: EventTarget | null): HTMLElement | null {
    return target instanceof Element ? target.closest<HTMLElement>(HOST) : null;
}

/** A Tooltip has no box of its own: what it points at is what is inside. */
function anchorOf(element: HTMLElement): HTMLElement {
    return element.hasAttribute('data-tg-tooltip-around')
        ? ((element.firstElementChild as HTMLElement | null) ?? element)
        : element;
}

const isCut = (element: HTMLElement) =>
    [element, ...element.querySelectorAll<HTMLElement>('*')].some(
        (one) => one.scrollWidth > one.clientWidth && getComputedStyle(one).overflowX === 'hidden',
    );

/** For whoever reads the page without going to it. Not when they are already its name. */
function describe(element: HTMLElement): void {
    // What is only cut is there whole for them.
    if (element.dataset.tgTooltipCut !== undefined) return;
    if (!element.ariaLabel) anchorOf(element).ariaDescription = element.dataset.tgTooltip ?? '';
}

function describeAll(): void {
    for (const element of document.querySelectorAll<HTMLElement>(HOST)) describe(element);
}

function create(): HTMLElement {
    const element = document.createElement('div');
    element.className = 'tg-tooltip tg-float';
    element.id = 'tg-tooltip';
    // It is already in the name or in the description of what it is about.
    element.ariaHidden = 'true';
    element.popover = 'manual';
    return element;
}

function release(): void {
    anchored?.style.removeProperty('anchor-name');
    anchored = null;
}

/** With `isNow` it does not fade: what it is beside may be moving. */
function hideTooltip(isNow = false): void {
    clearTimeout(timer);
    if (!host) return;
    if (isNow) tip?.setAttribute('data-instant', '');
    if (tip?.isConnected) tip.hidePopover();
    const old = anchored;
    setTimeout(() => {
        if (anchored === old && !host) release();
    }, FADE_MS);
    host = null;
    hiddenAt = performance.now();
}

/** An empty attribute says all that the element has. */
const wordsOf = (element: HTMLElement) =>
    element.dataset.tgTooltip || element.textContent?.trim().replace(/\s+/g, ' ');

/** Says something beside an element, at once: its own words, or others. */
export function showTooltip(next: HTMLElement, text = wordsOf(next)): void {
    if (!text || !next.isConnected) return;
    if (next.dataset.tgTooltipCut !== undefined && !isCut(next)) return;

    const isWarm = host !== null || performance.now() - hiddenAt < WARM_MS;
    hideTooltip();
    host = next;
    tip ??= create();
    tip.textContent = text;
    tip.toggleAttribute('data-instant', isWarm);
    tip.toggleAttribute('data-beside', next.dataset.tgTooltipBeside !== undefined);

    release();
    const anchor = anchorOf(next);
    anchored = anchor;
    // It may already be the anchor of its own menu.
    const others = getComputedStyle(anchor).getPropertyValue('anchor-name');
    anchor.style.setProperty(
        'anchor-name',
        others && others !== 'none' ? `${others}, --tg-tooltip` : '--tg-tooltip',
    );
    // In the same part of the page, or a theme or a modal would leave it out.
    (next.closest('dialog, [data-theme]') ?? document.body).append(tip);
    tip.showPopover();
}

function showSoon(next: HTMLElement): void {
    clearTimeout(timer);
    if (next === host) return;
    const isWarm = host !== null || performance.now() - hiddenAt < WARM_MS;
    timer = window.setTimeout(() => showTooltip(next), isWarm ? 0 : WAIT_MS);
}

if (isFirst('tooltips')) {
    describeAll();
    document.addEventListener('astro:page-load', describeAll);

    document.addEventListener('pointerover', (event) => {
        if (event.pointerType !== 'mouse') return;
        if (tip && event.target instanceof Node && tip.contains(event.target)) clearTimeout(timer);
        else {
            const next = hostOf(event.target);
            if (next && next !== pressed) showSoon(next);
        }
    });
    document.addEventListener('pointerout', (event) => {
        if (event.pointerType !== 'mouse') return;
        const to = event.relatedTarget;
        const isLeaving =
            hostOf(event.target) ?? (tip?.contains(event.target as Node) ? tip : null);
        if (!isLeaving || (to instanceof Node && isLeaving.contains(to))) return;
        pressed = null;
        clearTimeout(timer);
        timer = window.setTimeout(() => hideTooltip(), LEAVE_MS);
    });
    document.addEventListener('focusin', (event) => {
        const next = hostOf(event.target);
        if (next) describe(next);
        if (!next || !(event.target instanceof Element) || !event.target.matches(':focus-visible'))
            return;
        // Not now: a menu that closes gives the focus back while it is closing.
        clearTimeout(timer);
        timer = window.setTimeout(() => showTooltip(next));
    });
    document.addEventListener('focusout', (event) => {
        if (hostOf(event.target)) hideTooltip();
    });
    // What was pressed does not need its name any more.
    document.addEventListener(
        'pointerdown',
        (event) => {
            hideTooltip(true);
            pressed = hostOf(event.target);
        },
        true,
    );
    document.addEventListener('scroll', () => hideTooltip(), { capture: true, passive: true });
    document.addEventListener(
        'keydown',
        (event) => {
            if (!host) return;
            hideTooltip();
            // Escape is only for the tooltip: what is under it stays open.
            if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
            }
        },
        true,
    );
}

/**
 * PageNav: when its pages do not fit, the one where one is starts in the middle. From one page to
 * the next, its light piece slides from where it was.
 */
import { whenAdded } from './face';
import { isCalm, timing } from './motion';
import { isFirst } from './once';

/** Its inset and the start of its word. */
const PEEK = 36;

function show(line: Element): void {
    const current = line.querySelector('[aria-current]')?.getBoundingClientRect();
    if (!current || line.scrollWidth <= line.clientWidth) return;
    const { left, width } = line.getBoundingClientRect();
    // Only sideways: `scrollIntoView` would also move the page.
    line.scrollLeft += current.left + current.width / 2 - left - width / 2;
    // If what goes on is just out of sight, nothing would say that there is more.
    const end = left + width;
    const next = [...line.querySelectorAll('a')]
        .map((one) => one.getBoundingClientRect())
        .find((one) => one.right > end + 1);
    if (!next || end - next.left >= PEEK) return;
    // The one where one is stays whole.
    const room =
        (line.querySelector('[aria-current]')?.getBoundingClientRect().left ?? left) - left;
    line.scrollLeft += Math.min(PEEK - (end - next.left), Math.max(0, room));
}

interface Spot {
    left: number;
    width: number;
}
const KEY = 'tg-page-nav';
/** What was pressed longer ago is of another visit. */
const RECENT_MS = 10_000;

const nameOf = (line: Element) => line.closest('nav')?.ariaLabel ?? '';

/** In the line, also in what is out of its sight. */
function spotOf(line: Element, item: Element): Spot {
    const { left, width } = item.getBoundingClientRect();
    return { left: left - line.getBoundingClientRect().left + line.scrollLeft, width };
}

/** Where it was in the page before, that is said only once. A browser that keeps nothing refuses it with an error. */
function takeSpot(line: Element): Spot | undefined {
    try {
        const { name, at, spot } = JSON.parse(sessionStorage.getItem(KEY) ?? '{}');
        if (name !== nameOf(line)) return undefined;
        sessionStorage.removeItem(KEY);
        return Date.now() - at < RECENT_MS ? spot : undefined;
    } catch {
        return undefined;
    }
}

function slide(line: Element): void {
    const from = takeSpot(line);
    const current = line.querySelector<HTMLElement>('[aria-current]');
    if (!from || !current || isCalm()) return;
    const { left, width } = spotOf(line, current);
    if (!width || Math.abs(left - from.left) < 1) return;
    current.dataset.tgSlides = '';
    const move = current.animate(
        { translate: [`${from.left - left}px`, '0px'], width: [`${from.width}px`, `${width}px`] },
        { ...timing('base'), pseudoElement: '::after' },
    );
    const end = () => delete current.dataset.tgSlides;
    move.finished.then(end, end);
}

if (isFirst('pageNavs')) {
    let isStarting = true;
    /** What was already seen in its place would go back to slide. */
    const isSeen = () => isStarting && performance.getEntriesByType('paint').length > 0;
    document.addEventListener(
        'click',
        (event) => {
            const item = event.target instanceof Element ? event.target.closest('a') : null;
            const line = item?.closest('[data-tg-page-nav]');
            const current = line?.querySelector('[aria-current]');
            if (!line || !current || event.metaKey || event.ctrlKey || event.shiftKey) return;
            const said = { name: nameOf(line), at: Date.now(), spot: spotOf(line, current) };
            try {
                sessionStorage.setItem(KEY, JSON.stringify(said));
            } catch {}
        },
        true,
    );
    // The first time that it has a width: it may be in something that is closed.
    const sizes = new ResizeObserver((entries) => {
        for (const { target, contentRect } of entries) {
            if (contentRect.width === 0) continue;
            sizes.unobserve(target);
            show(target);
        }
    });
    whenAdded('[data-tg-page-nav]', (line) => {
        sizes.observe(line);
        if (isSeen()) takeSpot(line);
        else slide(line);
    });
    isStarting = false;
}

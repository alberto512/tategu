/** Contents: which title of the page is being read. */
import { showCurrent } from './current';
import { whenAdded } from './face';
import { pointedBy } from './hash';
import { isFirst } from './once';

/** How far down a title can be and be the one that is read. */
const LINE = 0.25;

const all = new Set<HTMLElement>();
let waits = 0;
/** The one that was pressed, until the person moves the page: the last ones never reach the top. */
let pressed: HTMLAnchorElement | null = null;

function read(nav: HTMLElement): void {
    const links = [...nav.querySelectorAll<HTMLAnchorElement>('.tg-contents-item')];
    const titles = links.map((link) => ({ link, title: pointedBy(link.hash) }));
    const line = window.innerHeight * LINE;
    const over = titles.filter(({ title }) => title && title.getBoundingClientRect().top <= line);
    const { scrollTop, scrollHeight, clientHeight } = document.scrollingElement ?? nav;
    const isEnd = scrollTop > 0 && scrollTop + clientHeight >= scrollHeight - 2;
    const chosen = isEnd
        ? titles.findLast(({ title }) => title && title.getBoundingClientRect().top < clientHeight)
        : over.at(-1);
    const current = pressed && nav.contains(pressed) ? pressed : chosen?.link;
    for (const link of links) {
        if (link === current) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
    }
    showCurrent(nav, current);
}

function later(): void {
    if (waits) return;
    waits = requestAnimationFrame(() => {
        waits = 0;
        for (const nav of all) {
            if (nav.isConnected) read(nav);
            else all.delete(nav);
        }
    });
}

if (isFirst('contentsRead')) {
    // The page, or the part of it that moves: `scroll` does not bubble.
    document.addEventListener('scroll', later, { capture: true, passive: true });
    window.addEventListener('resize', later, { passive: true });
    for (const kind of ['wheel', 'touchmove', 'pointerdown', 'keydown'] as const)
        document.addEventListener(
            kind,
            () => {
                pressed = null;
            },
            { passive: true },
        );
    document.addEventListener('click', (event) => {
        const link =
            event.target instanceof Element &&
            event.target.closest<HTMLAnchorElement>('.tg-contents-item');
        if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
        pressed = link;
        // Before the browser looks for the title, so that nothing moves afterwards.
        link.closest('details')?.removeAttribute('open');
        later();
    });
    whenAdded('[data-tg-contents]', (nav) => {
        all.add(nav);
        later();
    });
}

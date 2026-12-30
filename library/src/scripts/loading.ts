/**
 * A part of the page that does not arrive ends in a message, never in an endless
 * skeleton.
 *
 * Astro leaves the fallback of a server island in its place when it fails, and
 * says nothing. So: its request has ended, and the fallback is still there.
 */
import { announce } from './announce';
import { whenAdded } from './face';
import { timing } from './motion';
import { isFirst } from './once';

const LOADING = '[data-tg-loading]';
/** From the end of the request until Astro has put the content in its place. */
const GRACE_MS = 1000;

declare global {
    /** Astro's own, on the pages with server islands. */
    var replaceServerIsland: ((id: string, response?: Response) => Promise<void>) | undefined;
}

/** Before that the shape was not seen yet. */
const SEEN_MS = 300;

const startedAt = new WeakMap<Node, number>();
const timers = new WeakMap<HTMLElement, number>();
/** From here on its own request says how it ends, and not the first one. */
const retried = new WeakSet<HTMLElement>();

/** The script that Astro writes after the fallback, and the address that it asks for. */
function islandOf(loading: HTMLElement): { id: string; url: string; isGet: boolean } | null {
    let next: Element | null = loading.nextElementSibling;
    while (next && !next.matches('script[data-island-id]')) next = next.nextElementSibling;
    const [, url, more] =
        /fetch\(("[^"]+"), \{\s*(headers|method)/.exec(next?.textContent ?? '') ?? [];
    return next instanceof HTMLElement && url
        ? { id: next.dataset.islandId ?? '', url: JSON.parse(url), isGet: more === 'headers' }
        : null;
}

/** Shows that it did not arrive. */
export function failLoading(loading: HTMLElement): void {
    clearTimeout(timers.get(loading));
    if (!loading.isConnected) return;
    toggle(loading, true);
}

/** Shows the skeleton again, and waits again. */
function startLoading(loading: HTMLElement): void {
    toggle(loading, false);
    clearTimeout(timers.get(loading));
    const seconds = Number(loading.dataset.tgLoading) || 20;
    timers.set(
        loading,
        window.setTimeout(() => failLoading(loading), seconds * 1000),
    );
}

function toggle(loading: HTMLElement, hasFailed: boolean): void {
    loading.toggleAttribute('data-failed', hasFailed);
    const label = loading.querySelector<HTMLElement>('[data-tg-loading-label]');
    const fail = loading.querySelector<HTMLElement>('[data-tg-loading-fail]');
    if (label) label.hidden = hasFailed;
    if (fail) fail.hidden = !hasFailed;
}

/** What came in its place takes the focus that it had. */
function keepFocus(content: Element | null | undefined): void {
    if (!(content instanceof HTMLElement) || document.activeElement !== document.body) return;
    if (content.tabIndex < 0) content.tabIndex = -1;
    content.focus({ preventScroll: true });
}

async function retry(loading: HTMLElement): Promise<void> {
    retried.add(loading);
    // The button goes away with the message.
    loading.focus({ preventScroll: true });
    announce(loading.querySelector('[data-tg-loading-label]')?.textContent ?? '', loading);
    const event = new CustomEvent('tg-retry', { bubbles: true, cancelable: true });
    if (!loading.dispatchEvent(event)) {
        startLoading(loading);
        return;
    }
    const island = islandOf(loading);
    // Only this part again. If it is not possible, the whole page.
    if (!island?.isGet || !globalThis.replaceServerIsland) {
        // Not a reload: it would send again the form that brought this page.
        // Whole: a path that starts with two bars is the name of another site.
        location.replace(location.origin + location.pathname + location.search);
        return;
    }
    startLoading(loading);
    const response = await fetch(island.url).catch(() => undefined);
    const { previousElementSibling: before, parentElement: around } = loading;
    const hadFocus = loading.contains(document.activeElement);
    await globalThis.replaceServerIsland(island.id, response);
    if (loading.isConnected) failLoading(loading);
    else if (hadFocus) keepFocus(before ? before.nextElementSibling : around?.firstElementChild);
}

function watch(loading: HTMLElement): void {
    startedAt.set(loading, performance.now());
    startLoading(loading);
}

if (isFirst('loadings')) {
    /** What takes the place of a shape that was seen arrives softly. */
    const soften = (records: MutationRecord[]) => {
        for (const { target, removedNodes } of records) {
            const wasSeen = [...removedNodes].some((node) => {
                const at = startedAt.get(node);
                return at !== undefined && performance.now() - at > SEEN_MS;
            });
            if (!wasSeen) continue;
            for (const other of records)
                if (other.target === target)
                    for (const node of other.addedNodes)
                        if (node instanceof Element && node.isConnected)
                            node.animate({ opacity: [0.4, 1] }, timing('fast'));
        }
    };
    whenAdded(LOADING, watch);
    new MutationObserver(soften).observe(document, { childList: true, subtree: true });

    new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
            const hasFailed = (entry as PerformanceResourceTiming).responseStatus >= 400;
            const settle = () => {
                for (const loading of document.querySelectorAll<HTMLElement>(LOADING)) {
                    const island = retried.has(loading) ? null : islandOf(loading);
                    if (island && entry.name === new URL(island.url, location.href).href)
                        failLoading(loading);
                }
            };
            if (hasFailed) settle();
            else setTimeout(settle, GRACE_MS);
        }
    }).observe({ type: 'resource', buffered: true });

    document.addEventListener('click', (event) => {
        const button =
            event.target instanceof Element ? event.target.closest('[data-tg-retry]') : null;
        const loading = button?.closest<HTMLElement>(LOADING);
        if (loading) void retry(loading);
    });
}

/**
 * Inside a frame of the catalogue: it is as high as what it has, so that only the page scrolls.
 * From here, and not from the page around it, that only knows when everything has arrived: what
 * is opened before that would be placed for a frame that is still low.
 */
import { refreshParts } from 'tategu/scripts/refresh.ts';

// It is of the other window: here `instanceof` would say that it is not a frame.
const frame = window.frameElement as HTMLIFrameElement | null;
const content = document.querySelector<HTMLElement>('[data-measure]');

if (content && frame?.matches('iframe[data-src]:not([data-fixed])')) {
    const fit = () => {
        const border = frame.offsetHeight - frame.clientHeight;
        frame.style.height = `${Math.ceil(content.getBoundingClientRect().height) + border}px`;
    };
    fit();
    // In the next frame: the new height changes what is being observed.
    new ResizeObserver(() => requestAnimationFrame(fit)).observe(content);

    // The same example with another search. Chrome leaves a frame empty while it goes from one
    // page to the next, which it does not do with a window.
    window.addEventListener('click', (event) => {
        const link = event.target instanceof Element ? event.target.closest('a') : null;
        if (!link || !content.id || event.defaultPrevented || event.metaKey || event.ctrlKey)
            return;
        if (link.pathname !== location.pathname) return;
        const next = new URL(link.href);
        // A link of an example knows nothing of the theme and the mode that were chosen.
        for (const name of ['theme', 'mode', 'load']) {
            const value = new URLSearchParams(location.search).get(name);
            if (value && !next.searchParams.has(name)) next.searchParams.set(name, value);
        }
        // To a place of the same page.
        if (next.search === location.search && next.hash) return;
        event.preventDefault();
        if (next.search === location.search) return;
        history.replaceState(history.state, '', next);
        void refreshParts(content.id).then((isDone) => isDone || location.reload());
    });
}

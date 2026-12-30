/** The mode that was chosen by hand: a cookie, so that the server can write it too. */
import { whenAdded } from './face';
import { isFirst } from './once';

const YEAR = 31_536_000;

export type Mode = 'light' | 'dark' | 'system';

export function setMode(mode: Mode): void {
    // All of it at once: each piece with its own time would be a page with the colours of both.
    const root = document.documentElement;
    root.dataset.tgTurning = '';
    requestAnimationFrame(() => requestAnimationFrame(() => delete root.dataset.tgTurning));
    if (mode === 'system') delete document.documentElement.dataset.mode;
    else document.documentElement.dataset.mode = mode;
    const age = mode === 'system' ? 0 : YEAR;
    // biome-ignore lint/suspicious/noDocumentCookie: the other way does not exist without HTTPS.
    document.cookie = `tg-mode=${mode}; path=/; max-age=${age}; samesite=lax`;
    for (const input of document.querySelectorAll<HTMLInputElement>('[data-tg-theme] input'))
        input.checked = input.value === mode;
}

if (isFirst('themes')) {
    const read = () => {
        const mode = /(?:^|; )tg-mode=(light|dark)/.exec(document.cookie)?.[1];
        if (mode) document.documentElement.dataset.mode = mode;
        // One in the head and one in the menu of a phone: with the same name, only one could be lit.
        for (const [index, one] of document.querySelectorAll('[data-tg-theme]').entries())
            for (const input of one.querySelectorAll('input'))
                input.name = index > 0 ? `tg-mode-${index}` : 'tg-mode';
        for (const input of document.querySelectorAll<HTMLInputElement>('[data-tg-theme] input'))
            input.checked = input.value === (mode ?? 'system');
    };
    whenAdded('[data-tg-theme]', read);
    read();
    document.addEventListener('astro:after-swap', read);
    document.addEventListener('change', ({ target }) => {
        if (target instanceof HTMLInputElement && target.closest('[data-tg-theme]'))
            setMode(target.value as Mode);
    });
}

import { BAR, MENU, readMenu } from '@/lib/bar';

const bar = document.querySelector<HTMLFormElement>('[data-bar]');

function keep(name: string, value: string): void {
    // biome-ignore lint/suspicious/noDocumentCookie: the server reads it to draw the page right
    document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=31536000; samesite=lax`;
}

/** The menu stays as it was left, in every page. */
document.querySelector('[data-menu]')?.addEventListener('click', ({ target }) => {
    const group = target instanceof Element && target.closest('details details > summary');
    if (!group) return;
    const saved = document.cookie.match(new RegExp(`(?:^|; )${MENU}=([^;]*)`))?.[1];
    const open = readMenu(saved && decodeURIComponent(saved));
    const name = group.textContent?.trim() ?? '';
    // It is still as it was: it changes after this.
    if (group.parentElement?.matches('[open]:not([data-tg-closing])')) open.delete(name);
    else open.add(name);
    keep(MENU, [...open].filter(Boolean).join('.'));
});

const frames = () => [
    ...document.querySelectorAll<HTMLIFrameElement>('iframe[data-src]:not([data-still])'),
];

function show(frame: HTMLIFrameElement): void {
    frame.closest('[data-frame]')?.setAttribute('data-ready', '');
}

function apply(): void {
    if (!bar) return;
    const { theme, mode, width, load } = Object.fromEntries(new FormData(bar)) as Record<
        string,
        string
    >;
    document.documentElement.dataset.mode = mode;
    for (const frame of frames()) {
        // Without a theme of its own it has the one of the page.
        const own = frame.dataset.themeName ?? (theme === 'all' ? 'plain' : theme);
        const isShown = theme === 'all' || own === theme;
        const place = frame.closest<HTMLElement>('[data-frame]');
        if (place) place.hidden = !isShown;
        if (!isShown) continue;
        const src = `${frame.dataset.src}?theme=${own}&mode=${mode}${load ? `&load=${load}` : ''}`;
        if (frame.getAttribute('src') !== src) {
            place?.removeAttribute('data-ready');
            frame.src = src;
        }
        if (place && width !== undefined) place.dataset.width = width;
    }
    const page = document.querySelector<HTMLElement>('[data-themed]');
    if (page) page.dataset.theme = theme === 'all' ? 'plain' : theme;
    for (const list of document.querySelectorAll<HTMLElement>('[data-frames]'))
        list.dataset.frames = theme;
}

for (const frame of frames()) {
    if (frame.contentDocument?.readyState === 'complete' && frame.src) show(frame);
    frame.addEventListener('load', () => show(frame));
}

bar?.addEventListener('change', () => {
    const values = new URLSearchParams(new FormData(bar) as unknown as Record<string, string>);
    values.delete('load');
    keep(BAR, String(values));
    apply();
});

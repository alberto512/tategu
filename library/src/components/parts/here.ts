/** Which link of a navigation is the page that is seen. Only for the library's own components. */
import { base, i18n } from 'astro:config/client';

interface Place {
    href: string;
    current?: boolean;
}

/** The same page may be `/work`, `/work/`, `/work.html` or `/work/index.html`. */
const clean = (path: string) => path.replace(/(?:\/index)?\.html$|(?<!\/)\/+$/, '') || '/';

/** The first page of the site and of each language: every other one is under it, and it is none of them. */
const homes = ['', ...(i18n?.locales ?? [])]
    .map((locale) => (typeof locale === 'string' ? locale : locale.path))
    .flatMap((path) => [clean(`/${path}`), clean(`${clean(base)}/${path}`.replace('//', '/'))]);

/** How near an address is to the page: `null` when it is another one. */
function nearness(href: string, page: URL, isLoose: boolean): number | null {
    const url = new URL(href, page);
    // A part of a page, or another site.
    if (href.includes('#') || url.origin !== page.origin) return null;
    const [path, here] = [clean(url.pathname), clean(page.pathname)];
    const isOver = !homes.includes(path) && here.startsWith(`${path}/`);
    if (here !== path && !isOver) return null;
    // `?state=late` is only that one, and it is nearer than the same address without it.
    const asked = [...url.searchParams];
    const isAsked = asked.every(([name, value]) => page.searchParams.get(name) === value);
    if (!isAsked && !isLoose) return null;
    return path.length * 100 + (isAsked ? asked.length : 0);
}

interface Asked {
    url: URL;
    request: Request;
    isPrerendered: boolean;
}

/** The address that is seen. A server island has its own, and says from where it was asked. */
function pageOf({ url, request, isPrerendered }: Asked): URL {
    if (isPrerendered || !url.pathname.includes('/_server-islands/')) return url;
    const from = request.headers.get('referer');
    return from && URL.canParse(from) && new URL(from).origin === url.origin ? new URL(from) : url;
}

/** The one that says that it is, or else the nearest one to the address of the page. */
export function currentOf<Item extends Place>(
    items: Item[],
    astro: Asked,
    /** Of a place with `?view=week`, the rest of its page is that place too. */
    isLoose = false,
): Item | undefined {
    const page = pageOf(astro);
    // One that says that it is not is never found by its address.
    if (items.some(({ current }) => current)) return items.find(({ current }) => current);
    return items
        .filter(({ current }) => current === undefined)
        .map((item) => ({ item, near: nearness(item.href, page, isLoose) }))
        .filter((one): one is { item: Item; near: number } => one.near !== null)
        .sort((a, b) => b.near - a.near)[0]?.item;
}

/** What is said of it: the page itself, or the part of the site where the page is. */
export function saidOf({ href, current }: Place, astro: Asked): 'page' | 'true' {
    const page = pageOf(astro);
    const isPage = clean(new URL(href, page).pathname) === clean(page.pathname);
    return current || isPage ? 'page' : 'true';
}

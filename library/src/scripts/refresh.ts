/**
 * Asks the server for a page and takes only some of its parts, by their id: after something
 * was saved, or when what is chosen changes what can be chosen next.
 */

/** After this it did not arrive. */
const LATE_MS = 15000;
/** The styles are waited for less: without them it is ugly, and without an end it is worse. */
const BARE_MS = 3000;

/** The scripts and the styles that this page has had. */
const ran = new Set<string>();
/** After a deploy the same script has another hash, and it is already listening. */
const nameOf = ({ src, text }: HTMLScriptElement) => src.replace(/[.-][\w-]{8}\.js$/, '') || text;
const worn = new Set<string>();

const pathOf = (url: URL | string) => new URL(url, location.href).pathname.replace(/\/$/, '');

/** The page of an address, or nothing when it did not arrive. */
export async function askPage(url: URL | string, signal?: AbortSignal): Promise<Document | null> {
    const late = AbortSignal.timeout(LATE_MS);
    return fetch(url, {
        mode: 'same-origin',
        signal: signal ? AbortSignal.any([signal, late]) : late,
        headers: { accept: 'text/html' },
    })
        .then((answer) => {
            // Another page: the session has ended, or this one is not there any more. The browser
            // goes to it, and the person sees what the server has to say.
            if (answer.ok && answer.redirected && pathOf(answer.url) !== pathOf(url))
                location.assign(url);
            else if (answer.ok && answer.headers.get('content-type')?.startsWith('text/html'))
                return answer.text();
            return null;
        })
        .then((text) => (text ? new DOMParser().parseFromString(text, 'text/html') : null))
        .catch(() => null);
}

/** The styles of a component that was not in the page until now. Without them it would be bare. */
async function wear(page: Document): Promise<void> {
    const links = [
        ...page.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"][href]'),
    ].filter(
        (link) =>
            !document.querySelector(
                `link[rel="stylesheet"][href="${CSS.escape(link.getAttribute('href') ?? '')}"]`,
            ),
    );
    const known = new Set([...document.querySelectorAll('style')].map((one) => one.textContent));
    for (const { textContent: text } of page.querySelectorAll('head style')) {
        if (!text || known.has(text) || worn.has(text)) continue;
        worn.add(text);
        // Not a `<style>`: a strict CSP only knows the ones of its own page.
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(text);
        document.adoptedStyleSheets.push(sheet);
    }
    await Promise.all(
        links.map((link) => {
            const own = document.importNode(link);
            const isIn = new Promise((done) => {
                own.onload = done;
                own.onerror = done;
                setTimeout(done, BARE_MS);
            });
            document.head.append(own);
            return isIn;
        }),
    );
}

/** The scripts of a page that is read this way do not run alone. */
function runScripts(place: Element): void {
    for (const old of place.querySelectorAll('script')) {
        if (ran.has(nameOf(old))) continue;
        ran.add(nameOf(old));
        const script = document.createElement('script');
        for (const { name, value } of old.attributes) script.setAttribute(name, value);
        script.text = old.text;
        old.replaceWith(script);
    }
}

const wordsOf = (one: Element) => one.getAttribute('aria-label') ?? one.textContent?.trim() ?? '';

/** Whoever was in it goes on in the same place, if it is still there and there is no doubt. */
function keepFocus(place: HTMLElement, had: HTMLElement): void {
    const all = [...place.querySelectorAll<HTMLElement>('a, button, input, select, textarea')];
    const { name = '', value = '' } = had as HTMLInputElement;
    const href = had.getAttribute('href');
    const opens = had.getAttribute('popovertarget') ?? had.getAttribute('commandfor');
    const tests: ((one: HTMLElement) => unknown)[] = [
        (one) => had.id && one.id === had.id,
        (one) => href && one.getAttribute('href') === href,
        (one) =>
            opens &&
            (one.getAttribute('popovertarget') ?? one.getAttribute('commandfor')) === opens,
        (one) =>
            name &&
            (one as HTMLInputElement).name === name &&
            (!/^(radio|checkbox|submit)$/.test((one as HTMLInputElement).type) ||
                (one as HTMLInputElement).value === value),
        (one) => one.tagName === had.tagName && wordsOf(had) && wordsOf(one) === wordsOf(had),
    ];
    // The same words in each row: another row would be worse than none.
    const same = tests
        .map((test) => all.filter((one) => test(one)))
        .find((found) => found.length === 1 || (href && found.length > 0))?.[0];
    if (!same) place.tabIndex = -1;
    (same ?? place).focus({ preventScroll: true });
    // A part with `display: contents` has no box, and cannot have the focus: something in it can.
    for (const one of same ? [] : place.children) {
        if (document.activeElement !== document.body) return;
        if (!(one instanceof HTMLElement)) continue;
        if (one.tabIndex < 0) one.tabIndex = -1;
        one.focus({ preventScroll: true });
    }
}

/** A request for some parts of the page. */
export interface Claim {
    /** It ends when another request has taken all of its parts. */
    signal: AbortSignal;
    /** The parts that are still its own, and still in the page. */
    own(): HTMLElement[];
    /** It is over: what was still its own is not busy any more. */
    release(): void;
    /** Another request has taken one of its parts. */
    lose(): void;
}

/** Who asked last for each part, or for a form of Filters. That one draws it. */
const claims = new Map<string | HTMLElement, Claim>();
/** What each part said of itself before it was asked for, such as an answer that is being written. */
const busy = new WeakMap<HTMLElement, string | null>();

/** Takes some parts for a new request. `also` is something else that only the last one changes. */
export function claimParts(ids: string[], also?: HTMLElement): Claim {
    // The elements of now: Astro's router may bring another page with the same ids.
    const places = ids.flatMap((id) => document.getElementById(id) ?? []);
    const keys = [...ids, ...(also ? [also] : [])];
    const stop = new AbortController();
    const claim: Claim = {
        signal: stop.signal,
        own: () => places.filter((one) => one.isConnected && claims.get(one.id) === claim),
        release() {
            for (const place of claim.own()) {
                delete place.dataset.tgAsking;
                // If it was busy of its own, whoever said it also says when it is not.
                if (busy.get(place) !== 'true') place.ariaBusy = busy.get(place) ?? null;
            }
            for (const key of keys) if (claims.get(key) === claim) claims.delete(key);
        },
        lose() {
            if (!keys.some((key) => claims.get(key) === claim)) stop.abort();
        },
    };
    const before = new Set(keys.flatMap((key) => claims.get(key) ?? []));
    for (const key of keys) claims.set(key, claim);
    for (const one of before) one.lose();
    for (const place of places) {
        place.dataset.tgResults = '';
        if (place.dataset.tgAsking === undefined) busy.set(place, place.ariaBusy);
        // Only who asked for something else sees that it has not arrived: a page that is watched does not blink.
        place.dataset.tgAsking = also ? 'filter' : '';
        place.ariaBusy = 'true';
    }
    return claim;
}

/** Whether what was asked for is all in the page that arrived. */
export const hasParts = (claim: Claim, page: Document | null): page is Document =>
    page !== null && claim.own().every(({ id }) => page.getElementById(id));

/** What had been moved in a part, to put it there again: the new one is in the same place, with the same classes. */
function scrollsOf(place: HTMLElement): () => void {
    const keyOf = (one: Element) => {
        const near = one.closest<HTMLElement>('[id], [data-value]');
        const own = near === place ? '' : near?.id || near?.dataset.value;
        return `${own ?? ''} ${one.getAttribute('class')}`;
    };
    const alike = (key: string) =>
        [...place.querySelectorAll('*')].filter((one) => keyOf(one) === key);
    const moved = [...place.querySelectorAll('*')]
        .filter((one) => one.scrollTop > 0 || one.scrollLeft !== 0)
        // Messages and Log follow what arrives, when they are at their end.
        .filter(
            (one) =>
                !one.matches('[role="log"]') ||
                one.scrollHeight - one.clientHeight - one.scrollTop > 48,
        )
        .map((one) => {
            const all = alike(keyOf(one));
            const { scrollTop: top, scrollLeft: left } = one;
            return { key: keyOf(one), at: all.indexOf(one), of: all.length, top, left };
        });
    return () => {
        for (const { key, at, of, top, left } of moved) {
            const all = alike(key);
            // One of them is gone: nobody knows which one was read.
            if (all.length === of) all[at]?.scrollTo({ top, left, behavior: 'instant' });
        }
    };
}
/** The part of an address after `#` only says where to look. */
const plain = (url: URL | string) => new URL(url, location.href).href.replace(/#.*$/, '');
/** The address of what each part has now. */
const drawn = new WeakMap<HTMLElement, string>();

/** Puts in the parts of a request what the same parts of another page have. */
export async function putParts(claim: Claim, page: Document, from = ''): Promise<void> {
    // It takes its time: what another request takes meanwhile is not touched after it.
    await wear(page);
    for (const one of document.scripts) ran.add(nameOf(one));
    for (const place of claim.own()) {
        const next = page.getElementById(place.id);
        if (!next) continue;
        const { activeElement: active } = document;
        const isIn = active instanceof HTMLElement && active !== place && place.contains(active);
        // A copy: one part may be inside another one that is asked for too.
        const copy = document.importNode(next, true);
        // This page has scripts: what is for the ones that have none stays out.
        for (const one of copy.querySelectorAll('noscript')) one.remove();
        // What the project writes in it, such as the last number that it has.
        const isOwn = (name: string) => name.startsWith('data-') && !name.startsWith('data-tg-');
        for (const { name } of [...place.attributes])
            if (isOwn(name) && !next.hasAttribute(name)) place.removeAttribute(name);
        for (const { name, value } of next.attributes)
            if (isOwn(name)) place.setAttribute(name, value);
        // What arrived says whether it is still being written.
        busy.set(place, next.getAttribute('aria-busy'));
        // Another address is another thing, and is read from its start.
        const isSame = from !== '' && (drawn.get(place) ?? plain(location.href)) === from;
        const scrollBack = isSame ? scrollsOf(place) : undefined;
        drawn.set(place, from || plain(location.href));
        place.replaceChildren(...copy.childNodes);
        scrollBack?.();
        runScripts(place);
        if (isIn) keepFocus(place, active);
        place.dispatchEvent(new CustomEvent('tg-refresh', { bubbles: true }));
    }
}

/**
 * Draws again some parts of this page, by their id, as the server draws them now. The focus
 * stays where it was, and so does what was moved inside. With `url`, as they are in another page or with another search. It
 * answers `false` when one of them is not here or did not arrive: then nothing has changed, and you have to
 * say it. So the server draws the place of each part always, also when it is empty.
 */
export async function refreshParts(
    ids: string | string[],
    { url = location.href }: { url?: URL | string } = {},
): Promise<boolean> {
    const all = [ids].flat();
    if (!all.every((id) => document.getElementById(id))) return false;
    const claim = claimParts(all);
    const page = await askPage(url, claim.signal);
    // Another request has all of it, or this page is not here any more: it says how it ends.
    if (claim.own().length === 0) return true;
    const isRight = hasParts(claim, page);
    if (isRight) await putParts(claim, page, plain(url));
    claim.release();
    return isRight;
}

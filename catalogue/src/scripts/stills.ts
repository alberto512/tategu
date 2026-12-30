/**
 * The small pictures of the first page. They are the examples themselves, without their scripts,
 * each one apart in a shadow root. A frame for each one is a hundred pages at once, that read all
 * the styles again: Safari stops for it.
 */
const sheets = new Map<string, Promise<CSSStyleSheet>>();
const parser = new DOMParser();

/** Read once, and shared by all of them. In development they come inside the page. */
function sheetOf(source: Element): Promise<CSSStyleSheet> {
    const href = source.getAttribute('href');
    const key = href ?? source.textContent ?? '';
    const known = sheets.get(key);
    if (known) return known;
    const made = (async () => {
        const text = href ? await (await fetch(href)).text() : key;
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(text);
        return sheet;
    })();
    sheets.set(key, made);
    return made;
}

async function draw(place: HTMLElement): Promise<void> {
    const response = await fetch(`${place.dataset.still}?still`);
    if (!response.ok) return;
    const page = parser.parseFromString(await response.text(), 'text/html');
    const styles = await Promise.all(
        [...page.querySelectorAll('link[rel="stylesheet"], style')].map(sheetOf),
    );
    const content = page.querySelector('[data-measure]') ?? page.body;
    // The room that is left for what opens, here is not needed.
    for (const one of content.querySelectorAll('[data-example]'))
        one.classList.remove(...[...one.classList].filter((name) => name.startsWith('min-h-')));
    // As their script leaves it, that here does not run.
    for (const one of content.querySelectorAll<HTMLElement>('.tg-file-button'))
        one.dataset.ready = '';
    const still = document.createElement('div');
    still.className = `still ${page.body.className}`;
    still.inert = true;
    const root = still.attachShadow({ mode: 'open' });
    root.adoptedStyleSheets = styles;
    root.append(...(content === page.body ? page.body.childNodes : [content]));
    place.append(still);
    if (place.matches('.peek')) {
        // What is short goes in the middle.
        const room = still.offsetHeight - (root.firstElementChild?.clientHeight ?? 0);
        still.style.setProperty('--down', `${Math.max(0, room / 2)}px`);
    }
    place.dataset.ready = '';
}

const waiting = new Set<HTMLElement>();
let coming = 0;
/** A few at a time, and first the ones that are nearest to what is seen. */
function bring(): void {
    const far = (one: Element) => Math.abs(one.getBoundingClientRect().top - innerHeight / 2);
    const nearest = [...waiting].sort((a, b) => far(a) - far(b));
    for (const next of nearest.slice(0, 4 - coming)) {
        waiting.delete(next);
        coming++;
        draw(next)
            .catch(() => undefined)
            .finally(() => {
                coming--;
                requestAnimationFrame(bring);
            });
    }
}
const near = new IntersectionObserver(
    (entries) => {
        for (const { target, isIntersecting } of entries) {
            if (!isIntersecting || !(target instanceof HTMLElement)) continue;
            near.unobserve(target);
            waiting.add(target);
        }
        bring();
    },
    { rootMargin: '1500px' },
);
for (const place of document.querySelectorAll('[data-still]')) near.observe(place);

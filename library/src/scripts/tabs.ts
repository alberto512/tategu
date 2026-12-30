import { isFirst } from './once';

/**
 * Tabs, with all of the keyboard: the arrows, Home and End change the tab, and
 * Tab goes into its part. Searching in the page, or an address with its id,
 * also opens a part.
 */
export interface TabDetail {
    id: string;
}

const TAB = '[data-tg-tabs] > [role="tablist"] > [role="tab"]';

function tabOf(target: EventTarget | null): HTMLElement | null {
    return target instanceof Element ? target.closest<HTMLElement>(TAB) : null;
}

/** Opens the part of a tab. */
function openTab(tab: HTMLElement): void {
    if (tab.ariaSelected === 'true') return;
    for (const other of tab.parentElement?.querySelectorAll<HTMLElement>(':scope > [role="tab"]') ??
        []) {
        const isChosen = other === tab;
        other.ariaSelected = String(isChosen);
        other.tabIndex = isChosen ? 0 : -1;
        const part = document.getElementById(other.getAttribute('aria-controls') ?? '');
        if (!part) continue;
        // Hidden, but the browser finds what it says. Alone, `until-found` would leave an
        // empty part for the keyboard and for a screen reader.
        if (isChosen) part.removeAttribute('hidden');
        else part.setAttribute('hidden', 'until-found');
        part.ariaHidden = isChosen ? null : 'true';
        part.tabIndex = isChosen ? 0 : -1;
        part.toggleAttribute('data-coming', isChosen);
    }
    const id = tab.getAttribute('aria-controls') ?? '';
    tab.dispatchEvent(new CustomEvent<TabDetail>('tg-tab', { bubbles: true, detail: { id } }));
}

function openById(id: string): void {
    const tab =
        id && document.querySelector<HTMLElement>(`${TAB}[aria-controls="${CSS.escape(id)}"]`);
    if (!tab) return;
    // It may be inside the part of another one.
    openById(tab.closest('[role="tabpanel"]')?.id ?? '');
    openTab(tab);
}

if (isFirst('tabbing')) {
    // They are links to their part, for when there are no scripts. Here the address does not change.
    document.addEventListener(
        'click',
        (event) => {
            const tab = tabOf(event.target);
            if (!tab || event.ctrlKey || event.metaKey || event.shiftKey) return;
            event.preventDefault();
            openTab(tab);
        },
        true,
    );
    document.addEventListener('keydown', (event) => {
        const tab = tabOf(event.target);
        if (!tab || event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.key === ' ') {
            event.preventDefault();
            openTab(tab);
            return;
        }
        const tabs = [...document.querySelectorAll<HTMLElement>(TAB)].filter(
            (other) => other.parentElement === tab.parentElement,
        );
        const at = tabs.indexOf(tab);
        const isRtl = getComputedStyle(tab).direction === 'rtl';
        // With letters that are too large for the window they are one under another.
        const isStacked = tabs[0]?.offsetTop !== tabs[1]?.offsetTop;
        const next = {
            ...(isStacked && { ArrowDown: (at + 1) % tabs.length, ArrowUp: at - 1 }),
            [isRtl ? 'ArrowLeft' : 'ArrowRight']: (at + 1) % tabs.length,
            [isRtl ? 'ArrowRight' : 'ArrowLeft']: at - 1,
            Home: 0,
            End: -1,
        }[event.key];
        const other = next === undefined ? undefined : tabs.at(next);
        if (!other) return;
        event.preventDefault();
        openTab(other);
        other.focus();
    });
    // It does not wait for the browser to take away `hidden`: the tab changes with it.
    document.addEventListener('beforematch', (event) => {
        if (event.target instanceof Element) openById(event.target.id);
    });
    const openHash = () => {
        try {
            openById(decodeURIComponent(location.hash.slice(1)));
        } catch {
            // An address that is not well written opens nothing.
        }
    };
    window.addEventListener('hashchange', openHash);
    document.addEventListener('astro:page-load', openHash);
    openHash();
    // The browser gives the focus to the part of the address, and nobody has asked for a ring
    // around all of it: the next Tab still goes on from there.
    window.addEventListener('load', () => {
        const { activeElement: part } = document;
        if (part instanceof HTMLElement && part.matches('.tg-tab-panel')) part.blur();
    });
}

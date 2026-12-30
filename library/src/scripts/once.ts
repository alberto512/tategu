/** What has been attached to the document of this page. */
const page = globalThis as typeof globalThis & { tgAttached?: Set<string> };

/**
 * Whether these listeners are not in the page yet, and from now on they are. It is not kept in
 * `<html>`: Astro's router changes its attributes, and after a deploy the same script comes again
 * from another address. In the server it is never the moment.
 */
export function isFirst(name: string): boolean {
    if (typeof document === 'undefined') return false;
    page.tgAttached ??= new Set();
    if (page.tgAttached.has(name)) return false;
    page.tgAttached.add(name);
    return true;
}

/** This time the browser sends it, and not Astro's router: only the browser can ask before. */
export function leaveToBrowser(
    form: EventTarget | null,
    isNeeded: (form: HTMLFormElement) => boolean,
) {
    if (!(form instanceof HTMLFormElement) || 'astroReload' in form.dataset || !isNeeded(form))
        return;
    form.dataset.astroReload = '';
    setTimeout(() => delete form.dataset.astroReload);
}

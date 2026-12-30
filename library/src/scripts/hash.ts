/** What the end of an address points to. `#50%` is not well written, and is an id too. */
export function pointedBy(hash: string): HTMLElement | null {
    const id = hash.slice(1);
    if (!id) return null;
    try {
        return document.getElementById(decodeURIComponent(id));
    } catch {
        return document.getElementById(id);
    }
}

/** What is chosen, in the middle of the box that moves, when it is out of its sight. */
export function showCurrent(box: HTMLElement, current: Element | null | undefined): void {
    if (!current || box.scrollHeight <= box.clientHeight) return;
    const [over, own] = [box.getBoundingClientRect(), current.getBoundingClientRect()];
    if (own.top >= over.top && own.bottom <= over.bottom) return;
    // Not `scrollIntoView`: that one would move the page too.
    box.scrollTop += own.top - over.top - (over.height - own.height) / 2;
}

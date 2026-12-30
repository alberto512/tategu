/**
 * What floats closes when the focus goes out of it, as a Menu does: with Tab, the next thing
 * would be under it. `selector` is what opens, with `popover`.
 */
export function closeWhenLeft(selector: string): void {
    document.addEventListener('focusout', ({ target, relatedTarget }) => {
        const box = target instanceof Element ? target.closest<HTMLElement>(selector) : null;
        if (!box?.matches(':popover-open') || !(relatedTarget instanceof Element)) return;
        const isOwn =
            box.contains(relatedTarget) || relatedTarget.getAttribute('popovertarget') === box.id;
        // Once the focus is there: closing it now would bring the focus back.
        if (!isOwn) queueMicrotask(() => box.matches(':popover-open') && box.hidePopover());
    });
}

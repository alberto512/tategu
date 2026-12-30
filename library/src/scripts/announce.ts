/** How long it is there. It was read long before, and what goes away is not read. */
const STAY_MS = 10_000;
/** A region is only read when it changes after being there. */
const WAIT_MS = 100;

function regionOf(place: Element, urgency: 'polite' | 'assertive'): HTMLElement {
    const known = place.querySelector<HTMLElement>(`:scope > [data-tg-live="${urgency}"]`);
    if (known) return known;
    const region = document.createElement('div');
    region.ariaLive = urgency;
    region.dataset.tgLive = urgency;
    region.style.cssText =
        'position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%)';
    place.append(region);
    return region;
}

/**
 * Says something to screen readers that is only seen. Each message is a new line, so that
 * one does not take the place of another. In a modal, what is outside it is not read.
 */
export function announce(
    text: string,
    near?: Element | null,
    urgency: 'polite' | 'assertive' = 'polite',
): void {
    if (!text) return;
    const region = regionOf(near?.closest('dialog') ?? document.body, urgency);
    setTimeout(() => {
        const line = document.createElement('p');
        line.textContent = text;
        region.append(line);
        setTimeout(() => line.remove(), STAY_MS);
    }, WAIT_MS);
}

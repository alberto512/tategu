/** How much of a piece is full, in hundredths. */
export const fill = (value: number, index: number): number =>
    Math.round(Math.min(1, Math.max(0, (value || 0) - index)) * 100);

/** Moves a Meter to another value, with the words that say it. */
export function setMeter(meter: HTMLElement, value: number, text: string): void {
    const svg = meter.querySelector('[role="meter"], [role="progressbar"]');
    const drawn = meter.querySelector('[data-tg-meter-value]');
    const words = meter.querySelector('[data-tg-meter-text]');
    if (!svg || !words) return;
    const max = Number(svg.getAttribute('aria-valuemax'));
    const now = Math.min(max, Math.max(0, value || 0));
    const part = (now / max) * 100 || 0;
    if (drawn instanceof SVGRectElement) drawn.setAttribute('width', `${part}%`);
    else if (svg.matches('.tg-meter-bar')) drawn?.setAttribute('cx', `${part}%`);
    else if (drawn) {
        drawn.setAttribute('stroke-dasharray', `${part} 100`);
        drawn.toggleAttribute('data-none', part === 0);
    } else
        [...svg.children].forEach((piece, index) => {
            piece.firstElementChild?.setAttribute('width', `${fill(now, index)}%`);
        });
    svg.setAttribute('aria-valuenow', String(now));
    // With the names of its limit and its zone.
    const names = [...svg.querySelectorAll('title')].map((one) => one.textContent);
    svg.setAttribute('aria-valuetext', [text, ...names].filter(Boolean).join('. '));
    words.textContent = text;
}

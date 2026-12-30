/** Slider: the line and the figure go along with a native range. */
import { whenAdded } from './face';
import { isFirst } from './once';

const ROOT = '[data-tg-slider]';

function sync(input: HTMLInputElement): void {
    const root = input.closest<HTMLElement>(ROOT);
    if (!root) return;
    const [min, max] = [Number(input.min), Number(input.max)];
    const part = max > min ? ((input.valueAsNumber - min) / (max - min)) * 100 : 0;
    root.querySelector('[data-tg-slider-fill]')?.setAttribute('x2', `${part}%`);
    const { suffix, locale } = root.dataset;
    const text = [input.valueAsNumber.toLocaleString(locale, { maximumFractionDigits: 10 }), suffix]
        .filter(Boolean)
        .join(' ');
    input.ariaValueText = text;
    const seen = root.closest('.tg-field')?.querySelector('[data-tg-slider-text]');
    if (seen && !root.hasAttribute('data-loading')) seen.textContent = text;
}

if (isFirst('sliders')) {
    const selector = `${ROOT} > input`;
    const syncAll = () => {
        for (const input of document.querySelectorAll<HTMLInputElement>(selector)) sync(input);
    };
    whenAdded(selector, (input) => sync(input as HTMLInputElement));
    document.addEventListener('input', ({ target }) => {
        if (target instanceof HTMLInputElement && target.matches(selector)) sync(target);
    });
    document.addEventListener('reset', () => setTimeout(syncAll));
    // The browser brings back what it had.
    window.addEventListener('pageshow', () => setTimeout(syncAll));
}

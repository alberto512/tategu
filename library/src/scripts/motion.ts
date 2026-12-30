/** What is moved from a script has the times and the curves of the theme too. */

export const isCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function timing(time: 'fast' | 'base', ease: 'out' | 'exit' = 'out') {
    const theme = getComputedStyle(document.documentElement);
    const written = theme.getPropertyValue(`--tg-motion-${time}`).trim();
    const value = Number.parseFloat(written);
    const easing = theme.getPropertyValue(`--tg-ease-${ease}`).trim() || 'ease-out';
    return {
        duration: Number.isNaN(value) ? 160 : value * (/\ds$/.test(written) ? 1000 : 1),
        easing,
    };
}

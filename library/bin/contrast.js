/** The contrast of a theme, worked out from its values. What cannot be known here is not judged. */

/** Two tokens, and how much they need between them. */
const PAIRS = [
    ...['ink', 'muted', 'accent', 'mark', 'danger', 'ok', 'warning'].map((name) => [name, 4.5]),
    ...['field-line', 'focus'].map((name) => [name, 3]),
].flatMap(([name, least]) => [
    [`--tg-${name}`, '--tg-page', least],
    [`--tg-${name}`, '--tg-surface', least],
]);
PAIRS.push(['--tg-on-accent', '--tg-accent', 4.5]);

/** The pairs of a list of custom properties that are hard to read, in each mode. */
export function weakPairs(values) {
    return PAIRS.flatMap(([front, back, needs]) => {
        // With a `--tg-accent-ink` of its own, the accent is not read: it is what is behind the words of a button.
        const least = front === '--tg-accent' && '--tg-accent-ink' in values ? 3 : needs;
        return ['light', 'dark'].flatMap((mode) => {
            const [one, other] = [front, back].map((name) =>
                luminance(colourOf(`var(${name})`, values, mode)),
            );
            if (one === undefined || other === undefined) return [];
            const ratio = (Math.max(one, other) + 0.05) / (Math.min(one, other) + 0.05);
            // Cut and not rounded: 4.48 is not 4.5.
            const shown = Math.floor(ratio * 10) / 10;
            return shown < least ? [{ front, back, least, mode, ratio: shown }] : [];
        });
    });
}

/** The custom properties of each rule: `[{ selector, at, values }]`. */
export function rulesOf(css) {
    return [...css.matchAll(/(?<![^{};])([^{};]+)\{([^{}]*)\}/g)].map((match) => ({
        selector: match[1].trim(),
        at: match.index + match[0].length - match[2].length - 1,
        values: Object.fromEntries(
            [...match[2].matchAll(/(?<![\w-])(--[\w-]+)\s*:\s*([^;]+)/g)].map(([, name, value]) => [
                name,
                value.trim(),
            ]),
        ),
    }));
}

/** Red, green and blue in linear light, or nothing if it is not a plain colour. */
function colourOf(text, values, mode, depth = 0) {
    const value = text.trim().toLowerCase();
    if (depth > 8) return;
    const [, name, body] = /^([\w-]+)\((.*)\)$/s.exec(value) ?? [];
    if (name === 'light-dark') {
        const parts = split(body);
        return colourOf(parts[mode === 'light' ? 0 : 1] ?? '', values, mode, depth + 1);
    }
    if (name === 'var') {
        const [token, otherwise = ''] = split(body);
        return colourOf(values[token] ?? otherwise, values, mode, depth + 1);
    }
    if (value === 'white') return [1, 1, 1];
    if (value === 'black') return [0, 0, 0];
    const hex = /^#([\da-f]{3}|[\da-f]{6})$/.exec(value)?.[1];
    if (hex) {
        const long = hex.length === 3 ? hex.replace(/./g, '$&$&') : hex;
        return [0, 2, 4].map((at) => linear(Number.parseInt(long.slice(at, at + 2), 16) / 255));
    }
    // With an alpha, what is behind counts too.
    if (!name || body.includes('/') || body.includes('(')) return;
    const parts = body.split(/[\s,]+/).filter(Boolean);
    if (parts.length !== 3) return;
    const number = (at, whole) =>
        parts[at].endsWith('%')
            ? (Number.parseFloat(parts[at]) / 100) * whole
            : Number(parts[at].replace(/deg$/, ''));
    if (name === 'rgb') return known([0, 1, 2].map((at) => linear(number(at, 255) / 255)));
    if (name === 'oklab') return known(fromOklab(number(0, 1), number(1, 0.4), number(2, 0.4)));
    if (name === 'oklch') {
        const chroma = number(1, 0.4);
        const angle = (parts[2] === 'none' ? 0 : number(2, 360)) * (Math.PI / 180);
        return known(fromOklab(number(0, 1), chroma * Math.cos(angle), chroma * Math.sin(angle)));
    }
}

function known(colour) {
    return colour.every(Number.isFinite) ? colour : undefined;
}

function split(text) {
    const parts = [''];
    let depth = 0;
    for (const letter of text) {
        if (letter === '(') depth++;
        if (letter === ')') depth--;
        if (letter === ',' && depth === 0) parts.push('');
        else parts[parts.length - 1] += letter;
    }
    return parts.map((part) => part.trim());
}

function linear(part) {
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
}

/** https://bottosson.github.io/posts/oklab/ */
function fromOklab(light, a, b) {
    const l = (light + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (light - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (light - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [
        4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ];
}

function luminance(colour) {
    if (!colour) return;
    // What the screen cannot show is brought to what it can.
    const [red, green, blue] = colour.map((part) => Math.min(1, Math.max(0, part)));
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

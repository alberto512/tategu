/** "٥", "५" and "５" are 5. Each script has its ten figures one after another. */
export function plainDigits(text: string): string {
    return text.replace(/\p{Nd}/gu, (one) => {
        const code = one.codePointAt(0) ?? 0;
        let digit = 0;
        while (/\p{Nd}/u.test(String.fromCodePoint(code - digit - 1))) digit++;
        return String(digit % 10);
    });
}

/** How a language separates the thousands, or nothing when it is not one. */
function groupOf(locale: string): string | undefined {
    try {
        return new Intl.NumberFormat(locale)
            .formatToParts(1234567)
            .find(({ type }) => type === 'group')?.value;
    } catch {
        return undefined;
    }
}

/**
 * A number as people write it: "1 234,5", "1.234,50" and "1,234.5" are the same, and
 * "12,5" is twelve and a half. The last sign is the one of the decimals, unless it is
 * there more than once. "1.500" may be two numbers: with the language of the page, such as
 * "es", it is fifteen hundred. It also works in the server.
 */
export function readNumber(text: string, locale?: string): number | null {
    const plain = plainDigits(text)
        .replace(/[\s'’٬]/g, '')
        .replace('٫', '.');
    if (!/^[-−]?\d+([.,]\d+)*$/.test(plain)) return null;
    const last = Math.max(plain.lastIndexOf(','), plain.lastIndexOf('.'));
    const sign = plain[last] ?? '';
    // The one of the thousands goes always before.
    if (
        last >= 0 &&
        plain.slice(0, last).includes(sign) &&
        /[.,].*[.,]/.test(plain) &&
        new Set(plain.match(/[.,]/g)).size > 1
    )
        return null;
    const isThousands =
        locale && /^[-−]?[1-9]\d{0,2}[.,]\d{3}$/.test(plain) && groupOf(locale) === sign;
    const isDecimal = last >= 0 && plain.split(sign).length === 2 && !isThousands;
    const whole = isDecimal ? plain.slice(0, last) : plain;
    const decimals = isDecimal ? plain.slice(last + 1) : '0';
    const number = Number(`${whole.replace(/[.,]/g, '').replace('−', '-')}.${decimals}`);
    return Number.isFinite(number) ? number : null;
}

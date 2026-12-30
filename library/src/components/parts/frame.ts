/** What a control needs to be tied to its label, its help and its error. */
export function describe(
    id: string,
    hint?: string,
    error?: string,
    more?: string | null,
    unit?: string,
) {
    return {
        id,
        'aria-describedby': [unit && `${id}-unit`, more, hint && `${id}-hint`, `${id}-error`]
            .filter(Boolean)
            .join(' '),
        // Said, or Chromium calls wrong what is only empty yet.
        'aria-invalid': error ? ('true' as const) : ('false' as const),
        'data-tg-control': '',
    };
}

/** What a person may write as a number, in any figures. `readNumber` reads it. */
export const NUMBER = "\\s*[\\-−]?\\p{Nd}+([.,٫٬'’\\s]\\p{Nd}+)*\\s*";

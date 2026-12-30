/** What is chosen in the bar. It is in a cookie, so that the page arrives already right. */
export const themes = ['plain', 'dense', 'soft'] as const;
export const BAR = 'tategu-bar';
/** The groups of the menu that were left open. */
export const MENU = 'tategu-menu';
export const readMenu = (text: string | undefined) => new Set(text?.split('.') ?? []);

export interface Bar {
    theme: (typeof themes)[number] | 'all';
    mode: 'light' | 'dark';
    width: '' | '768' | '390';
}

export function readBar(text: string | undefined): Bar {
    const values = new URLSearchParams(text);
    const theme = values.get('theme');
    const width = values.get('width');
    return {
        theme: theme === 'all' ? 'all' : (themes.find((one) => one === theme) ?? 'plain'),
        mode: values.get('mode') === 'dark' ? 'dark' : 'light',
        width: width === '768' || width === '390' ? width : '',
    };
}

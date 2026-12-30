/** The side of an AppShell with only its icons: a cookie, so that the server draws it so. */
import { closeWhenLeft } from './away';
import { whenAdded } from './face';
import { isFirst } from './once';

const YEAR = 31_536_000;

/** Leaves the side of the AppShell with only its icons, or brings its words back. */
export function foldShell(shell: HTMLElement, isFolded: boolean): void {
    if (shell.hasAttribute('data-folded') === isFolded) return;
    shell.toggleAttribute('data-folded', isFolded);
    const button = shell.querySelector<HTMLElement>('[data-tg-shell-fold]');
    if (!button) return;
    // Each time it says what it will do now.
    const next = button.dataset.tgShellFold ?? '';
    button.dataset.tgShellFold = button.ariaLabel ?? '';
    button.ariaLabel = next;
    button.dataset.tgTooltip = next;
}

if (isFirst('shells')) {
    closeWhenLeft('.tg-shell-side');

    const follow = (shell: HTMLElement) =>
        foldShell(shell, /(?:^|; )tg-shell=folded/.test(document.cookie));
    whenAdded('[data-tg-shell]', follow);
    // Back to a page that the browser had kept.
    window.addEventListener('pageshow', ({ persisted }) => {
        if (persisted) document.querySelectorAll<HTMLElement>('[data-tg-shell]').forEach(follow);
    });
    // What the project puts over and under the navigation says its name too, once it is cut.
    whenAdded(
        '[data-tg-shell] :is(.tg-shell-tools, .tg-shell-foot) .tg-button:not([data-tg-tooltip], [data-icon-only], dialog *, .tg-float *)',
        (button) => {
            button.dataset.tgTooltip = button.querySelector('.tg-button-text')?.textContent?.trim();
            button.dataset.tgTooltipCut = '';
            button.dataset.tgTooltipBeside = '';
        },
    );
    document.addEventListener('click', ({ target }) => {
        const button = target instanceof Element ? target.closest('[data-tg-shell-fold]') : null;
        const shell = button?.closest<HTMLElement>('[data-tg-shell]');
        if (!shell) return;
        shell.dataset.moves = '';
        const isFolded = !shell.hasAttribute('data-folded');
        foldShell(shell, isFolded);
        // biome-ignore lint/suspicious/noDocumentCookie: the other way does not exist without HTTPS.
        document.cookie = `tg-shell=folded; path=/; max-age=${isFolded ? YEAR : 0}; samesite=lax`;
    });
}

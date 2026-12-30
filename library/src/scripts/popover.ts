/** Popover: the browser opens and closes it. Here, where it grows from and where the focus goes. */
import { closeWhenLeft } from './away';
import { isFirst } from './once';
import { markSide } from './place';

if (isFirst('popovers')) {
    closeWhenLeft('[data-tg-popover]');
    document.addEventListener(
        'beforetoggle',
        (event) => {
            const popover = event.target;
            if (!(popover instanceof HTMLElement) || !popover.matches('[data-tg-popover]')) return;
            if ((event as ToggleEvent).newState !== 'open') return;
            requestAnimationFrame(() => {
                markSide(popover, popover.parentElement?.querySelector('[popovertarget]') ?? null);
                if (!popover.contains(document.activeElement))
                    popover.focus({ preventScroll: true });
            });
        },
        true,
    );
}

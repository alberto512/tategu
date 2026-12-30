import { whenAdded } from './face';
import { isFirst } from './once';

/** The key that a Mac has instead of Ctrl. */
if (isFirst('keys')) {
    if (/mac|iphone|ipad/i.test(navigator.platform))
        whenAdded('[data-tg-mod]', (key) => {
            key.textContent = '⌘';
        });
}

import { isFirst } from './once';

/** A picture that does not arrive goes away, and the letters under it stay. */
const PICTURE = '.tg-avatar > img';

if (isFirst('avatars')) {
    document.addEventListener(
        'error',
        ({ target }) => {
            if (target instanceof HTMLImageElement && target.matches(PICTURE)) target.remove();
        },
        true,
    );
    // The ones that failed before this script arrived.
    for (const picture of document.querySelectorAll<HTMLImageElement>(PICTURE))
        if (picture.complete && picture.naturalWidth === 0) picture.remove();
}

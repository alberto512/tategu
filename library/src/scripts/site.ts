/** SiteHeader: on a phone its pages close when one is chosen, also if it is a part of this page. */
import { closeWhenLeft } from './away';
import { isFirst } from './once';

if (isFirst('sites')) {
    closeWhenLeft('.tg-site-pages');
    document.addEventListener('click', ({ target }) => {
        const link = target instanceof Element ? target.closest('a') : null;
        const pages = link?.closest<HTMLElement>('.tg-site-pages');
        if (pages?.matches(':popover-open')) pages.hidePopover();
    });
}

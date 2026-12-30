/** SectionNav: the page where one is, in sight, also when it is far down in a long section. */
import { showCurrent } from './current';
import { whenAdded } from './face';
import { isFirst } from './once';

if (isFirst('sectionNavs')) {
    whenAdded('[data-tg-section-nav]', (nav) =>
        showCurrent(nav, nav.querySelector('[aria-current]')),
    );
}

import Booking from '@/screens/Booking.astro';
import Estimate from '@/screens/Estimate.astro';
import Guide from '@/screens/Guide.astro';
import Invoices from '@/screens/Invoices.astro';
import Messages from '@/screens/Messages.astro';
import Overview from '@/screens/Overview.astro';
import Planning from '@/screens/Planning.astro';
import RepairPage from '@/screens/RepairPage.astro';
import Repairs from '@/screens/Repairs.astro';
import Settings from '@/screens/Settings.astro';
import SignIn from '@/screens/SignIn.astro';
import Site from '@/screens/Site.astro';
import Work from '@/screens/Work.astro';

/** From one screen to another, with the same theme. */
export function address(slug: string, from: URL): string {
    const kept = [...from.searchParams].filter(([name]) => /^(theme|mode|load)$/.test(name));
    return `/preview/screens/${slug}?${new URLSearchParams(kept)}`;
}

export const screens = [
    {
        slug: 'overview',
        title: 'Overview with charts',
        text: 'One figure leads. Go over the line with the pointer or the arrows, and look at it on a phone.',
        Screen: Overview,
    },
    {
        slug: 'repair',
        title: 'Page of one thing',
        text: 'What is known, its photographs and its history. Open a photograph and pass with the arrows.',
        Screen: RepairPage,
    },
    {
        slug: 'repairs',
        title: 'List with a detail panel',
        text: 'Open a repair, change something and go to another one. Search, order, delete and undo.',
        Screen: Repairs,
    },
    {
        slug: 'invoices',
        title: 'List that the server filters',
        text: 'Search, choose a state and order: the address says it, and the page is not loaded again. Choose several, and see what can be done with them.',
        Screen: Invoices,
    },
    {
        slug: 'estimate',
        title: 'Form with lines',
        text: 'Add, move and take out lines, and see the total. The bar appears when there is something to save.',
        Screen: Estimate,
    },
    {
        slug: 'planning',
        title: 'Month and day',
        text: 'Go to January, and open the day that has more than fits. The day is seen by its hours, for each bench. On a phone they are lists.',
        Screen: Planning,
    },
    {
        slug: 'work',
        title: 'Board',
        text: 'Take a piece to another column, or use its menu. With a finger, hold it for a moment. Change the name of the board too.',
        Screen: Work,
    },
    {
        slug: 'messages',
        title: 'Conversation',
        text: 'As high as the window: only the messages move. Write one, and send it with Enter.',
        Screen: Messages,
    },
    {
        slug: 'booking',
        title: 'Booking',
        text: 'Choose another day: its hours change without loading the page. Some days are full, and the 22 the server fails.',
        Screen: Booking,
    },
    {
        slug: 'site',
        title: 'Public site',
        text: 'The same pieces in a page that is read. On a phone, a button opens its pages.',
        Screen: Site,
    },
    {
        slug: 'guide',
        title: 'Documentation',
        text: 'Go down, and see which title is being read. On a phone the two columns are two lines that open.',
        Screen: Guide,
    },
    {
        slug: 'settings',
        title: 'Settings',
        text: 'A form with its own button, and other settings that change at once. They are never mixed.',
        Screen: Settings,
    },
    {
        slug: 'sign-in',
        title: 'Sign in',
        text: 'Write any email. With the password "wrong", it is not right. Nothing arrives late here: slow and fails are the answer.',
        Screen: SignIn,
    },
];

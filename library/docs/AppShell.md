# AppShell

The frame of an application: its navigation, always in the same place, and the page.

Also known as: sidebar.

- **Use it:** Once, in the layout. With a wide window the navigation is at the side; on a phone it is behind a button, or with `phone="bar"` in a floating bar, for two to five places.
- **Not for:** For a site that is read, such as a blog or a landing page, use SiteHeader. For parts of one page use Tabs.

```astro
---
import Hammer from '@lucide/astro/icons/hammer';
import Users from '@lucide/astro/icons/users';
import AppShell from 'tategu/AppShell.astro';
import PageHeader from 'tategu/PageHeader.astro';
---

<AppShell label="Main" skipLabel="Go to the content" menuLabel="Open the menu" closeLabel="Close" groups={[{ items: [{ label: 'Repairs', href: '/repairs', icon: Hammer, count: 12 }, { label: 'Customers', href: '/customers', icon: Users }] }]}>
    <a slot="brand" href="/">Harbour workshop</a>
    <PageHeader title="Repairs" />
</AppShell>
```

## Props

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` | The name of the navigation, for screen readers, such as "Main". |
| `groups` (required) | `NavGroup[]` |  |
| `skipLabel` (required) | `string` | The first thing for the keyboard: it jumps over the navigation. |
| `menuLabel` (required) | `string` | The name of the button that opens the navigation on a phone. |
| `closeLabel` (required) | `string` |  |
| `phone` | `'menu' \| 'bar'`, `'menu'` by default | `bar` shows the places at the foot of a phone, and leaves the button for `tools` and `foot`. |
| `foldLabel` | `string` | The button that leaves the side with only its icons, such as "Make the menu narrow". Every item needs its `icon`, and each Button of `tools` and `foot` too. A ThemeSwitch does not fit there. |
| `unfoldLabel` | `string` | Needed with `foldLabel`. The same button, to bring the words back. |

### NavGroup

| Prop | Type | |
|---|---|---|
| `label` | `string` |  |
| `items` (required) | `NavItem[]` |  |

### NavItem

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` |  |
| `href` (required) | `string` |  |
| `icon` | `typeof X` |  |
| `count` | `number \| string` | At the end and grey, such as how many are waiting. |
| `current` | `boolean` | Without it, the one whose address is the nearest to the one of the page. |

## Slots

- `brand`: The name or the logo, with a link to the first page.
- `tools`: Under the name: the button of a CommandPalette, or what creates something.
- `foot`: At the end of the navigation: the account, or the settings. A link in it says that it is the present page with your own `aria-current="page"`.
- `default`: The page. It is drawn inside a `<main>`: do not write another one.

## With a script

A page as high as the window, such as a conversation with its box at the foot: `<div class="tg-fill">` as the only thing in it. Inside, what scrolls has `min-h-0 flex-1 overflow-y-auto`.

With `phone="bar"`, what you leave at the foot of the window goes over the bar with `bottom: var(--tg-bottom, 0px)`. SaveBar, ActionBar, SelectionBar and Toast already do. In a page that is one task, with a bar of its own, give that page `phone="menu"`. With a fixed bar of yours, say its height in `--tg-bottom` of `:root` (with 4.25rem more over the bar of the phone) and in `scroll-padding-bottom` of `:root`: they go over it, and it does not hide what has the focus.

With `foldLabel` and `unfoldLabel`, a button leaves the side with only its icons, for screens that need the width. It is remembered in the cookie `tg-shell`, that the server reads too, so a page that is drawn when it is asked for starts right.

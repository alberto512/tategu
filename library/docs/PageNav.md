# PageNav

The few pages of one section, side by side: links that look like Tabs.

Also known as: subnavigation.

- **Use it:** Under the title of a section that has several pages, such as "Open", "Late" and "Given back" of the repairs. The same in all of them, with the title and the width of the page, so that only what is under it changes. When there is no room it moves sideways.
- **Not for:** For parts of one page that are already there use Tabs. To choose how a list is seen, without another address, use SegmentedControl. For the main places use AppShell or SiteHeader. More than about seven.

```astro
---
import PageNav from 'tategu/PageNav.astro';
---

<PageNav label="Repairs" items={[{ label: 'Open', href: '/repairs', count: 12 }, { label: 'Late', href: '/repairs/late', count: 2 }, { label: 'Given back', href: '/repairs/done' }]} />
```

## Props

It also takes the attributes of `<nav>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` | What they are pages of, for screen readers. |
| `items` (required) | `PageNavItem[]` |  |

### PageNavItem

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` |  |
| `href` (required) | `string` | An address, also with a search such as `?state=late`. |
| `count` | `number \| string` | After it and grey, such as how many there are. |
| `current` | `boolean` | Without it, the one whose address is the nearest to the one of the page. |

## With a script

None is needed: it brings the page where one is into sight, when they do not fit, and the light piece slides when a part of the page is drawn again, and from one page to the next when the browser is in time. To have it always between pages, `@view-transition { navigation: auto; }` in the CSS of the project: then have only one PageNav in each page.

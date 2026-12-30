# SiteHeader

The top of a public site: whose it is, its few pages, and what to do in it.

- **Use it:** For a site that is read: a portfolio, a shop, a project. Up to about six pages. Its line is 72rem wide, or what `--tg-site-width` says: give the same to the content, as in the example. On a phone the pages go in a list that a button opens. Also for a small application of few pages, with `variant="floating"`: a capsule of glass that stays over the page.
- **Not for:** For an application with many pages, or where people work every day, use AppShell. For the title of a page use PageHeader.

```astro
---
import Button from 'tategu/Button.astro';
import SiteHeader from 'tategu/SiteHeader.astro';
---

<SiteHeader label="Main" skipLabel="Go to the content" menuLabel="Pages" items={[{ label: 'Work', href: '/work' }, { label: 'Contact', href: '/contact' }]}>
    <a slot="brand" href="/">Lindqvist & Holm</a>
    <Button slot="actions" variant="primary" href="/quote">Ask for a price</Button>
</SiteHeader>
<main id="content" tabindex="-1" class="mx-auto w-[min(72rem,100%-2.5rem)]">…</main>
```

## Props

It also takes the attributes of `<header>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` | The name of the navigation, for screen readers. |
| `items` (required) | `SiteItem[]` |  |
| `skipLabel` (required) | `string` | The first thing for who uses the keyboard: it goes to `#content`. |
| `menuLabel` (required) | `string` | The button that opens the pages on a phone. |
| `variant` | `'plain' \| 'floating'`, `'plain'` by default | `floating` is a capsule of glass over the page, as wide as what it has. It always stays, and what is under it is seen through: give the first thing of the page no background of its own at its top. |
| `sticky` | `boolean` | It stays at the top while the page moves. What a link goes to stops under it: do not add a `scroll-margin` of yours. |

### SiteItem

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` |  |
| `href` (required) | `string` |  |
| `current` | `boolean` | Without it, it is the one whose address is this page, or is nearest over it. |

## Slots

- `brand`: Its name or its logo, as a link to the first page.
- `actions`: One button, and little more. It is seen on a phone too.

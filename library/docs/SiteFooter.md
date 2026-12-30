# SiteFooter

The end of a public site: its other pages, and what the law asks for.

- **Use it:** Once in each page of a site that is read, with SiteHeader. Only what people look for there.
- **Not for:** In an application. Do not repeat all the pages of the top.

```astro
---
import SiteFooter from 'tategu/SiteFooter.astro';
---

<SiteFooter label="More pages" groups={[{ label: 'The workshop', items: [{ label: 'Prices', href: '/prices' }] }]} note="© 2026 Lindqvist & Holm" links={[{ label: 'Privacy', href: '/privacy' }]}>
    <p>Kaserntorget 4, Gothenburg</p>
</SiteFooter>
```

## Props

It also takes the attributes of `<footer>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` | The name of its navigation, for screen readers. |
| `groups` | `{ label: string; items: FooterLink[] }[]`, `[]` by default | Up to three. |
| `note` | `string` | The last line. |
| `links` | `FooterLink[]`, `[]` by default | Beside it: privacy, terms. |

### FooterLink

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` |  |
| `href` (required) | `string` |  |

## Slots

- `default`: At the start: the name, an address, a sentence.
- `end`: At the end of the last line, such as a ThemeSwitch.

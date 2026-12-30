# Link

A link inside a text or on its own.

- **Use it:** To go to another page or place.
- **Not for:** To do something on this page: use Button. For a link that is the main action, use Button with `href`. An address that a person wrote, here or in any other `href`, is checked in the server first: only `https:` or `http:`, because the browser runs a `javascript:` one.

```astro
---
import Link from 'tategu/Link.astro';
---

<Link href="/repairs/2041">Repair 2041</Link>
```

## Props

It also takes the attributes of `<a>`, and `class`.

| Prop | Type | |
|---|---|---|
| `href` (required) | `string` |  |
| `variant` | `'plain' \| 'quiet'`, `'plain'` by default | `quiet` has the colour of its text and only a line under it, for lists and footers. |
| `newTabLabel` | `string` | Opens in a new tab, and says so to who cannot see the icon, such as "opens in a new tab". |

# SectionNav

The pages of a large section in a column, some of them inside others.

Also known as: documentation sidebar, page tree.

- **Use it:** Beside documentation, a help centre or many settings. The group of the page where one is starts open. In a narrow window it is one line that says where one is, and opens: put it before the content.
- **Not for:** For up to seven pages use PageNav. For the places of an application use AppShell. For the titles of one page use Contents. For files that are moved and renamed there is none: that is a tree, and it is of your project.

```astro
---
import SectionNav from 'tategu/SectionNav.astro';
---

<SectionNav label="Guides" items={[{ label: 'Start', href: '/docs' }, { label: 'Wood', items: [{ label: 'Choosing it', href: '/docs/wood/choosing' }, { label: 'Drying it', href: '/docs/wood/drying' }] }]} />
```

## Props

It also takes the attributes of `<nav>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` | The name of the section. |
| `items` (required) | `(SectionNavPage \| SectionNavGroup)[]` | Pages, and groups of pages. One level inside another, and no more. |

### SectionNavPage

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` |  |
| `href` (required) | `string` |  |
| `current` | `boolean` | Without it, the one whose address is the nearest to the one of the page. |

### SectionNavGroup

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` |  |
| `items` (required) | `SectionNavPage[]` |  |
| `open` | `boolean` | Open from the start. The one with the present page always is. |

# Contents

The titles of a long page, with the one that is being read.

Also known as: table of contents, on this page.

- **Use it:** Beside an article, a help page or long terms, with four titles or more. In a narrow window it is one line that opens: put it before the text.
- **Not for:** For the pages of a section use SectionNav. For steps that are done in order use Steps. In a page that is seen almost whole.

```astro
---
import Contents from 'tategu/Contents.astro';
---

<Contents label="On this page" items={headings.filter(({ depth }) => depth < 4).map(({ text, slug, depth }) => ({ label: text, href: `#${slug}`, level: depth }))} />
```

## Props

It also takes the attributes of `<nav>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` | Over them, such as "On this page". |
| `items` (required) | `ContentsItem[]` |  |

### ContentsItem

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` |  |
| `href` (required) | `string` | The `id` of its title, such as `#prices`. |
| `level` | `number` | 2 for an `h2`, 3 for an `h3`. Two levels are shown apart: more would not be read. |

## With a script

`headings` is what Astro gives with a Markdown: `const { Content, headings } = await render(entry)`.

It says which title is being read. Without it they are links.

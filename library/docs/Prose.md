# Prose

A long text to be read: what comes from Markdown, from an editor or from a file.

- **Use it:** For an article, a help page, the terms, a recipe. It gives its place to titles, lists, quotes, code, tables and pictures, without a class in each one. In MDX a component may go among the words: a Notice, a Table, Tabs, a Gallery, a CodeBlock. The words have 1rem, or `--tg-text-base` when it is larger.
- **Not for:** Around a screen of an application, or for a sentence or two: a `<p>` is enough. It does not clean HTML: do that before with what somebody else wrote.

```astro
---
import Prose from 'tategu/Prose.astro';
---

<Prose><Content /></Prose>
```

## Props

It also takes the attributes of `<div>`, and `class`.

| Prop | Type | |
|---|---|---|
| `size` | `'small' \| 'medium'`, `'medium'` by default | `small` beside other things, as in a Panel. |

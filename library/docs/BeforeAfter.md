# BeforeAfter

What something was, and what it is now.

- **Use it:** For each fact that changes: what an import is going to do, the versions of a document, a price that went up. In a Table, in Facts or in a Row.
- **Not for:** For how much a figure goes up or down use the `change` of Stat. For everything that has happened use Timeline. For a long text use Diff.

```astro
---
import BeforeAfter from 'tategu/BeforeAfter.astro';
---

<BeforeAfter before="120 €" after="140 €" beforeLabel="Before" afterLabel="Now" />
```

## Props

It also takes the attributes of `<span>`, and `class`.

| Prop | Type | |
|---|---|---|
| `before` | `string` | Without it, it is new. |
| `after` | `string` | Without it, it was taken out. |
| `beforeLabel` (required) | `string` | Only read aloud, as "Before". |
| `afterLabel` (required) | `string` | Only read aloud, as "Now". |

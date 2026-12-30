# EmptyState

What is said where there is nothing yet, or nothing that matches.

Also known as: 404.

- **Use it:** In the place of a list or a table that has nothing. Say why it is empty, and give the action that fills it. For a whole page that says one thing, such as a 404, with `centered` and `level={1}`.
- **Not for:** For something that went wrong use Notice. For something that has not arrived use Loading. When a region is empty and it is normal, one quiet line of text is enough.

```astro
---
import Button from 'tategu/Button.astro';
import EmptyState from 'tategu/EmptyState.astro';
---

<EmptyState title="No repairs yet">The first one appears here when a customer brings it.<Button slot="actions" variant="primary">New repair</Button></EmptyState>
```

## Props

It also takes the attributes of `<div>`, and `class`.

| Prop | Type | |
|---|---|---|
| `title` (required) | `string` |  |
| `centered` | `boolean` | In the middle, for a whole page. In a list or a Card, its text is on the edge of the rest. |
| `level` | `1 \| 2 \| 3` | When it is a title of the page: `1` in a 404. Without it, it is only text. |

## Slots

- `actions`: One Button, or two.

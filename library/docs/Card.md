# Card

A part of the page that is read as one thing, on its own surface.

- **Use it:** To separate two or three parts that are different from each other, or for a few things to choose from, with `href`. With `flush` around a List or a Table, so that the rows reach its edges.
- **Not for:** Around everything: spaces and titles separate better. For things that are looked for by their picture use Tiles. Inside another Card, a Panel or a Dialog it loses its surface, because it would be a box in a box.

```astro
---
import Button from 'tategu/Button.astro';
import Card from 'tategu/Card.astro';
---

<Card title="Payments" detail="The last three months">
    <Button slot="actions" size="small">Add payment</Button>
    <p>…</p>
</Card>
```

## Props

It also takes the attributes of `<section>`, and `class`.

| Prop | Type | |
|---|---|---|
| `title` | `string` |  |
| `detail` | `string` | One line under the title. |
| `level` | `2 \| 3 \| 4`, `2` by default | The level of its title in the page. |
| `href` | `string` | All of it is a link. Then nothing else in it can be pressed, except what is in `actions`. |
| `flush` | `boolean` | What is inside reaches the edges: for a List, a Table or a picture. |

## Slots

- `actions`: At the right of the title: a small Button or a Menu.
- `foot`: Under everything, quieter.

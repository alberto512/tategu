# Tiles

Things that are known by how they look, side by side. Each one is a Tile.

Also known as: grid of cards.

- **Use it:** For products, recipes, clothes, projects, places: when the picture is what people look for.
- **Not for:** When the name is enough use List. For the pictures of one thing use Gallery. When figures are compared use Table.

```astro
---
import Tile from 'tategu/Tile.astro';
import Tiles from 'tategu/Tiles.astro';
---

<Tiles label="Chairs">
    <Tile title="Walnut dining chair" detail="Tomas Reuter" href="/pieces/2038" src="/chair.jpg" alt=""><span slot="end">95 €</span></Tile>
</Tiles>
```

## Props

It also takes the attributes of `<ul>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` | `string` | What they are, for screen readers. |
| `size` | `'small' \| 'medium' \| 'large'`, `'medium'` by default | How wide each one is, at least: 8, 12 or 18rem. As many as fit go side by side. On a phone `small` and `medium` are two or more, and `large` is one. For another width, with two on a phone: `class="[--tg-tile:16rem]"`. |
| `shape` | `'square' \| 'wide' \| 'tall'`, `'square'` by default | The shape of all the pictures. |
| `fit` | `'cover' \| 'contain'`, `'cover'` by default | `contain` for what was cut out of its background: all of it is seen. |

## With a script

`await removeRow(tile)` from `tategu/scripts/list.ts` takes one out. `tile` is the `<li>`.

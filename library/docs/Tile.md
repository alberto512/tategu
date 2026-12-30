# Tile

One thing of a Tiles: its picture, its name, and little more.

It goes inside Tiles.

- **Use it:** Inside Tiles. With `href` it goes to a page; with `commandfor` or `pressable` it is a button. All of it can be pressed. To change one from a script, ask the server for the Tiles again with `refreshResults` or `refreshParts`.
- **Not for:** Outside Tiles, or with several figures: use Row or Table. For a part of the page use Card.

```astro
---
import Star from '@lucide/astro/icons/star';
import Tile from 'tategu/Tile.astro';
import ToggleButton from 'tategu/ToggleButton.astro';
---

<Tile title="Walnut dining chair" detail="Tomas Reuter" href="/pieces/2038" src="/chair.jpg" alt="">
    <span slot="end">95 €</span>
    <ToggleButton slot="actions" label="Favourite" icon={Star} size="small" />
</Tile>
```

## Props

It also takes the attributes of `<li>`, and `class`.

| Prop | Type | |
|---|---|---|
| `title` (required) | `string` |  |
| `detail` | `string` |  |
| `src` | `string` | The picture. Without it, a quiet place in its shape. |
| `alt` | `string`, `''` by default | What the picture says that the title does not. Often nothing: `alt=""`. |
| `priority` | `boolean`, `false` by default | For the first ones, that are seen at once: it is asked for before the rest. |
| `href` | `string` |  |
| `pressable` | `boolean` | It is a button, and your script says what it does. |
| `commandfor` | `string` | The id of the Panel or Dialog that it opens. |
| `command` | `string`, `'show-modal'` by default | What it does with it, when it is not to open it. |
| `current` | `boolean` | It is the one that is open, or the one that was chosen. |
| `loading` | `boolean` | It has not arrived. It has the same size. Use it inside Loading. |

## Slots

- `picture`: Another picture instead of `src`: the `<Image />` of Astro, or a drawing.
- `end`: After the name: a price, a Badge.
- `actions`: What can be pressed apart from it: a ToggleButton or a Menu.

# Gallery

Several pictures of one thing, small, that open large one after another.

- **Use it:** For the photographs of an order, a place or a person. Large, they pass with the finger, the arrows or the buttons.
- **Not for:** When a small picture has to be seen whole: they are cut to a square. For a picture that is part of a text use `<img>`. For pictures that go to another page use Tiles.

```astro
---
import Gallery from 'tategu/Gallery.astro';
---

<Gallery id="photos" label="Photographs" pictures={[{ src: '/chair.jpg', alt: 'The broken leg, from below', width: 1600, height: 1200 }]} openLabel="Open" closeLabel="Close" previousLabel="Previous picture" nextLabel="Next picture" />

<Gallery id="photos" variant="lead" label="Pictures of the lamp" pictures={pictures} openLabel="Open" closeLabel="Close" previousLabel="Previous picture" nextLabel="Next picture" />
```

## Props

It also takes the attributes of `<ul>`, and `class`.

| Prop | Type | |
|---|---|---|
| `id` (required) | `string` |  |
| `label` (required) | `string` | What they are, such as "Photographs of the chair". |
| `pictures` (required) | `GalleryPicture[]` |  |
| `size` | `'small' \| 'medium'`, `'medium'` by default |  |
| `variant` | `'plain' \| 'lead'` | `lead` when it is the thing itself, a product or a place: the first one is large, over the others. |
| `openLabel` (required) | `string` |  |
| `closeLabel` (required) | `string` |  |
| `previousLabel` (required) | `string` |  |
| `nextLabel` (required) | `string` |  |

### GalleryPicture

| Prop | Type | |
|---|---|---|
| `src` (required) | `string` |  |
| `alt` (required) | `string` | What is seen in it. |
| `width` (required) | `number` |  |
| `height` (required) | `number` |  |
| `thumbnail` | `string` | A smaller file for the list. |
| `caption` | `string` | Under it, when it is large. |

## With a script

For other pictures, such as the ones of another colour, put it in an element with an `id` and ask for it again with `refreshParts`. Its `id` is the one of what opens large, and the pictures of the page are outside of it.

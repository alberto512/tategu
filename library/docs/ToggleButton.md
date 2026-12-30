# ToggleButton

A button that stays pressed: a favourite, a pin, bold text.

- **Use it:** For one thing that is on or off and that is said with an icon, beside what it is about. Its label never changes: that it is pressed is said alone.
- **Not for:** For a setting with its explanation use Switch. In a form use Checkbox. To choose between several use SegmentedControl.

```astro
---
import Bell from '@lucide/astro/icons/bell';
import Star from '@lucide/astro/icons/star';
import ToggleButton from 'tategu/ToggleButton.astro';
---

<ToggleButton label="Favourite" icon={Star} pressed={recipe.favourite} data-id={recipe.id} />

<ToggleButton label="Follow this repair" icon={Bell} iconOnly={false} />
```

## Props

It also takes the attributes of `<button>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` | What it is when it is pressed: "Favourite", and not "Add to favourites". |
| `icon` (required) | `typeof Check` |  |
| `pressed` | `boolean`, `false` by default |  |
| `iconOnly` | `boolean`, `true` by default | `false` writes the label beside the icon. |
| `size` | `'small' \| 'medium' \| 'large'` |  |

## With a script

It changes at once and sends `tg-toggle`, with `event.detail.pressed`. If the server refuses it: `event.target.ariaPressed = 'false'`, and a toast that says why.

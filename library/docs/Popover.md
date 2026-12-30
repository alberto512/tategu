# Popover

A button that opens something small beside it: what a word means, a few fields.

- **Use it:** For what is seldom needed and does not deserve a page: an explanation, a summary, one or two settings. It is as wide as what it has, up to 20rem. It closes by pressing outside.
- **Not for:** For actions use Menu. To choose what is seen in a list use FilterMenu or FilterDates. For something that has to be finished use Dialog. For a few words about an icon use Tooltip.

```astro
---
import CopyButton from 'tategu/CopyButton.astro';
import Popover from 'tategu/Popover.astro';
---

<Popover id="why" label="Why this price?"><p>The wood went up in November.</p></Popover>

<Popover id="share" label="Share" variant="primary" align="end"><CopyButton label="Copy the address" value={address} doneLabel="Copied" failText="It was not copied" /></Popover>
```

## Props

| Prop | Type | |
|---|---|---|
| `id` (required) | `string` | Of what it opens, and not of its button. |
| `label` (required) | `string` | The words of the button, and the name of what it opens. |
| `icon` | `typeof Check` | Only an icon, without words. |
| `align` | `'start' \| 'end'`, `'start'` by default | The side of the button from which it grows. |
| `variant` | `'primary' \| 'secondary' \| 'ghost'`, `Icon ? 'ghost' : 'secondary'` by default | How much it stands out. |
| `size` | `'small' \| 'medium' \| 'large'` |  |

## Slots

- `icon`: Before the words of the button. With the prop `icon` there are no words.

## With a script

A button inside closes it with `popovertarget={id} popovertargetaction="hide"`. From a script: `popover.hidePopover()`.

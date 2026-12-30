# Button

Does something: saves, sends, opens. Also a link that has to look like a button.

- **Use it:** One `primary` in each view, for what the person came to do. The rest are `secondary`, and `ghost` for what is seldom used.
- **Not for:** For only an icon, use IconButton. For a link inside a text, use Link. To choose between options, use SegmentedControl.

```astro
---
import Button from 'tategu/Button.astro';
---

<Button variant="primary" type="submit" busyLabel="Saving" doneLabel="Saved">Save repair</Button>
```

## Props

It also takes the attributes of `<button>`, and `class`.

| Prop | Type | |
|---|---|---|
| `variant` | `'primary' \| 'secondary' \| 'ghost'`, `'secondary'` by default | How much it stands out. |
| `tone` | `'neutral' \| 'danger'`, `'neutral'` by default | `danger` for what destroys something. |
| `size` | `'small' \| 'medium' \| 'large'`, `'medium'` by default |  |
| `href` | `string` | Goes to a page: it is drawn as a link. |
| `download` | `string \| boolean` | With `href`: it is downloaded, with this name if there is one. |
| `target` | `string` | With `href`: where it opens, such as `_blank`. |
| `rel` | `string` | With `href`, such as `nofollow`. |
| `hreflang` | `string` | With `href`: the language of that page. |
| `busyLabel` | `string` | What it says while it works, such as "Saving". It keeps its width. |
| `doneLabel` | `string` | What it says when it is done, such as "Saved". |
| `state` | `'busy' \| 'done'` | The state it starts with. |

## Slots

- `icon`: What goes before the words: `<Button><Plus slot="icon" />New plot</Button>`.
- `end`: What goes after them, such as a Kbd.

## With a script

`setButtonState(button, 'busy' | 'done' | 'idle')` from `tategu/scripts/button.ts`. A form that is sent does it alone. When what comes back is a file, the page stays: give no `busyLabel`, or call `setButtonState(button, 'idle')`. To change its words: `button.querySelector('.tg-button-text').textContent`, also in the button of a Popover. A `ghost` one alone under a text has its words further in: `class="-ms-(--tg-inset)"` puts them on the edge.

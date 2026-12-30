# Row

One thing of a List. All of it can be pressed, and not only its words.

It goes inside List.

- **Use it:** Inside List. With `href` it goes to a page; with `commandfor` or `pressable` it is a button, such as one that opens a Panel. Without them it is only read.
- **Not for:** Outside a List. With more than two or three things at its end: use Table, or leave them for the Panel.

```astro
---
import Ellipsis from '@lucide/astro/icons/ellipsis';
import Avatar from 'tategu/Avatar.astro';
import Menu from 'tategu/Menu.astro';
import Row from 'tategu/Row.astro';
---

<Row title="Oak side table" detail="Nora Lindqvist, loose leg" commandfor="repair" value="2041">
    <Avatar slot="start" name="Nora Lindqvist" />
    <span slot="end">140 €</span>
    <Menu slot="actions" id="more-2041" label="More actions" icon={Ellipsis} align="end" groups={groups} />
</Row>
```

## Props

It also takes the attributes of `<li>`, and `class`.

| Prop | Type | |
|---|---|---|
| `title` (required) | `string` |  |
| `detail` | `string` | A second line, quieter. What does not fit is cut: for a longer text use the slot. |
| `href` | `string` | It goes to a page. |
| `pressable` | `boolean` | It is a button, and your script says what it does. |
| `commandfor` | `string` | The id of the Panel or Dialog that it opens. |
| `command` | `string`, `'show-modal'` by default | What it does with it, when it is not to open it. |
| `value` | `string` | What your scripts call it: the `value` of `tg-move`, and `data-value` in the page. |
| `current` | `boolean` | It is the one that is open. |
| `disabled` | `boolean` |  |
| `loading` | `boolean` | What it says has not arrived. It has the same size. Use it inside Loading. |

## Slots

- `default`: Under the words, in as many lines as it needs.
- `start`: Before the words: an Avatar, an icon or a small picture.
- `end`: After them: a figure, a date or a Badge.
- `actions`: What can be pressed apart from the row: a Menu or an IconButton.

## With a script

With `pressable`, listen to `click` on the list: `event.target.closest('li')`. `class`, `id` and `data-*` are of the `<li>`. Its words from a script: `li.querySelector('.tg-row-title').textContent`, and `.tg-row-detail`. To mark the open one: `li.querySelector('.tg-press').ariaCurrent = 'true'`.

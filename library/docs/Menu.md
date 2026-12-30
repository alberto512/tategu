# Menu

A button that opens a short list of actions.

Also known as: dropdown.

- **Use it:** For actions on one thing ("Duplicate", "Print", "Delete"), or for one choice that is applied at once. To order a list use FilterMenu with `single`. Up to about ten items.
- **Not for:** For a value that is sent with a form, use Select. For two to five options that fit, use SegmentedControl.

```astro
---
import Copy from '@lucide/astro/icons/copy';
import Ellipsis from '@lucide/astro/icons/ellipsis';
import Printer from '@lucide/astro/icons/printer';
import Trash from '@lucide/astro/icons/trash';
import Menu from 'tategu/Menu.astro';
---

<Menu id="more" label="More actions" icon={Ellipsis} align="end" groups={[{ items: [{ label: 'Duplicate', value: 'copy', icon: Copy }, { label: 'Print', href: '/repairs/2041/print', icon: Printer }] }, { items: [{ label: 'Delete', value: 'delete', icon: Trash, tone: 'danger' }] }]} />
```

## Props

It also takes the attributes of `<button>`, and `class`.

| Prop | Type | |
|---|---|---|
| `id` (required) | `string` | Of what it opens, and not of its button. |
| `label` (required) | `string` | What the button says. With `icon`, its name. The same as the chosen item, to show what is chosen. |
| `icon` | `Icon` | The button is only this icon. |
| `align` | `'start' \| 'end'`, `'start'` by default | The side of the button from which it opens. |
| `groups` (required) | `MenuGroup[]` |  |
| `variant` | `'primary' \| 'secondary' \| 'ghost'`, `Icon ? 'ghost' : 'secondary'` by default | How much it stands out. |
| `size` | `'small' \| 'medium' \| 'large'` |  |

### MenuGroup

| Prop | Type | |
|---|---|---|
| `label` | `string` |  |
| `items` (required) | `MenuItem[]` |  |

### MenuItem

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` |  |
| `value` | `string` | What `tg-select` says. |
| `href` | `string` | It is a link. |
| `icon` | `Icon` |  |
| `tone` | `'danger'` |  |
| `checked` | `boolean` | Given in a group: only one of them is chosen. |
| `disabled` | `boolean` |  |
| `attributes` | `HTMLAttributes<'button'>` | For the element itself, such as `commandfor` and `command`. |

## Slots

- `icon`: Before the words of the button. With the prop `icon` there are no words.

## With a script

Listen to `tg-select` on the document or on the menu: `event.detail.value` is what was chosen, and `event.target` is the item, so `event.target.closest('li')` is its row. In TypeScript, `(event as CustomEvent<MenuSelectDetail>).detail`, from `tategu/scripts/menu.ts`. When the button shows the chosen option, its label changes alone. To disable an item: `item.ariaDisabled = 'true'`.

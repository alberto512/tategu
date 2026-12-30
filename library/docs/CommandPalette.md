# CommandPalette

Goes anywhere, or does anything, by writing a part of its name. It opens with ⌘K or Ctrl K.

Also known as: ⌘K.

- **Use it:** Once, in the layout of an application with many places or things. Give it the places of the navigation and the most used actions, and with `src` what is found in the server.
- **Not for:** As the only way to anything: whoever does not know it exists needs a menu too. For one answer in a form use Combobox.

```astro
---
import Hammer from '@lucide/astro/icons/hammer';
import Button from 'tategu/Button.astro';
import CommandPalette from 'tategu/CommandPalette.astro';
import Kbd from 'tategu/Kbd.astro';
---

<Button commandfor="search" command="show-modal">Search <Kbd slot="end" keys={['mod', 'K']} /></Button>
<CommandPalette id="search" label="Search" placeholder="Go to a page, a repair or a customer" emptyText="Nothing has those words" groups={[{ label: 'Go to', items: [{ label: 'Repairs', href: '/repairs', icon: Hammer }] }, { label: 'Do', items: [{ label: 'New repair', value: 'new' }] }]} src="/api/search" foundLabel="Found" failText="The search did not answer" />
```

## Props

| Prop | Type | |
|---|---|---|
| `id` (required) | `string` |  |
| `label` (required) | `string` | Its name, for screen readers. |
| `placeholder` (required) | `string` |  |
| `emptyText` (required) | `string` | What it says when nothing has those words. |
| `groups` (required) | `{ label: string; items: PaletteItem[] }[]` |  |
| `src` | `string` | An address of your own site that also searches, or a `.json` file with everything. |
| `foundLabel` | `string` | With `src`: the title of what the server finds. |
| `failText` | `string` | With `src`: what it says when it does not answer. |

### PaletteItem

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` |  |
| `hint` | `string` | At the end and grey: what tells it apart. It is searched too. |
| `href` | `string` | It goes to a page. |
| `value` | `string` | It does something: your script gets it in `tg-select`. |
| `icon` | `typeof Search` |  |
| `keywords` | `string` | Other words that find it, and are not seen. |

## With a script

An item with `href` goes there. One with `value` sends `tg-select`, with `event.detail.value`. `src` is asked with `?q=` and answers JSON: `[{ "label": "Oak side table", "hint": "Nora Lindqvist", "href": "/repairs/2041" }]`. An address that ends in `.json` is a file with everything: it is asked once, without `?q=`, and searched in the page, also by its `keywords`.

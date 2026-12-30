# Tabs

Parts of the same thing, one at a time and in the same place.

- **Use it:** For two to five parts that are read separately, such as "Details" and "History" of a repair, straight on the page. Each part goes in the slot with its id, which is unique in the page.
- **Not for:** To go from one page to another use PageNav. To choose a way to see the same list use SegmentedControl. For steps in order use Steps. Inside a Panel, a Dialog or a Menu: it would be a box in a box, so use titles. More than six, or long names on a phone: they are cut, so use PageNav.

```astro
---
import Tabs from 'tategu/Tabs.astro';
---

<Tabs label="Repair" tabs={[{ id: 'details', label: 'Details' }, { id: 'history', label: 'History' }]}>
    <div slot="details">…</div>
    <div slot="history">…</div>
</Tabs>
```

## Props

It also takes the attributes of `<div>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` | What they are parts of, for screen readers. |
| `tabs` (required) | `Tab[]` |  |
| `selected` | `string` | The id of the one that is open. Without it, or when it is not one of them, the first. |
| `wide` | `boolean` | As wide as its place, for a phone. |

### Tab

| Prop | Type | |
|---|---|---|
| `id` (required) | `string` | The name of its slot, and its id in the page. |
| `label` (required) | `string` |  |

## With a script

`tg-tab` is sent when another one is opened, with its id in `event.detail.id`. An address that ends in `#history` opens that one, also without scripts: after a form inside it, the server goes back to the page with `#history`.

When one form has fields in several parts, put the form around the Tabs and SaveBar after them: what is not saved is said in all of them.

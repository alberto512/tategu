# SelectionBar

What can be done with several things at once. It appears when the first one is chosen.

Also known as: bulk actions.

- **Use it:** Once for a List or a Table whose rows have a Pick. Up to three actions; the rest in a Menu.
- **Not for:** When things are changed one by one: put a Menu in each row.

```astro
---
import Button from 'tategu/Button.astro';
import List from 'tategu/List.astro';
import SelectionBar from 'tategu/SelectionBar.astro';
---

<List id="repairs" label="Repairs">…</List>
<SelectionBar for="repairs" label="Chosen repairs" countText="{n} chosen" allLabel="Choose all" clearLabel="Choose none">
    <Button variant="ghost">Mark as ready</Button>
</SelectionBar>
```

## Props

It also takes the attributes of `<div>`, and `class`.

| Prop | Type | |
|---|---|---|
| `for` (required) | `string` | The id of what has the rows. |
| `label` (required) | `string` | What it is, for screen readers. |
| `countText` (required) | `string` | How many there are: `{n}` is the figure. If the words change with only one, say it with none: "Elegidos: {n}". |
| `awayText` | `string` | The ones that Filters does not show now, such as "{n} not shown". |
| `allLabel` (required) | `string` |  |
| `clearLabel` (required) | `string` |  |

## With a script

The chosen ones are native checkboxes: put all of it in a `<form>` and read `new FormData(form).getAll('repairs')`, or `chosenOf(bar)` from `tategu/scripts/selection.ts`. When it is done, `clearSelection(bar)`. What is chosen goes on being chosen when Filters takes its row away: say it with `awayText`. Escape chooses none too.

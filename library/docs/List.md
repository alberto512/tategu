# List

Things of the same kind, one under another, and in the order that a person gives them if it matters. Each one is a Row, or a Task.

Also known as: reorder, sortable.

- **Use it:** For what is looked for by its name: people, places, documents, messages. Straight on the page, or in a Card with `flush`.
- **Not for:** When several figures of each one are compared, use Table. For the facts of one thing use Facts.

```astro
---
import Badge from 'tategu/Badge.astro';
import List from 'tategu/List.astro';
import Row from 'tategu/Row.astro';
---

<List label="Repairs">
    <Row title="Oak side table" detail="Nora Lindqvist" commandfor="repair"><span slot="end">140 €</span></Row>
    <Row title="Walnut chair" detail="Tomas Reuter" href="/repairs/2038"><Badge slot="end" tone="danger">Late</Badge></Row>
</List>

<List label="Steps" moveLabel="Move" upLabel="Up" downLabel="Down">
    {steps.map((step) => <Row title={step.title} value={step.id} />)}
</List>
```

## Props

It also takes the attributes of `<ul>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` | `string` | What they are, for screen readers. Without it, the title that is before it has to say it. |
| `moveLabel` | `string` | They can be put in order: the name of the handle of each one, such as "Move". |
| `upLabel` | `string` | Always with `moveLabel`: what its handle offers when it is pressed, for who does not drag. |
| `downLabel` | `string` |  |

## With a script

Inside something of yours that scrolls, give that `px-3 -mx-3`: the background of a Row goes a little out of its words, and would be cut.

`await removeRow(row)` from `tategu/scripts/list.ts` takes one out: it fades, the gap closes, and the focus goes to the next one. `row` is the `<li>`: `button.closest('li')`. It answers with a function that puts it back in its place, for the undo of a toast. After you add one, `showRow(row)` opens its place.

With `moveLabel`, the `<ul>` keeps in it what draws the handles: to draw all again take out its `<li>`, and not its content. Each time that one is moved it sends `tg-move`: in `event.detail`, `value` is the one of its row, `index` its new place from 0, and `restore()` puts it back if it could not be saved. In TypeScript, `(event as CustomEvent<MoveDetail>).detail`, from `tategu/scripts/order.ts`.

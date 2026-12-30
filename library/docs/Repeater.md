# Repeater

The same fields several times: the lines of an invoice, the steps of a recipe. They are added, taken out and put in order.

Also known as: field array.

- **Use it:** In a form, when nobody knows how many there will be. Its content is one function, that draws a line: it is called with each one of `rows`, and once more for the empty one, with `row` undefined. Every `name` has the key inside, as `lines[${key}].text`, and so has any other `id`, as `more-${key}`. Several fields go side by side with `@lg:`, which is the width of the Repeater, and under it one below another.
- **Not for:** When each one is long, use a List and a Panel. For words alone use Combobox with `multiple` and `addLabel`. It does not go inside another one.

```astro
---
import Field from 'tategu/Field.astro';
import Repeater from 'tategu/Repeater.astro';
---

<Repeater label="Lines" rows={lines} addLabel="Add a line" removeLabel="Take out" moveLabel="Move" upLabel="Up" downLabel="Down">
    {(row: { text: string } | undefined, key: string) => <Field label="What" name={`lines[${key}].text`} value={row?.text} />}
</Repeater>
```

## Props

It also takes the attributes of `<div>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` | What they are. |
| `labelHidden` | `boolean` |  |
| `rows` (required) | `unknown[]` | What each one has. An empty list starts with none. |
| `addLabel` (required) | `string` |  |
| `removeLabel` (required) | `string` |  |
| `moveLabel` | `string` | They can be put in order: the name of the handle, such as "Move". |
| `upLabel` | `string` | Always with `moveLabel`: what its handle offers when it is pressed, for who does not drag. |
| `downLabel` | `string` |  |
| `min` | `number`, `0` by default | With these, none can be taken out. Give at least as many `rows`. |
| `max` | `number` | Nor more. |
| `emptyText` | `string` | What it says when there are none. |

## Slots

- `head`: What each column is, in the same grid as a line. It is only seen: each field keeps its own `label`.

## With a script

In the server, `readLines(await request.formData(), 'lines')` from `tategu/scripts/form.ts` gives them in the order that is seen, as `[{ text: '…' }]`. To send them back with an error, give them again as `rows`, each one with its own `error`. Without scripts there are only the lines that were drawn. It sends `tg-remove` when one is taken out: `event.detail.restore()` puts it back (its type is `RemoveDetail`, from `tategu/scripts/repeater.ts`). No toast has to say it: it is seen, and nothing is saved yet. It sends `change` too. The handle is dragged, moved with the arrows, or pressed to choose up or down. After Back, a browser that asks for the page again does not have the lines that were added.

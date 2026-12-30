# QuantityField

A small number that is changed step by step: people, days, kilos.

Also known as: number stepper.

- **Use it:** When most answers are near the first one. It can also be written, and the arrows of the keyboard work. Holding a button goes on.
- **Not for:** For a price, a weight or any number that is far from the first one, use Field with `type="number"`. For a value that is chosen by eye use Slider.

```astro
---
import Button from 'tategu/Button.astro';
import QuantityField from 'tategu/QuantityField.astro';
---

<QuantityField label="Chairs" name="chairs" value={4} min={1} max={12} lessLabel="One less" moreLabel="One more" invalidMessage="From 1 to 12 chairs" />

<div class="flex flex-wrap items-end gap-2">
    <QuantityField class="flex-[0_1_9rem]" size="large" label="How many" name="quantity" value={1} min={1} lessLabel="One less" moreLabel="One more" invalidMessage="From 1" />
    <Button class="flex-auto" type="submit" variant="primary" size="large">Add to basket</Button>
</div>
```

## Props

It also takes the attributes of `<input>`, and `class`.

| Prop | Type | |
|---|---|---|
| `value` | `number` |  |
| `min` | `number`, `0` by default |  |
| `max` | `number` |  |
| `step` | `number`, `1` by default | How much each press changes it, from `min`. What is written has to be one of them too, and so does `value`. |
| `suffix` | `string` | What is counted, after the number: "days", "kg". |
| `lessLabel` (required) | `string` | The name of the button that takes one away. |
| `moreLabel` (required) | `string` | The name of the button that adds one. |
| `invalidMessage` (required) | `string` | What it says when it is not one of its numbers. |
| `size` | `'medium' \| 'large'`, `'medium'` by default | `large` beside a large Button, or for a thumb in a kitchen or a gym. It fills its place. |
| `loading` | `boolean`, `false` by default | Its value has not arrived. It keeps its size. |
| `label` (required) | `string` | What it asks for. Always there. |
| `name` (required) | `string` | The name with which it is sent. It is also its id, unless `id` is given. |
| `id` | `string` | Only when the page has two controls with the same name. |
| `labelHidden` | `boolean` | Keeps the label only for screen readers. For a search beside its results. |
| `note` | `string` | A word at the end of the label, such as "Optional". |
| `hint` | `string` | What helps to answer. Not what the label already says. |
| `error` | `string` | An error found by the server. |

## With a script

It sends `input` and `change`, as any field. `readNumber(text, lang)` from `tategu/scripts/number.ts` reads it, also in the server: `null` when it is not a number.

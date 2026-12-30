# Field

Something to write: a text, an email, a password, a number, an hour, a search, several lines.

Also known as: input, textarea.

- **Use it:** With a label that says what is asked. Mark what is optional with `note`, not what is required. Figures that are compared from one line to the next end at the same side: in a column of a Table with `align: 'end'` they already do, and in a Repeater with `class="text-end"`.
- **Not for:** For a date use DatePicker. For one of a few known answers use RadioGroup or Select.

```astro
---
import Field from 'tategu/Field.astro';
---

<Field label="Email" name="email" type="email" autocomplete="email" required invalidMessage="Write an email like name@example.com" />
```

## Props

It also takes the attributes of `<input>`, and `class`.

| Prop | Type | |
|---|---|---|
| `type` | `'text' \| 'email' \| 'password' \| 'search' \| 'number' \| 'tel' \| 'url' \| 'time'`, `'text'` by default |  |
| `value` | `string \| number` |  |
| `multiline` | `boolean`, `false` by default | Several lines. It grows with what is written. |
| `rows` | `1 \| 2 \| 3 \| 5 \| 8`, `3` by default | How many lines it starts with. |
| `suffix` | `string` | What goes after the value, such as "€" or "kg". |
| `min` | `number` | With `type="number"`: the smallest one. `invalidMessage` says it. |
| `max` | `number` | With `type="number"`: the largest one. |
| `invalidMessage` | `string` | What it says when the value is not valid. Without it, the browser's own words. |
| `clearLabel` | `string` | With `type="search"`: the name of the button that empties it, such as "Clear the search". |
| `showLabel` | `string` | With `type="password"`: the name of the button that shows it. |
| `hideLabel` | `string` | With `type="password"`: the name of the button that hides it. |
| `loading` | `boolean`, `false` by default | Its value has not arrived. It keeps its size. |
| `label` (required) | `string` | What it asks for. Always there. |
| `name` (required) | `string` | The name with which it is sent. It is also its id, unless `id` is given. |
| `id` | `string` | Only when the page has two controls with the same name. |
| `labelHidden` | `boolean` | Keeps the label only for screen readers. For a search beside its results. |
| `note` | `string` | A word at the end of the label, such as "Optional". |
| `hint` | `string` | What helps to answer. Not what the label already says. |
| `error` | `string` | An error found by the server. |

## Slots

- `end`: After what is written, inside the box: an IconButton or a short text. With `multiline` it is at the foot: a box to write messages has `rows={1}` and an IconButton that sends. Enter writes a new line: to send with it, see the recipe "A conversation".

## With a script

A number is a text with the keyboard of numbers, so that the mouse wheel does not change it: it accepts "12,5" and "12.5" and arrives as it was written. `readNumber(text, 'es')`, with the language of the page so that "1.500" is not one and a half, from `tategu/scripts/number.ts` reads it, also in the server: `null` when it is not a number.

`setFieldError(control, message)` from `tategu/scripts/field.ts`, for an error found later. An empty message takes it away.

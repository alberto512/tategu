# DatePicker

A day. With a mouse, it is written or chosen in a calendar. With a finger, it is the calendar of the phone.

- **Use it:** For any day. It accepts "8/1", "8 jan" or "2027-01-08", in the language of `locale`, and then writes the whole date with the month in letters, so a mistake is seen. Without a year, it is the nearest one that is allowed.
- **Not for:** For a day and an hour put a Field with `type="time"` beside it. For two days use DateRange. For a month alone use Select.

```astro
---
import DatePicker from 'tategu/DatePicker.astro';
---

<DatePicker label="Due" name="due" value="2027-01-08" openLabel="Choose a day" previousLabel="Previous month" nextLabel="Next month" invalidMessage="Write a day, such as 8/1" />
```

## Props

It also takes the attributes of `<input>`, and `class`.

| Prop | Type | |
|---|---|---|
| `value` | `string` | Always as `2027-01-08`. |
| `min` | `string` | The first day that can be chosen, as `2027-01-08`. |
| `max` | `string` | The last one. |
| `unavailable` | `string[]`, `[]` by default | Days that cannot be chosen, such as the ones that are full, as `2027-01-08`. The calendar of a phone shows them, and then it is an error: look at it in the server too. |
| `openLabel` (required) | `string` | The name of the button that opens the calendar. |
| `previousLabel` (required) | `string` |  |
| `nextLabel` (required) | `string` |  |
| `invalidMessage` (required) | `string` | What it says when it is not a day, or not one that can be chosen. |
| `locale` | `string` | How days are read and written, such as `en-GB`. Without it, the `lang` of the page. In `en` alone, the month goes first. |
| `loading` | `boolean`, `false` by default | Its value has not arrived. It keeps its size. Draw it again without this when it does. |
| `label` (required) | `string` | What it asks for. Always there. |
| `name` (required) | `string` | The name with which it is sent. It is also its id, unless `id` is given. |
| `id` | `string` | Only when the page has two controls with the same name. |
| `labelHidden` | `boolean` | Keeps the label only for screen readers. For a search beside its results. |
| `note` | `string` | A word at the end of the label, such as "Optional". |
| `hint` | `string` | What helps to answer. Not what the label already says. |
| `error` | `string` | An error found by the server. |

## With a script

The form gets `2027-01-08`. It sends `input` and `change`, as a native date does, and the text that is written sends nothing. `form.elements.due` is the native input: to change it from a script, set its value and send `change` from it. `setFieldError(form.elements.due, message)` from `tategu/scripts/field.ts`, for an error found later.

# CheckboxGroup

Several answers to one question, all of them in sight.

- **Use it:** For two to about ten options that go together: what somebody wants, which days, which rooms. With `required`, at least one.
- **Not for:** For only one answer use RadioGroup. For one thing to accept use Checkbox. For settings that change at once use Switch.

```astro
---
import CheckboxGroup from 'tategu/CheckboxGroup.astro';
---

<CheckboxGroup label="Days" name="days" values={['mon']} options={[{ value: 'mon', label: 'Monday' }, { value: 'thu', label: 'Thursday', hint: 'Until noon' }]} />
```

## Props

It also takes the attributes of `<div>`, and `class`.

| Prop | Type | |
|---|---|---|
| `options` (required) | `CheckboxOption[]` |  |
| `variant` | `'plain' \| 'boxes'` | `boxes` for short words in a line, or for options that have to stand out. |
| `values` | `string[]`, `[]` by default | The ones that are ticked. |
| `required` | `boolean` | At least one. |
| `invalidMessage` | `string` | What it says when it is required and nothing is ticked. |
| `columns` | `1 \| 2`, `1` by default | Two only when there is room, for short options. |
| `disabled` | `boolean` |  |
| `form` | `string` | The id of the form that it goes with, when it is outside. |
| `loading` | `boolean` | Its value has not arrived. Draw it again without this when it does. |
| `label` (required) | `string` | What it asks for. Always there. |
| `name` (required) | `string` | The name with which it is sent. It is also its id, unless `id` is given. |
| `id` | `string` | Only when the page has two controls with the same name. |
| `labelHidden` | `boolean` | Keeps the label only for screen readers. For a search beside its results. |
| `note` | `string` | A word at the end of the label, such as "Optional". |
| `hint` | `string` | What helps to answer. Not what the label already says. |
| `error` | `string` | An error found by the server. |

### CheckboxOption

| Prop | Type | |
|---|---|---|
| `value` (required) | `string` |  |
| `label` (required) | `string` |  |
| `hint` | `string` |  |
| `disabled` | `boolean` |  |

## With a script

The form sends the name once for each one that is ticked: read it with `data.getAll('days')`.

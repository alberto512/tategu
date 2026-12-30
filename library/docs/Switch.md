# Switch

A setting that is on or off, and changes at once.

Also known as: toggle.

- **Use it:** In settings, one under another: the words at the left and the switch at the right. Save it on `change`.
- **Not for:** In a form with its own button to send it, use Checkbox.

```astro
---
import Row from 'tategu/Row.astro';
import Switch from 'tategu/Switch.astro';
---

<Switch label="Messages by email" name="email-messages" checked hint="When a repair changes" />

<Row title="Two people at the counter" detail="Only on Saturdays"><Switch slot="end" label="Two people at the counter" labelHidden name="two" /></Row>
```

## Props

It also takes the attributes of `<input>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` |  |
| `name` (required) | `string` |  |
| `id` | `string` | Only when the page has two controls with the same name. |
| `labelHidden` | `boolean` | Only when the words are already beside it, such as in a Row. The label is still read. |
| `hint` | `string` | What changes with it. |
| `error` | `string` | That it could not be saved. |
| `loading` | `boolean` | Its value has not arrived. Draw it again without this when it does. |

## With a script

It sends `change`. When it could not be saved, put it back and say why: `setFieldError(input, message)` from `tategu/scripts/field.ts`.

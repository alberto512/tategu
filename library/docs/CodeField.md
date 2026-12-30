# CodeField

A short code that arrives by email, by message or in an app, one figure in each box.

Also known as: one-time code.

- **Use it:** To confirm who somebody is. It is one field: the phone offers the code that has just arrived, and pasting "123 456" works.
- **Not for:** For a password, a postcode or a reference that is known by heart, use Field.

```astro
---
import CodeField from 'tategu/CodeField.astro';
---

<CodeField label="Code" name="code" length={6} hint="We sent it to your email" required invalidMessage="Write the six figures of the code" />
```

## Props

It also takes the attributes of `<input>`, and `class`.

| Prop | Type | |
|---|---|---|
| `length` | `4 \| 5 \| 6 \| 8`, `6` by default | How many figures it has. |
| `letters` | `boolean`, `false` by default | It has letters too, which are written as capitals. |
| `value` | `string` | Only to show again what was sent, with its error. |
| `invalidMessage` (required) | `string` | What it says when some are missing. |
| `label` (required) | `string` | What it asks for. Always there. |
| `name` (required) | `string` | The name with which it is sent. It is also its id, unless `id` is given. |
| `id` | `string` | Only when the page has two controls with the same name. |
| `labelHidden` | `boolean` | Keeps the label only for screen readers. For a search beside its results. |
| `note` | `string` | A word at the end of the label, such as "Optional". |
| `hint` | `string` | What helps to answer. Not what the label already says. |
| `error` | `string` | An error found by the server. |

## With a script

`tg-complete` is sent from the field when the last figure is written: then the form can be sent, with `event.target.form.requestSubmit()`. After changing its value from a script, send `input` from it.

# Checkbox

Something to accept or to say yes to. It counts when the form is sent.

- **Use it:** To accept terms, or for one thing that is true or not.
- **Not for:** For a setting that changes at once use Switch. For several answers to one question use CheckboxGroup. For only one of several use RadioGroup.

```astro
---
import Checkbox from 'tategu/Checkbox.astro';
---

<Checkbox label="Send a message when it is ready" name="notify" checked />
```

## Props

It also takes the attributes of `<input>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` |  |
| `labelHidden` | `boolean` | Only the box is seen: in a table of permissions, where its row and its column say what it is. |
| `name` (required) | `string` |  |
| `id` | `string` | Only when the page has two controls with the same name. |
| `hint` | `string` | What helps to decide. |
| `error` | `string` | An error found by the server. |
| `invalidMessage` | `string` | What it says when it is required and not ticked. |
| `loading` | `boolean` | Its value has not arrived. Draw it again without this when it does. |

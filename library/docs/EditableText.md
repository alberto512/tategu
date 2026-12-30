# EditableText

A name that is changed where it is read.

Also known as: inline edit, rename.

- **Use it:** For the title of a document, a list or a photograph, saved alone as soon as it is left. Enter saves it, and Escape leaves it as it was.
- **Not for:** In a form with its own button, or where the server may refuse it, use Field: this one has no place for an error. For a long text, or for something that is dangerous to change by mistake, use a Panel.

```astro
---
import EditableText from 'tategu/EditableText.astro';
---

<EditableText name="title" label="Name of the piece" value="Oak side table" required />

<h1><EditableText name="title" label="Name of the piece" value="Oak side table" size="large" required /></h1>
```

## Props

It also takes the attributes of `<input>`, and `class`.

| Prop | Type | |
|---|---|---|
| `name` (required) | `string` |  |
| `label` (required) | `string` | What it is, such as "Name of the piece": it is read aloud. |
| `value` | `string` |  |
| `size` | `'medium' \| 'large'`, `'medium'` by default | `large` is the title of a page. |
| `required` | `boolean` | It cannot be left empty: then it is again the one before. |

## With a script

It is a native input: listen to `change`, and save `event.target.value`. If it could not be saved, `event.target.value = event.target.defaultValue` puts back the one before, and a toast says it. In a `<form method="post">` of its own it works without scripts: Enter sends it.

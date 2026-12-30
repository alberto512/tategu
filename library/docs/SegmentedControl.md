# SegmentedControl

One of a few short options, side by side.

Also known as: toggle group.

- **Use it:** For two to five options of one or two words each, such as "Day", "Week" and "Month". On a phone of 320 px four fit with up to eight letters, and three with twelve; what does not fit is cut. Listen to `change`, or send it with its form.
- **Not for:** To change what a part of the page shows, with its own content, use Tabs. When the options need an explanation or do not fit, use RadioGroup or Select.

```astro
---
import SegmentedControl from 'tategu/SegmentedControl.astro';
---

<SegmentedControl label="Show" name="show" value="open" options={[{ value: 'open', label: 'Open' }, { value: 'done', label: 'Done' }]} />
```

## Props

It also takes the attributes of `<div>`, and `class`.

| Prop | Type | |
|---|---|---|
| `options` (required) | `Segment[]` | Two to five. All of them are as wide as the longest. |
| `value` | `string` | The chosen one. Without it, or when it is not one of them, the first. |
| `size` | `'small' \| 'medium'`, `'medium'` by default |  |
| `disabled` | `boolean` |  |
| `form` | `string` | The id of the form that it goes with, when it is outside. |
| `wide` | `boolean` | As wide as its place. |
| `loading` | `boolean` | Its value has not arrived. Draw it again without this when it does. |
| `label` (required) | `string` | What it asks for. Always there. |
| `name` (required) | `string` | The name with which it is sent. It is also its id, unless `id` is given. |
| `id` | `string` | Only when the page has two controls with the same name. |
| `labelHidden` | `boolean` | Keeps the label only for screen readers. For a search beside its results. |
| `note` | `string` | A word at the end of the label, such as "Optional". |
| `hint` | `string` | What helps to answer. Not what the label already says. |
| `error` | `string` | An error found by the server. |

### Segment

| Prop | Type | |
|---|---|---|
| `value` (required) | `string` |  |
| `label` (required) | `string` |  |
| `icon` | `typeof Check` | Only the icon is seen, and the label is its name. |

## With a script

Its words are twice in the page, and only one is read aloud: in a test look for the radio by its name.

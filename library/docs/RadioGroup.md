# RadioGroup

One answer of up to six, all of them in sight.

- **Use it:** For two to six options, above all when each one needs an explanation.
- **Not for:** For short options that change what is seen use SegmentedControl. For a longer list use Select. For several answers use CheckboxGroup.

```astro
---
import RadioGroup from 'tategu/RadioGroup.astro';
---

<RadioGroup label="Delivery" name="delivery" value="collect" options={[{ value: 'collect', label: 'They collect it' }, { value: 'van', label: 'With the van', hint: 'Only on Thursdays' }]} />
```

## Props

It also takes the attributes of `<div>`, and `class`.

| Prop | Type | |
|---|---|---|
| `options` (required) | `RadioOption[]` |  |
| `variant` | `'plain' \| 'boxes'` | `boxes` for short words in a line, or for options that have to stand out: with a `hint` each one has its own line. |
| `value` | `string` |  |
| `required` | `boolean` |  |
| `invalidMessage` | `string` | What it says when it is required and nothing is chosen. |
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

### RadioOption

| Prop | Type | |
|---|---|---|
| `value` (required) | `string` |  |
| `label` (required) | `string` |  |
| `hint` | `string` |  |
| `icon` | `typeof Check` | At the end of its box, when it tells it apart sooner than its words. Only with `boxes`. |
| `src` | `string` | A picture over its words, when what is chosen is how something looks. Only with `boxes`. |
| `disabled` | `boolean` |  |

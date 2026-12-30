# Select

One answer from a known list of six or more, in a form.

- **Use it:** For six to about fifteen options, or fewer when there is little room.
- **Not for:** For two to five options that fit in sight use RadioGroup or SegmentedControl. For a long list, or one to search in, use Combobox. To order or to filter a list use FilterMenu. For actions use Menu.

```astro
---
import Select from 'tategu/Select.astro';
---

<Select label="Wood" name="wood" value="oak" options={[{ value: 'oak', label: 'Oak' }, { value: 'elm', label: 'Elm' }]} />
```

## Props

It also takes the attributes of `<select>`, and `class`.

| Prop | Type | |
|---|---|---|
| `options` (required) | `(SelectOption \| SelectGroup)[]` | Options, or groups of them with their label. |
| `value` | `string` |  |
| `placeholder` | `string` | Its empty option. When it is `required` it asks, such as "Choose a wood", and cannot be chosen. When it is not, it is one more answer, so write it as one: "No finish". |
| `invalidMessage` | `string` | What it says when nothing is chosen and it is required. |
| `loading` | `boolean`, `false` by default | Its value has not arrived. It keeps its size. Draw it again without this when it does. |
| `label` (required) | `string` | What it asks for. Always there. |
| `name` (required) | `string` | The name with which it is sent. It is also its id, unless `id` is given. |
| `id` | `string` | Only when the page has two controls with the same name. |
| `labelHidden` | `boolean` | Keeps the label only for screen readers. For a search beside its results. |
| `note` | `string` | A word at the end of the label, such as "Optional". |
| `hint` | `string` | What helps to answer. Not what the label already says. |
| `error` | `string` | An error found by the server. |

### SelectOption

| Prop | Type | |
|---|---|---|
| `value` (required) | `string` |  |
| `label` (required) | `string` |  |
| `disabled` | `boolean` | It is seen, and cannot be chosen. As the `value` it would not be sent: leave that one enabled, and let the server refuse it. |

### SelectGroup

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` |  |
| `options` (required) | `SelectOption[]` |  |

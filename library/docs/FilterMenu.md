# FilterMenu

One filter of a list, or its order: a button that opens its options. It says how many are chosen.

- **Use it:** Over a List or a Table, one for each thing to filter by: state, person, kind. Several of them and a search go in one row. With `single` it has one answer, which its button says: the order of the list. It works inside a `<form method="get">`, or with a script.
- **Not for:** For actions use Menu. For two to five that are always in sight use SegmentedControl. In a form that saves something use CheckboxGroup.

```astro
---
import FilterMenu from 'tategu/FilterMenu.astro';
---

<FilterMenu id="state" name="state" label="State" values={['late']} options={[{ value: 'late', label: 'Late' }, { value: 'ready', label: 'Ready', count: 4 }]} clearLabel="Show all" />

<FilterMenu single id="order" name="order" label="Order by" value="due" options={[{ value: 'due', label: 'Due date' }, { value: 'price', label: 'Price' }]} />
```

## Props

| Prop | Type | |
|---|---|---|
| `id` (required) | `string` | Of what it opens, and not of its button. |
| `name` (required) | `string` | The name with which each one is sent. |
| `label` (required) | `string` | What it filters by, such as "State". |
| `options` (required) | `FilterOption[]` |  |
| `values` | `string[]` | The ones that are chosen. |
| `single` | `boolean`, `false` by default | Only one, and always one: the first, when `value` is none of them. |
| `value` | `string` | With `single`: the one that is chosen, instead of `values`. |
| `clearLabel` | `string` | The button that takes them all out, such as "Show all". Needed without `single`, and not used with it. |
| `form` | `string` | The id of the form that it goes with, when it is outside. |
| `size` | `'small' \| 'medium' \| 'large'` |  |

### FilterOption

| Prop | Type | |
|---|---|---|
| `value` (required) | `string` |  |
| `label` (required) | `string` |  |
| `count` | `number` | How many there are. |
| `disabled` | `boolean` |  |

## With a script

Each option is a native checkbox: listen to `change` and read `new FormData(form).getAll('state')`, or the ticked boxes of `event.target.name`. "Show all" sends one `change` too, with none ticked.

# Combobox

One answer, or several, from a long list, found by writing a part of it.

Also known as: autocomplete, tags.

- **Use it:** For more than about fifteen options, or for what is on the server: customers, products, cities. It finds without accents, and only accepts what is in the list.
- **Not for:** For a short list use Select, or CheckboxGroup for several answers. For a text that can be anything use Field.

```astro
---
import Combobox from 'tategu/Combobox.astro';
---

<Combobox label="Customer" name="customer" options={customers} emptyText="Nobody has that name" />

<Combobox label="Customer" name="customer" src="/api/customers" options={current ? [current] : []} value={current?.value} emptyText="Nobody has that name" failText="The customers did not arrive. Write again to try." />

<Combobox label="Woods" name="woods" multiple values={['oak']} options={woods} removeLabel="Take out" addLabel="Add" emptyText="No wood has that name" />
```

## Props

It also takes the attributes of `<select>`, and `class`.

| Prop | Type | |
|---|---|---|
| `options` (required) | `ComboboxOption[]` | All of them, or with `src` only the chosen one and some to start with. |
| `value` | `string` |  |
| `multiple` | `boolean`, `false` by default | Several answers. Each one is seen in the field, and can be taken out. |
| `values` | `string[]` | With `multiple`: the ones that are chosen. |
| `removeLabel` | `string` | With `multiple`: what the button of each one does, such as "Take out". |
| `addLabel` | `string` | What is not in the list can be added, when it is chosen there. The word before it, such as "Add". What is written and not chosen is lost when the field is left. |
| `placeholder` | `string` |  |
| `emptyText` (required) | `string` | What the list says when nothing has those words. |
| `src` | `string` | An address of your own site that answers with the options. |
| `failText` | `string`, `emptyText` by default | With `src`: what the list says when it does not answer. |
| `invalidMessage` | `string` | What it says when it is required and nothing is chosen. |
| `loading` | `boolean`, `false` by default | Its value has not arrived. It keeps its size. Draw it again without this when it does. |
| `label` (required) | `string` | What it asks for. Always there. |
| `name` (required) | `string` | The name with which it is sent. It is also its id, unless `id` is given. |
| `id` | `string` | Only when the page has two controls with the same name. |
| `labelHidden` | `boolean` | Keeps the label only for screen readers. For a search beside its results. |
| `note` | `string` | A word at the end of the label, such as "Optional". |
| `hint` | `string` | What helps to answer. Not what the label already says. |
| `error` | `string` | An error found by the server. |

### ComboboxOption

| Prop | Type | |
|---|---|---|
| `value` (required) | `string` |  |
| `label` (required) | `string` |  |
| `hint` | `string` | A second line that tells apart two with the same name. It is searched too. |
| `disabled` | `boolean` |  |

## With a script

`form.elements.city` is the native list, with its value. With the keyboard, Enter and Tab take the first one that was found. Two with the same label need a `hint`.

With `src`, that address is asked with `?q=` and what was written, and it answers JSON: `[{ "value": "7", "label": "Nora Lindqvist", "hint": "nora@example.com" }]`. An address that ends in `.json` is a file with everything: it is asked once, without `?q=`, and searched in the page. Check in the server again that the value is one of them. With `multiple`, the form sends the name once for each one: `data.getAll('woods')`; what was added with `addLabel` arrives as it was written. It sends `input` and `change`, as a select does, and the text that is written sends nothing. To choose from a script, set the value of the select, or `option.selected` of each one with `multiple`, and send `change` from it. What is not in the list needs its `<option>` first.

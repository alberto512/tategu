# Task

One thing of a List to tick off: something to do, to buy or to pack.

It goes inside List.

- **Use it:** Inside List, when each one is saved as soon as it is ticked. It stays in its place, quieter: what was done is seen, and it can be undone.
- **Not for:** For the answers of a form use Checkbox or CheckboxGroup. To choose several and do something with them use Pick. For a setting use Switch.

```astro
---
import List from 'tategu/List.astro';
import Task from 'tategu/Task.astro';
---

<List label="To buy">
    <Task title="Oat milk" detail="Two" name="milk" checked />
    <Task title="Lentils" name="lentils"><span slot="end">1.90 €</span></Task>
</List>
```

## Props

It also takes the attributes of `<input>`, and `class`.

| Prop | Type | |
|---|---|---|
| `title` (required) | `string` |  |
| `detail` | `string` | A second line, quieter. It is cut in one line: what has to be read whole goes inside. |
| `name` (required) | `string` |  |

## Slots

- `default`: A text that is read whole, such as what a cook must not put in it.
- `end`: After the words: a figure or a date.
- `actions`: What can be pressed apart from it: a Menu, or an IconButton that goes to its page.

## With a script

It is a native checkbox: listen to `change` on the document, with `event.target.name` and `event.target.checked`. If it could not be saved, put `event.target.checked` back and say it with a toast. `data-*` are of the checkbox.

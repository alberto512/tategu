# Pick

Chooses one thing of a List or a Table, to do something with several at once.

Also known as: row checkbox.

- **Use it:** In the `start` of each Row, or in the first cell of each `<tr>`, always with a SelectionBar. Shift and a press choose all from the last one.
- **Not for:** For an answer in a form use Checkbox or CheckboxGroup.

```astro
---
import Pick from 'tategu/Pick.astro';
import Row from 'tategu/Row.astro';
---

<Row title="Oak side table" pressable><Pick slot="start" name="repairs" value="2041" label="Choose: Oak side table" /></Row>
```

## Props

It also takes the attributes of `<input>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` | What it chooses. Only read aloud. |
| `name` (required) | `string` |  |
| `value` (required) | `string` |  |

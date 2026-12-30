# Fields

The parts of a form: the space between its fields, and what is only asked with some answers.

Also known as: conditional fields, fieldset.

- **Use it:** Around the controls of a form or of one part of it. With `legend` when a form has several parts: two in a row have 2rem between them already. With `when` for what is only asked with some answers: the tax number, only for a company.
- **Not for:** For a row of buttons, or as a page layout. `when` is not for something that is only read, which goes in Tabs, nor for most of a form: that is several pages, with Steps.

```astro
---
import Field from 'tategu/Field.astro';
import Fields from 'tategu/Fields.astro';
import RadioGroup from 'tategu/RadioGroup.astro';
---

<Fields legend="Address"><Field label="Street" name="street" /><Field label="City" name="city" /></Fields>

<Fields>
    <RadioGroup label="Who pays" name="payer" value={payer} options={[{ value: 'person', label: 'A person' }, { value: 'company', label: 'A company' }]} />
    <Fields when="payer" is="company" shown={payer === 'company'}>
        <Field label="Tax number" name="tax" required invalidMessage="Write the tax number" />
    </Fields>
</Fields>
```

## Props

It also takes the attributes of `<fieldset>`, and `class`.

| Prop | Type | |
|---|---|---|
| `legend` | `string` | The title of this part of the form. |
| `columns` | `1 \| 2`, `1` by default | Two only when there is room, for short answers. |
| `when` | `string` | The `name` of the control that decides if they are asked, in the same form. It goes before them. |
| `is` | `string \| string[]` | Always with `when`: the answer with which they are asked, or several. A Checkbox or a Switch without `value` answers `on`. |
| `shown` | `boolean` | Always with `when`: if they are asked now, with the answer that the server has. |

## With a script

Nothing to write. What is hidden keeps what was written in it, is not sent, and does not stop the form. Without a script, the server draws the form again with `shown`.

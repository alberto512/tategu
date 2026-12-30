# TableGroup

A part of a Table, with its title: the rows of one month, or of one customer.

It goes inside Table.

- **Use it:** Inside a Table, with `slot="groups"`, when the rows are read by parts and the columns are the same in all. To order by a column orders each part.
- **Not for:** For parts with other columns use several Tables, each one with its heading. For only one part.

```astro
---
import Table from 'tategu/Table.astro';
import TableGroup from 'tategu/TableGroup.astro';
---

<Table label="Invoices" columns={[{ label: 'Number' }, { label: 'Total', align: 'end', sort: 'number' }]}>
    <TableGroup slot="groups" title="December" note="235 €" columns={2}>
        <tr><td>2026-118</td><td>140 €</td></tr>
        <tr><td>2026-119</td><td>95 €</td></tr>
    </TableGroup>
</Table>
```

## Props

It also takes the attributes of `<tbody>`, and `class`.

| Prop | Type | |
|---|---|---|
| `title` (required) | `string` |  |
| `note` | `string` | At the end and grey: how many there are, or what they add up to. |
| `columns` (required) | `number` | How many the Table has: the title is over all of them. |

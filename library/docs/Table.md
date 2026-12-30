# Table

Several things with the same facts, to compare them by columns.

- **Use it:** When columns are compared: prices, dates, quantities. Give the rows as `<tr>`, with a `<td>` for each column. What a `secondary` column says can go under the name while it is hidden, with the class `@xl:hidden`: the Table is a container. Figures go with `align: 'end'`, also when they are written: a Field with `labelHidden` in a cell, and the total with the script of the recipe "Figures that follow what is written". When all its columns fit, their names stay in sight while a long one is read.
- **Not for:** For things that are looked for by name use List, which reads better on a phone. For one thing use Facts. More than some 300 rows at once are slow to order on a phone: give them by pages, with Pagination.

```astro
---
import Table from 'tategu/Table.astro';
---

<Table label="Repairs" columns={[{ label: 'Piece', sort: 'text' }, { label: 'Due', sort: 'number' }, { label: 'Price', align: 'end', sort: 'number' }]}>
    <tr><td><a class="tg-press" href="/repairs/2041">Oak side table</a></td><td data-value="20270108">8 Jan</td><td data-value="140">140 €</td></tr>
</Table>
```

## Props

It also takes the attributes of `<div>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` | What it has, for screen readers. |
| `columns` (required) | `TableColumn[]` | Up to twelve. |
| `dense` | `boolean` | The rows are lower, for a long table that is read with a mouse. |

### TableColumn

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` |  |
| `align` | `'start' \| 'end'` | `end` for figures. |
| `sort` | `'text' \| 'number'` | It can be ordered by it, as words or as figures. A date is a figure, as `20270108`. |
| `sorted` | `'up' \| 'down'` | It is the one that orders the rows now. Say it also when they arrive in order: without it, the first press orders them the same way and nothing moves. |
| `href` | `string` | The address that orders by it, when the server does it. |
| `secondary` | `boolean` | It goes away when the table has less than 36rem: say it then under the first column, or in its page. |
| `labelHidden` | `boolean` | The label is only read aloud, as over a column of menus. |

## Slots

- `groups`: Several TableGroup instead of the rows, when they go by parts.
- `foot`: The totals, as `<tr>`.

## With a script

`sort` orders the rows in the page, by the `data-value` of each cell or by its text (`number` also reads "1.200,50 €", but a date needs its `data-value`), and sends `tg-sort` with `{ column, direction }`: `'up'` or `'down'`. To order in the server give each column its `href`, and say which one is `sorted`. A link or a button with the class `tg-press` makes all of its row pressable; while what it opens is seen, give it `aria-current="true"`, and its row stays marked. `removeRow(row)` from `tategu/scripts/list.ts` takes a `<tr>` out.

# FilterDates

A filter of a list by its days, from the first to the last one.

Also known as: date filter.

- **Use it:** Beside FilterMenu, over a List, a Table or a chart, when the days are free: what was sold between two days. It works inside Filters, inside a `<form method="get">`, or with a script. The person may give only one: from a day on, or until a day.
- **Not for:** In a form that saves something use DateRange. For periods with a name, such as "This month", use FilterMenu with `single`.

```astro
---
import FilterDates from 'tategu/FilterDates.astro';
---

<FilterDates id="when" label="Dates" from={{ label: 'From', name: 'from', value: '2027-01-08' }} to={{ label: 'To', name: 'to' }} locale="en-GB" clearLabel="Any day" orderMessage="The last day is before the first one" openLabel="Choose a day" previousLabel="Previous month" nextLabel="Next month" invalidMessage="Write a day, such as 8/1" />
```

## Props

| Prop | Type | |
|---|---|---|
| `id` (required) | `string` | Of what it opens, and not of its button. |
| `label` (required) | `string` | What it filters by, such as "Dates": the button says it until there is a day. |
| `locale` (required) | `string` | How days are read and written, such as `en-GB`. |
| `clearLabel` (required) | `string` | The button that takes the two days out. |
| `from` (required) | `RangeDay` |  |
| `to` (required) | `RangeDay` |  |
| `orderMessage` (required) | `string` | What it says when the second one is before the first. |
| `form` | `string` | The id of the form that they go with, when they are out of it. |
| `min` | `string` | The first day that can be chosen, as `2027-01-08`. |
| `max` | `string` | The last one. |
| `unavailable` | `string[]` | Days that cannot be chosen, such as the ones that are full, as `2027-01-08`. The calendar of a phone shows them, and then it is an error: look at it in the server too. |
| `openLabel` (required) | `string` | The name of the button that opens the calendar. |
| `previousLabel` (required) | `string` |  |
| `nextLabel` (required) | `string` |  |
| `invalidMessage` (required) | `string` | What it says when it is not a day, or not one that can be chosen. |
| `loading` | `boolean` | Its value has not arrived. It keeps its size. Draw it again without this when it does. |
| `size` | `'small' \| 'medium' \| 'large'` |  |

## With a script

The form gets two days, as `2027-01-08`, and each one sends its own `change`. The server has to look at both: what comes from an address may be anything.

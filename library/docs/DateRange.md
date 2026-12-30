# DateRange

From one day to another: two DatePicker that know about each other.

- **Use it:** For a stay or a holiday, in a form. The second one cannot be before the first.
- **Not for:** Over a list use FilterDates. For a period that has a name, such as "This month" or "Last year", use FilterMenu with `single`. For only one day use DatePicker.

```astro
---
import DateRange from 'tategu/DateRange.astro';
---

<DateRange label="Holiday" from={{ label: 'First day', name: 'from', value: '2027-01-08' }} to={{ label: 'Last day', name: 'to' }} orderMessage="The last day is before the first one" openLabel="Choose a day" previousLabel="Previous month" nextLabel="Next month" invalidMessage="Write a day, such as 8/1" />
```

## Props

| Prop | Type | |
|---|---|---|
| `from` (required) | `RangeDay` |  |
| `to` (required) | `RangeDay` |  |
| `orderMessage` (required) | `string` | What it says when the second one is before the first. |
| `required` | `boolean` | The two are needed. |
| `disabled` | `boolean` |  |
| `form` | `string` | The id of the form that they go with, when they are out of it. |
| `label` (required) | `string` | What it asks for. Always there. |
| `labelHidden` | `boolean` | Keeps the label only for screen readers. For a search beside its results. |
| `hint` | `string` | What helps to answer. Not what the label already says. |
| `error` | `string` | An error found by the server. |
| `min` | `string` | The first day that can be chosen, as `2027-01-08`. |
| `max` | `string` | The last one. |
| `unavailable` | `string[]` | Days that cannot be chosen, such as the ones that are full, as `2027-01-08`. The calendar of a phone shows them, and then it is an error: look at it in the server too. |
| `openLabel` (required) | `string` | The name of the button that opens the calendar. |
| `previousLabel` (required) | `string` |  |
| `nextLabel` (required) | `string` |  |
| `invalidMessage` (required) | `string` | What it says when it is not a day, or not one that can be chosen. |
| `locale` | `string` | How days are read and written, such as `en-GB`. Without it, the `lang` of the page. In `en` alone, the month goes first. |
| `loading` | `boolean` | Its value has not arrived. It keeps its size. Draw it again without this when it does. |

### RangeDay

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` |  |
| `name` (required) | `string` |  |
| `id` | `string` |  |
| `value` | `string` | Always as `2027-01-08`. |
| `error` | `string` |  |

## With a script

The form gets two days, as `2027-01-08`. Each one sends its own `change`.

# Calendar

A month with the plans of each day: appointments, deliveries, meals. On a phone, the days that have something, one under another.

Also known as: month view.

- **Use it:** For appointments, deliveries, meals, holidays: when the day matters more than the order. Put a PeriodNav over it to change the month.
- **Not for:** To choose a day in a form use DatePicker. For what has happened use Timeline. For a quantity for each day use Heatmap or BarChart.

```astro
---
import Calendar from 'tategu/Calendar.astro';
---

<Calendar id="deliveries" label="Deliveries" month="2026-12" locale="en-GB" events={[{ date: '2026-12-22', time: '10:30', label: 'Walnut dining chair', href: '/repairs/2038' }]} moreText="{n} more" emptyText="Nothing this month" />
```

## Props

It also takes the attributes of `<div>`, and `class`.

| Prop | Type | |
|---|---|---|
| `id` (required) | `string` |  |
| `label` (required) | `string` | What it has, for screen readers. |
| `month` (required) | `string` | As `2026-12`. |
| `events` (required) | `CalendarEvent[]` | The ones of a day, in the order in which they are given. |
| `locale` (required) | `string` | How the days are written, such as `en-GB`. |
| `today` | `string` | As `2026-12-27`. Without it, the day of the server in its own time zone, or in a static site the day of who looks at it. |
| `weekStart` | `0 \| 1 \| 6`, `1` by default | 1 is Monday, and 0 is Sunday. |
| `moreText` (required) | `string` | When they do not fit in their day: `{n}` is how many more there are. |
| `emptyText` (required) | `string` | What a phone says when the month has nothing. |
| `earlierText` | `string` | On a phone the list starts today, and a button with this text shows the days before it: "Earlier days". Without it, all of them are there. |
| `loading` | `boolean` | The events have not arrived. It has the same size. |

### CalendarEvent

| Prop | Type | |
|---|---|---|
| `date` (required) | `string` | As `2026-12-22`. |
| `to` | `string` | The last day, when it lasts several. |
| `time` | `string` | As it is read: `10:30`. |
| `label` (required) | `string` |  |
| `href` | `string` |  |
| `value` | `string` | It is a button, and this is what your script reads. |
| `current` | `boolean` | It is the one that is open, such as in a Panel. |
| `tone` | `'danger'` | Only for what is wrong, such as a day that has passed. |
| `toneLabel` | `string` | Always with `tone`: what is wrong, for who does not see the colour. "Late". |

## With a script

An event without `href` and with `value` is a button: listen to `click`, and read `event.target.closest('[data-value]').dataset.value`.

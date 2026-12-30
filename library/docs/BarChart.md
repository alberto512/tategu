# BarChart

Amounts side by side: of a few days, or of separate things in order.

- **Use it:** `columns` for moments, such as the days of a week. `rows` for things with names, in order, such as the customers with more repairs. Mark with `current` the one that matters, and the rest go grey.
- **Not for:** For a course with many moments use LineChart. For the parts of one whole use ShareBar. For one amount with an end use Meter.

```astro
---
import BarChart from 'tategu/BarChart.astro';
---

<BarChart label="Hours each day" items={[{ label: 'Mon', value: 6 }, { label: 'Tue', value: 7.5 }, { label: 'Wed', value: 4, current: true }]} format={(value) => `${value} h`} goal={{ value: 7, label: 'Goal: 7 h' }} emptyText="No hours this week" />
```

## Props

It also takes the attributes of `<div>`, and `class`.

| Prop | Type | |
|---|---|---|
| `items` (required) | `Bar[]` |  |
| `variant` | `'columns' \| 'rows'`, `'columns'` by default |  |
| `goal` | `{ value: number; label: string }` | With `columns`: a limit or an objective, with its name. |
| `label` (required) | `string` | What it shows, with its unit, such as "Repairs finished each month". Only read aloud: the title that is seen is the one of the Card, or a heading. |
| `format` | `(value: number) => string`, `(value) => value.toLocaleString(Astro.currentLocale ?? 'en')` by default | How a figure is written: `(value) => `${value} €``. Without it, in the language of `i18n` in the project's `astro.config`, or in English: `lang` is not read. |
| `size` | `'small' \| 'medium'` |  |
| `emptyText` (required) | `string` | What it says when there are no values. |
| `loading` | `boolean` | They have not arrived. It has the same size. |

### Bar

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` |  |
| `value` (required) | `number \| null` | `null` when there is none, which is not the same as zero. |
| `current` | `boolean` | The one that matters: today, or what the page is about. Without any, all of them have the accent. |

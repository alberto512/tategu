# LineChart

How something changes over time: one line, or up to three to compare them.

- **Use it:** For a measure with many moments, such as weeks or months, when its course matters more than each value. The first line has the accent; the others are what it is compared with, and are grey.
- **Not for:** With less than about seven moments, or to compare separate things, use BarChart. For the present value alone use Stat. For states and not figures, such as working and stopped, use StateLine. Never two measures with different units in one: make two.

```astro
---
import LineChart from 'tategu/LineChart.astro';
---

<LineChart label="Repairs finished each month" points={['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']} series={[{ label: 'This year', values: [11, 13, 12, 15, 14, 19, 22] }, { label: 'Last year', values: [9, 12, 10, 11, 15, 13, 16] }]} emptyText="Nothing was finished yet" />

<LineChart label="Water in the wood, in %" points={weeks} series={[{ label: 'This oak', values: water }]} band={{ label: 'Usual', low: usualLow, high: usualHigh }} axis="values" emptyText="Nobody has measured it" />

<LineChart label="Money each month" points={months} series={[{ label: 'Earned', values: earned }, { label: 'Spent', values: spent }]} between="Saved" marks={[{ at: 4, label: 'New saw' }]} emptyText="No month has been closed yet" />
```

## Props

It also takes the attributes of `<div>`, and `class`.

| Prop | Type | |
|---|---|---|
| `points` (required) | `string[]` | The name of each moment, already written as it is read. |
| `series` (required) | `ChartSeries[]` | One to three. |
| `goal` | `{ value: number; label: string }` | A limit or an objective, with its name. |
| `band` | `ChartBand` | From where to where is usual, or expected: a soft area behind the lines. |
| `between` | `string` | What the first line has over the second, such as "Saved" between what is earned and what is spent. The area between them is drawn, and the difference is said with this name. Only with two series. |
| `marks` | `{ at: number; label: string }[]`, `[]` by default | One to three moments that explain the line, each with a few words beside its point. `at` is its place in `points`, from 0. It may have no value: a stop, for example. |
| `axis` | `'zero' \| 'values'`, `'zero'` by default | `values` starts it near the lowest one, for what never is near zero, such as a weight. |
| `label` (required) | `string` | What it shows, with its unit, such as "Repairs finished each month". Only read aloud: the title that is seen is the one of the Card, or a heading. |
| `format` | `(value: number) => string`, `(value) => value.toLocaleString(Astro.currentLocale ?? 'en')` by default | How a figure is written: `(value) => `${value} €``. Without it, in the language of `i18n` in the project's `astro.config`, or in English: `lang` is not read. |
| `size` | `'small' \| 'medium'` |  |
| `emptyText` (required) | `string` | What it says when there are no values. |
| `loading` | `boolean` | They have not arrived. It has the same size. |

### ChartSeries

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` |  |
| `values` (required) | `(number \| null)[]` | One for each point. `null` where there is none: the line stops there. When only some days are measured, a thin line joins them. |

### ChartBand

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` | What it is, such as "Usual" or "Expected". |
| `low` (required) | `(number \| null)[]` | One for each point. `null` where there is none. |
| `high` (required) | `(number \| null)[]` |  |

## With a script

While it is `loading`, give it the same `series` with no values if there are several, so that the line of their names has its place. The server draws it. To show other dates use Filters over it, with a FilterMenu.

# Heatmap

When there is more and when less: days by hours, weeks by people.

- **Use it:** To find a pattern in many figures with two sides: up to about 24 columns and 12 rows. The more there is, the darker.
- **Not for:** To read exact figures use Table. For one line in time use LineChart or BarChart.

```astro
---
import Heatmap from 'tategu/Heatmap.astro';
---

<Heatmap label="Hours by day" columns={['8', '9', '10']} rows={[{ label: 'Monday', values: [2, 4, null] }]} format={(value) => `${value} h`} lessLabel="Less" moreLabel="More" />
```

## Props

It also takes the attributes of `<div>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` | What it measures, for screen readers. |
| `columns` (required) | `string[]` | Their names. When there are many, some are left out. |
| `rows` (required) | `HeatmapRow[]` |  |
| `format` | `(value: number) => string`, `(value: number) => value.toLocaleString(Astro.currentLocale ?? 'en')` by default | How a figure is written. Without it, in the language of `i18n` in the project's `astro.config`, or in English: `lang` is not read. |
| `max` | `number` | The figure that has all the colour. Without it, the largest. |
| `lessLabel` (required) | `string` | The words of the key: from this… |
| `moreLabel` (required) | `string` | …to this. |
| `loading` | `boolean` | The figures have not arrived. It has the same size. |

### HeatmapRow

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` |  |
| `values` (required) | `(number \| null)[]` | One for each column. `null` when there is nothing to say. |

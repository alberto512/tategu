# ShareBar

The parts of a whole, and how large each one is.

Also known as: stacked bar, pie.

- **Use it:** For two to five parts that add up to something: where the money goes, what fills a storage. The largest first. Put the small ones together in one.
- **Not for:** For amounts that do not add up use BarChart with `variant="rows"`. For one amount of a whole use Meter. When it matters at what time each one was, use StateLine.

```astro
---
import ShareBar from 'tategu/ShareBar.astro';
---

<ShareBar label="Money by account" parts={[{ label: 'Shares', value: 6200 }, { label: 'Bonds', value: 2400 }]} rest={{ label: 'Not invested', value: 900 }} format={(value) => `${value} €`} />
```

## Props

It also takes the attributes of `<div>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` | What it divides, for screen readers. |
| `parts` (required) | `SharePart[]` | Two to five, in the order in which they are drawn. |
| `rest` | `SharePart` | What is left, in grey: the free space, or what has no name. |
| `format` | `(value: number) => string`, `(value: number) => value.toLocaleString(Astro.currentLocale ?? 'en')` by default | How a figure is written. Without it, in the language of `i18n` in the project's `astro.config`, or in English: `lang` is not read. |
| `loading` | `boolean` | The figures have not arrived. It has the same size. |

### SharePart

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` |  |
| `value` (required) | `number` |  |

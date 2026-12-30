# Meter

How much there is of something that has an end.

Also known as: progress.

- **Use it:** For a budget, a goal, a storage or the progress of something that takes long. The words say the figure, and the bar only helps to see it.
- **Not for:** Without an end there is no bar: use Stat. To compare several, put one under another with the same `max`, or one in each row of a Table with `bare`.

```astro
---
import Meter from 'tategu/Meter.astro';
---

<Meter label="Protein" value={86} max={120} text="86 / 120 g" goal={{ value: 100, label: 'Recommended: 100 g' }} />

<Meter label="Sleep" value={7.5} max={12} text="7 h 30 min" zone={{ from: 7, to: 9, label: 'Between 7 and 9 h' }} />

<Meter label="Difficulty" value={3} max={5} text="3 of 5" pieces />
```

## Props

It also takes the attributes of `<div>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` |  |
| `value` (required) | `number` |  |
| `max` | `number`, `100` by default | The end. |
| `text` (required) | `string` | The figure as it is read, such as "86 / 120 g". |
| `tone` | `'neutral' \| 'ok' \| 'warning' \| 'danger'`, `'neutral'` by default | Only when it means something: `danger` when it has gone too far. |
| `shape` | `'bar' \| 'ring'`, `'bar'` by default | `ring` for one that a page or a Card is about. It is 9rem wide, and less when its place is: in a grid, a column of `minmax(0, 1fr)`. |
| `goal` | `{ value: number; label: string }` | A limit or an objective, with its name. Only in a `bar`. |
| `zone` | `{ from: number; to: number; label: string }` | From where to where is good, with its name, such as "Between 90 and 130 g". The value is then a point, and not a length. Only in a `bar`. |
| `pieces` | `boolean` | One piece for each unit of `max`, up to ten, for what is counted: 3 of 5. With 2.5 the third is half full. |
| `bare` | `boolean` | Only the bar: its words are already beside it, as in a Table. It still says them aloud. |
| `progress` | `boolean` | Something is being done, and this is how far it is. |

## With a script

`setMeter(meter, value, text)` from `tategu/scripts/meter.ts`, such as while something is uploaded.

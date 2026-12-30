# Sparkline

The course of something in the height of a line of text, without axis or figures.

- **Use it:** Beside a figure that is already written: in a Stat, a Row or a cell of a Table. It only says if it goes up, down or stays.
- **Not for:** When somebody has to read a value in it: use LineChart.

```astro
---
import Sparkline from 'tategu/Sparkline.astro';
---

<Sparkline label="Twelve weeks, going up" values={[4, 6, 5, 8, 7, 9, 12]} />
```

## Props

It also takes the attributes of `<span>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` | What is seen in it, for whoever does not see it. |
| `values` (required) | `(number \| null)[]` |  |

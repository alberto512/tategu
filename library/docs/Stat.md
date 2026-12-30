# Stat

A figure that matters: large, with its unit small and grey.

Also known as: metric, KPI.

- **Use it:** For the one that a page or a Card is about, or for two to four that are read together, side by side.
- **Not for:** For more than four, or for figures with the same weight as the rest: use Facts or Table. Never a figure that nobody would act on.

```astro
---
import Stat from 'tategu/Stat.astro';
---

<Stat label="Waiting to be paid" value="1,378" suffix="€" change="320 € less than in November" tone="ok" />
```

## Props

It also takes the attributes of `<div>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` |  |
| `value` (required) | `string \| number` | Already written as it is read, such as "1,378". |
| `suffix` | `string` | Small, after it: "€", "kg" or "/ 2,900 kcal". |
| `change` | `string` | One sentence that gives it a meaning: what it is compared with. |
| `tone` | `'neutral' \| 'ok' \| 'warning' \| 'danger'`, `'neutral'` by default | What the change means, which is not always the same as going up. |
| `href` | `string` | The change is a link to what has to be looked at. |
| `trend` | `'up' \| 'down'` | An arrow before the change. |
| `size` | `'medium' \| 'large'`, `'medium'` by default |  |
| `loading` | `boolean` | It has not arrived. It has the same size. |

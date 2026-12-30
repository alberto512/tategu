# Slider

An amount that is chosen by eye, between two ends, when the exact figure matters little.

- **Use it:** For a volume, a distance, the size of something that changes at the same time. What it is worth is always written.
- **Not for:** For an exact number use Field with `type="number"`. For a few units use QuantityField. For up to five options with a name use SegmentedControl.

```astro
---
import Slider from 'tategu/Slider.astro';
---

<Slider label="Distance" name="distance" value={25} min={5} max={100} step={5} suffix="km" />
```

## Props

It also takes the attributes of `<input>`, and `class`.

| Prop | Type | |
|---|---|---|
| `value` (required) | `number` |  |
| `min` | `number`, `0` by default |  |
| `max` | `number`, `100` by default |  |
| `step` | `number`, `1` by default |  |
| `suffix` | `string` | After the figure: "km", "%", "€". |
| `locale` | `string`, `Astro.currentLocale ?? 'en'` by default | How the figure is written, such as `en-GB`. Without it, the one of `i18n` in the project's `astro.config`, or English: `lang` is not read. |
| `loading` | `boolean`, `false` by default | Its value has not arrived. It keeps its size. |
| `label` (required) | `string` | What it asks for. Always there. |
| `name` (required) | `string` | The name with which it is sent. It is also its id, unless `id` is given. |
| `id` | `string` | Only when the page has two controls with the same name. |
| `labelHidden` | `boolean` | Keeps the label only for screen readers. For a search beside its results. |
| `hint` | `string` | What helps to answer. Not what the label already says. |
| `error` | `string` | An error found by the server. |

## With a script

It is a native range: it sends `input` while it moves and `change` at the end. After changing its value from a script, send `input` from it.

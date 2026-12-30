# Skeleton

The shape of something that has not arrived: some lines, a block or a circle.

It goes inside Loading.

- **Use it:** Inside Loading, with the same boxes and spaces as the real content, so that nothing moves when it arrives. Give it its size with classes, such as `w-32`.
- **Not for:** For titles, labels and buttons, which are already known. For the value of a control use its `loading`.

```astro
---
import Skeleton from 'tategu/Skeleton.astro';
---

<Skeleton lines={2} />
```

## Props

It also takes the attributes of `<span>`, and `class`.

| Prop | Type | |
|---|---|---|
| `shape` | `'text' \| 'block' \| 'circle'`, `'text'` by default | `text` is as high as the text around it. |
| `lines` | `number`, `1` by default | With `text`. The last one is shorter. |

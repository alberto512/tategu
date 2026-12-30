# Badge

A word about the state of something, or a small fact beside a title.

Also known as: chip, tag.

- **Use it:** Only for what is out of the ordinary: "Late", "Draft", "New". `neutral` is a quiet pill; the others are coloured words with an icon.
- **Not for:** On every row of a list: what is on all of them says nothing. For a message with a sentence use Notice.

```astro
---
import Badge from 'tategu/Badge.astro';
---

<Badge tone="danger">Late</Badge>
```

## Props

It also takes the attributes of `<span>`, and `class`.

| Prop | Type | |
|---|---|---|
| `tone` | `'neutral' \| 'ok' \| 'warning' \| 'danger'`, `'neutral'` by default |  |

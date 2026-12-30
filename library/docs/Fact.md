# Fact

One fact of a Facts: its name, and what is inside.

It goes inside Facts.

- **Use it:** Inside Facts, with a text, a Link, a Badge or a CopyButton. A telephone or a code in a page from right to left: `<bdi dir="ltr">+46 31 555 01 20</bdi>`.
- **Not for:** Outside Facts. For something that is not known, say it in words, such as "Not yet", and not with a dash.

```astro
---
import Badge from 'tategu/Badge.astro';
import Fact from 'tategu/Fact.astro';
---

<Fact label="Paid"><Badge tone="ok">On 22 December</Badge></Fact>
```

## Props

It also takes the attributes of `<div>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` |  |
| `total` | `boolean` | What the ones before add up to, in a Facts with `variant="sum"`. |

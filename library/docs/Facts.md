# Facts

What is known about one thing: the name of each fact, and the fact. Each one is a Fact.

Also known as: description list.

- **Use it:** In the page or the Panel of one thing that is read, not edited: its date, its price, who has it.
- **Not for:** For one figure that matters more than the rest use Stat. For several things of the same kind use List or Table.

```astro
---
import Fact from 'tategu/Fact.astro';
import Facts from 'tategu/Facts.astro';
import Link from 'tategu/Link.astro';
---

<Facts>
    <Fact label="Due">8 January 2027</Fact>
    <Fact label="Customer"><Link href="/customers/7">Nora Lindqvist</Link></Fact>
</Facts>

<Facts variant="sum">
    <Fact label="Wood">84 €</Fact>
    <Fact label="Work, 3 h">105 €</Fact>
    <Fact label="To pay" total>189 €</Fact>
</Facts>
```

## Props

It also takes the attributes of `<dl>`, and `class`.

| Prop | Type | |
|---|---|---|
| `variant` | `'plain' \| 'sum'` | `sum` for figures that are added: they end in one line, and the last Fact is their `total`. |
| `columns` | `1 \| 2`, `1` by default | Two only when there is room. |

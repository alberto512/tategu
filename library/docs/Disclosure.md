# Disclosure

Something that most people do not need, one press away.

Also known as: accordion.

- **Use it:** For details, advanced options or frequent questions: two or more in a row draw a line between them. With the same `name`, only one is open.
- **Not for:** For what everybody has to read. For parts of the same weight use Tabs. Inside a menu.

```astro
---
import Disclosure from 'tategu/Disclosure.astro';
---

<Disclosure label="How is it packed?">In felt, and in a wooden box made for it.</Disclosure>

<Disclosure label="Oak side table" detail="Nora Lindqvist, 3 h">
    <span slot="end">140 €</span>
    …
</Disclosure>
```

## Props

It also takes the attributes of `<details>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` | What it opens, always in sight. |
| `detail` | `string` | Under it and grey, to tell one from another. |
| `note` | `string` | At the end and grey: what is inside in a few words, such as the present value. |

## Slots

- `start`: Before the words: an Avatar, or an icon. Nothing that is pressed.
- `end`: After them: a figure, or a Badge. Nothing that is pressed.

# Kbd

The keys of a shortcut.

- **Use it:** At the end of a Button or in a text, for something that also has another way.
- **Not for:** For code or a file name: use `<code>`. On a phone it is not seen, because there are no keys.

```astro
---
import Kbd from 'tategu/Kbd.astro';
---

<Kbd keys={['mod', 'K']} />
```

## Props

It also takes the attributes of `<kbd>`, and `class`.

| Prop | Type | |
|---|---|---|
| `keys` (required) | `string[]` | One for each key. `mod` is ⌘ on a Mac and Ctrl elsewhere. |

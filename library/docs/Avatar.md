# Avatar

Who it is: a picture, or the first letters of the name.

- **Use it:** In a Row, a Menu or a header, beside the name.
- **Not for:** Alone in a list without the name: nobody knows people by two letters. For a picture that is content, use an image.

```astro
---
import Avatar from 'tategu/Avatar.astro';
---

<Avatar name="Nora Lindqvist" src="/people/nora.jpg" />
```

## Props

It also takes the attributes of `<span>`, and `class`.

| Prop | Type | |
|---|---|---|
| `name` (required) | `string` |  |
| `src` | `string` | Without it, or when it does not arrive, the first letters. |
| `size` | `'small' \| 'medium' \| 'large'`, `'medium'` by default |  |
| `shape` | `'circle' \| 'square'`, `'circle'` by default | `square` for a company, a place or a thing. |
| `alone` | `boolean` | The name is not written beside it: it is read aloud. |

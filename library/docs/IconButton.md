# IconButton

A button with only an icon, for actions that everybody knows by it: close, more, search.

- **Use it:** Where there is no room for words. Its label is read aloud, and shown on hover and focus.
- **Not for:** For the main action of a view, or an icon that needs explaining: use Button with words.

```astro
---
import Printer from '@lucide/astro/icons/printer';
import ShoppingBag from '@lucide/astro/icons/shopping-bag';
import IconButton from 'tategu/IconButton.astro';
---

<IconButton label="Print"><Printer /></IconButton>

<IconButton label="Basket, 2 pieces" count={2} href="/basket"><ShoppingBag /></IconButton>
```

## Props

It also takes the attributes of `<button>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` | What it does. Required: nobody else can say it. |
| `count` | `number` | How many wait behind it: messages, what is in a basket. Nothing when it is 0. Say it in the `label` too. |
| `tooltip` | `boolean`, `true` by default | `false` when the label is already written beside it. |
| `variant` | `'primary' \| 'secondary' \| 'ghost'`, `'ghost'` by default | How much it stands out. |
| `tone` | `'neutral' \| 'danger'` | `danger` for what destroys something. |
| `size` | `'small' \| 'medium' \| 'large'` |  |
| `href` | `string` | Goes to a page: it is drawn as a link. |
| `download` | `string \| boolean` | With `href`: it is downloaded, with this name if there is one. |
| `target` | `string` | With `href`: where it opens, such as `_blank`. |
| `rel` | `string` | With `href`, such as `nofollow`. |
| `hreflang` | `string` | With `href`: the language of that page. |
| `state` | `'busy' \| 'done'` | The state it starts with. |

## With a script

The count is its `data-count`: `button.dataset.count = '3'`, and nothing with `''`. Change its `aria-label` too, that is what is heard.

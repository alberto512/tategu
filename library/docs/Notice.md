# Notice

A message that stays in the page: something to know, or that went wrong.

Also known as: callout, alert, banner.

- **Use it:** Beside what it talks about. Say what happened and what can be done, with an action if there is one.
- **Not for:** For the result of an action use Toast. For the error of one field use its `error`. For one word use Badge.

```astro
---
import Button from 'tategu/Button.astro';
import Notice from 'tategu/Notice.astro';
---

<Notice tone="danger" title="The receipt was not sent">The address does not exist.<Button slot="actions" size="small">Change the address</Button></Notice>
```

## Props

It also takes the attributes of `<div>`, and `class`.

| Prop | Type | |
|---|---|---|
| `tone` | `'neutral' \| 'ok' \| 'warning' \| 'danger'`, `'neutral'` by default |  |
| `title` | `string` | The message in a few words. What is inside explains it. |

## Slots

- `actions`: Buttons, small ones.

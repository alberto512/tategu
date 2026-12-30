# CopyButton

Copies something, and says that it did.

- **Use it:** Beside a number, an address or a code that is used in another place.
- **Not for:** For a link to share on a phone. For a text that is easy to select.

```astro
---
import CopyButton from 'tategu/CopyButton.astro';
---

<CopyButton value="REP-2041" label="Copy the number" doneLabel="Copied" failText="It was not copied" />
```

## Props

It also takes the attributes of `<button>`, and `class`.

| Prop | Type | |
|---|---|---|
| `value` (required) | `string` | What is copied. |
| `label` (required) | `string` | What the button says, such as "Copy the number". |
| `doneLabel` (required) | `string` | What it says for a moment afterwards, such as "Copied". |
| `failText` (required) | `string` | What it says beside it when the browser does not let it, such as "It was not copied". |
| `iconOnly` | `boolean`, `false` by default | Only the icon, with the label as its name. |
| `variant` | `'primary' \| 'secondary' \| 'ghost'` | How much it stands out. |
| `size` | `'small' \| 'medium' \| 'large'` |  |

## With a script

What it copies is `data-tg-copy`: `button.dataset.tgCopy = text` when it changes.

To copy from somewhere else, such as a Menu: `await copyText(text)` from `tategu/scripts/copy.ts`. It is `false` when the browser did not let it.

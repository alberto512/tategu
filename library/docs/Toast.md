# Toast

Says what is not seen, or gives back what was deleted. It goes away alone.

Also known as: snackbar.

- **Use it:** Put it once in the layout, at the end of the body. Then call `toast()` from a script, or give it `first` after a page that saved something: that one has no action.
- **Not for:** For what is already seen: a line of a form that goes away, a name that changes, a switch. For the error of a field use its `error`. For what has to stay in the page use Notice.

```astro
---
import Toast from 'tategu/Toast.astro';
---

<Toast label="Messages" closeLabel="Close" first={saved ? { text: 'Repair saved' } : undefined} />
```

## Props

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` | The name of the place where they appear, for screen readers, such as "Messages". |
| `closeLabel` (required) | `string` |  |
| `first` | `{ text: string; detail?: string; tone?: 'neutral' \| 'ok' \| 'danger' }` | One that is there when the page arrives. |

## With a script

`toast({ text: 'Repair deleted', action: { label: 'Undo', run: () => restore() } })` from `tategu/scripts/toast.ts`. It also takes `detail`, a second line, and `returnTo`, what gets the focus afterwards when the button that was pressed is gone. It returns the function that closes it.

It stays 5 seconds, 10 with an action, 30 for whoever uses the keyboard, and with `tone: 'danger'` until it is closed. It waits while it has the pointer or the focus, and with `<ClientRouter />` it goes on in the next page.

Its words are twice in the page for a moment, once for screen readers: a test looks for them inside `.tg-toast`.

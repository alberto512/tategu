# ConfirmDialog

Asks before something that cannot be brought back.

Also known as: alert dialog.

- **Use it:** Only when there is no way back. Its title is the question with its object, and its button says what it does: "Delete the workshop", never "OK".
- **Not for:** For what can be undone, do it at once and offer to undo it with Toast. It may be opened from a Panel, never from a Dialog.

```astro
---
import Button from 'tategu/Button.astro';
import ConfirmDialog from 'tategu/ConfirmDialog.astro';
---

<form id="delete-form" method="post" action="/workshop/delete"></form>
<Button tone="danger" commandfor="delete" command="show-modal">Delete the workshop</Button>
<ConfirmDialog id="delete" title="Delete the workshop?" confirmLabel="Delete the workshop" cancelLabel="Keep it" tone="danger" form="delete-form">Its 214 repairs are deleted too.</ConfirmDialog>
```

## Props

It also takes the attributes of `<dialog>`, and `class`.

| Prop | Type | |
|---|---|---|
| `confirmLabel` (required) | `string` | What the button does, with its verb. |
| `cancelLabel` (required) | `string` |  |
| `tone` | `'neutral' \| 'danger'`, `'neutral'` by default |  |
| `form` | `string` | The id of the form that it sends. |
| `busyLabel` | `string` | What the button says while it works, such as "Deleting". Without `form`, your script says when. |
| `id` (required) | `string` |  |
| `title` (required) | `string` |  |

## With a script

With `form` it sends that form, and is busy alone while the page goes. That form has to be valid already: its errors would be behind the dialog. If your script sends it instead, close the dialog too.

Without `form` it sends `tg-confirm` and closes. To stay open while you work: `event.preventDefault()`, `setButtonState(event.target.querySelector('[data-tg-confirm]'), 'busy')` from `tategu/scripts/button.ts`, and then `closeDialog(event.target, returnTo)` from `tategu/scripts/dialog.ts`. `returnTo` is what gets the focus when the button that opened it is gone too.

One for all the rows: put the name in its title before it opens, `document.getElementById('delete-title').textContent = …`. That is its `id` with `-title`.

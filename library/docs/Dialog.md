# Dialog

Something short that has to be finished, or left, before going on with the page.

Also known as: modal.

- **Use it:** For a small task that needs all the attention: a payment, an invitation, a few fields.
- **Not for:** To see or edit one item of a list use Panel. For a yes or a no use ConfirmDialog. Never open one from another, nor from a Panel.

```astro
---
import Button from 'tategu/Button.astro';
import Dialog from 'tategu/Dialog.astro';
import Field from 'tategu/Field.astro';
---

<Button commandfor="invite" command="show-modal">Invite</Button>
<Dialog id="invite" title="Invite somebody" closeLabel="Close">
    <form id="invite-form" method="post"><Field label="Email" name="email" type="email" required autofocus /></form>
    <Button slot="actions" variant="primary" type="submit" form="invite-form" busyLabel="Sending">Send invite</Button>
</Dialog>
```

## Props

It also takes the attributes of `<dialog>`, and `class`.

| Prop | Type | |
|---|---|---|
| `size` | `'medium' \| 'large'`, `'medium'` by default | `large` for a table or two columns. |
| `id` (required) | `string` |  |
| `title` (required) | `string` |  |
| `detail` | `string` | One line under the title. |
| `closeLabel` (required) | `string` | The name of the button that closes it, such as "Close". |
| `unsaved` | `{ question: string; keep: string; discard: string }` | What it asks, in its own foot, when it is closed with something typed and not saved. |
| `open` | `boolean` | It starts open: when its address is the one of the page, or when the server refused what was sent and draws the page again. Then it goes to its first error. |

## Slots

- `actions`: Its foot, always in sight.

## With a script

With something to fill in, give it `unsaved`: without it, Escape and the cross lose what was typed and do not ask.

`openDialog(dialog, opener)`, `requestClose(dialog)`, which asks about what was not saved, and `closeDialog(dialog, returnTo)`, which does not, from `tategu/scripts/dialog.ts`. When your script has sent the form, close it and then call `form.reset()`, or it opens again with what was typed. `tg-close` is sent before a person closes it, and can be prevented; `closeDialog` does not send it. For what has to be done always, listen to `close` of the `<dialog>`, with `true` as the third argument.

# Panel

The detail of something from the page, beside it. The page stays in use when there is room for both; on a phone it comes from below.

Also known as: drawer, sheet.

- **Use it:** To see or edit one item of a list, or to create one, without leaving the list.
- **Not for:** For a short question use ConfirmDialog. For something that has to be finished before going on, use Dialog.

```astro
---
import Button from 'tategu/Button.astro';
import Fields from 'tategu/Fields.astro';
import Panel from 'tategu/Panel.astro';
---

<Button commandfor="repair" command="show-modal">Open</Button>
<Panel id="repair" title="Oak side table" closeLabel="Close" unsaved={{ question: 'Leave without saving?', keep: 'Keep editing', discard: 'Discard' }}>
    <form id="repair-form" method="post"><Fields>…</Fields></form>
    <Button slot="actions" variant="primary" type="submit" form="repair-form">Save repair</Button>
</Panel>
```

## Props

It also takes the attributes of `<dialog>`, and `class`.

| Prop | Type | |
|---|---|---|
| `id` (required) | `string` |  |
| `title` (required) | `string` |  |
| `detail` | `string` | One line under the title. |
| `closeLabel` (required) | `string` | The name of the button that closes it, such as "Close". |
| `unsaved` | `{ question: string; keep: string; discard: string }` | What it asks, in its own foot, when it is closed with something typed and not saved. |
| `open` | `boolean` | It starts open: when its address is the one of the page, or when the server refused what was sent and draws the page again. Then it goes to its first error. |

## Slots

- `menu`: Beside the button that closes it: a Menu with an icon.
- `actions`: Its foot, always in sight.

## With a script

`openDialog(dialog, opener)` opens it, and is `false` when another panel has to be saved first. `requestClose(dialog)` closes it as its button does: it asks about what was not saved, and is `false` if it stays. `closeDialog(dialog)` closes it without asking. `isChanged(form)` and `markSaved(form)` are for what was not saved. All from `tategu/scripts/dialog.ts`. `tg-close` is sent before a person closes it, and can be prevented; `closeDialog` does not send it. For what has to be done always, listen to `close` of the `<dialog>`, with `true` as the third argument.

One panel for all the rows of a list: when one is pressed, `requestClose(panel)` if it is open, and go on only if it is `true`; then `fillForm(form, { piece: 'Oak side table' })` from `tategu/scripts/form.ts`, change its title in `document.getElementById('repair-title')` (its id and `-title`), and `openDialog(panel, row)`.

To leave room for it, give the class `tg-beside` to what is under it: it moves aside when the panel is open and there is room. AppShell does it already. What is beside it has less room and the window is the same: there use `@container` and `@lg:`, and not `lg:`. The width is `--tg-panel-width`. If you call `history.replaceState`, give it `history.state`, because the Back button uses it.

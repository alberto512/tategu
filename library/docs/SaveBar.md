# SaveBar

The end of a long form that edits: it saves it, and is in sight while something is not saved.

- **Use it:** Last inside the form of a page: settings, an editor, a profile. While there are changes it floats at the bottom, says so, and offers to go back to what was saved. Leaving the page asks first.
- **Not for:** To create or to send something new: there a Button with `variant="primary"` ends the form, strong from the start. In a Dialog or a Panel: they have their own `actions`. For a setting that is saved alone use Switch.

```astro
---
import Fields from 'tategu/Fields.astro';
import SaveBar from 'tategu/SaveBar.astro';
---

<form method="post"><Fields>…</Fields><SaveBar text="Not saved" saveLabel="Save changes" busyLabel="Saving" doneLabel="Saved" discardLabel="Discard" /></form>
```

## Props

It also takes the attributes of `<div>`, and `class`.

| Prop | Type | |
|---|---|---|
| `text` (required) | `string` | What it says while there are changes, such as "Not saved". |
| `saveLabel` (required) | `string` |  |
| `busyLabel` | `string` |  |
| `doneLabel` | `string` |  |
| `discardLabel` (required) | `string` | The button that goes back to what was saved, such as "Discard". |
| `changed` | `boolean` | What is drawn was not saved, because the server refused it. Then there is nothing to go back to, and the button of `discardLabel` is not drawn. |
| `disabled` | `boolean` | It cannot be saved yet, such as while its values arrive. |

## With a script

A form that is really sent needs nothing else. When a script sends it: `setButtonState(event.submitter, 'busy')`, and at the end `markSaved(form, sent)`, with the `FormData` that was sent, from `tategu/scripts/dialog.ts`, that puts the bar in its place.

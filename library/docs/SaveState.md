# SaveState

What happens with something that saves itself: saving, saved, waiting for a connection, or failed.

Also known as: autosave, sync status.

- **Use it:** Once in an editor that has no button to save, near its title or in an ActionBar. Always in sight: it is what lets a person close the page without fear.
- **Not for:** With a button that saves use SaveBar. For one setting that changes alone nothing is said when it goes well, and a toast when it does not.

```astro
---
import SaveState from 'tategu/SaveState.astro';
---

<SaveState id="state" savingText="Saving" savedText="Saved" waitingText="Saved in this phone, until there is a connection" failedText="It was not saved" retryLabel="Try again" />
```

## Props

It also takes the attributes of `<div>`, and `class`.

| Prop | Type | |
|---|---|---|
| `savingText` (required) | `string` |  |
| `savedText` (required) | `string` |  |
| `waitingText` | `string`, `''` by default | It is kept in this device, and is sent later. Without it, use `failed` when there is no connection. |
| `failedText` (required) | `string` |  |
| `retryLabel` (required) | `string` | The button that is beside `failedText`, such as "Try again". |
| `state` | `'saved' \| 'saving' \| 'waiting' \| 'failed'`, `'saved'` by default |  |

## With a script

`setSaveState(element, 'saving')` from `tategu/scripts/saving.ts`: `saved`, `saving`, `waiting` or `failed`. What takes less than half a second is not shown, or it would blink with each word. `waiting` and `failed` are read aloud, and that it is right again. Its button sends `tg-retry`. The recipe "Something that saves itself" does the rest.

# FileButton

Chooses a file and sends it at once, with one press.

- **Use it:** To import a list, or to change a portrait or a price list: the file is all there is to say. In its own form, with `enctype="multipart/form-data"`. What was wrong is said under it.
- **Not for:** When something else goes with the files, or they are looked at before they are sent, use FileUpload.

```astro
---
import FileButton from 'tategu/FileButton.astro';
---

<form method="post" action="/prices/import" enctype="multipart/form-data">
    <FileButton label="Import prices" name="prices" busyLabel="Importing" accept=".csv" typeMessage="it is not a CSV file" maxSize={5} sizeMessage="it is more than 5 MB" />
</form>
```

## Props

It also takes the attributes of `<div>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` | What it does, such as "Import prices". |
| `name` (required) | `string` | The name with which the file is sent. It is also its id, unless `id` is given. |
| `id` | `string` |  |
| `busyLabel` (required) | `string` | What the button says while it is sent, such as "Importing". |
| `accept` | `string` | Which files, such as `.csv` or `image/*`. |
| `typeMessage` | `string` | Needed with `accept`. What it says of a file that is not of those: its name and a colon go before. |
| `maxSize` | `number` | The most that each one weighs, in MB. |
| `sizeMessage` | `string` | Needed with `maxSize`. What it says of a file that weighs more: its name and a colon go before. |
| `multiple` | `boolean` | Several at once. |
| `error` | `string` | What the server said of the last one. |
| `variant` | `'primary' \| 'secondary' \| 'ghost'` |  |
| `size` | `'small' \| 'medium' \| 'large'` |  |
| `disabled` | `boolean` |  |

## Slots

- `icon`: Instead of the arrow.

## With a script

It sends its form, so listen to `submit` if a script takes it, and end with `setButtonState(event.submitter, 'idle')`. Without scripts the file is chosen first, and the button sends it. Check its type and size again in the server, and give what it says in `error`.

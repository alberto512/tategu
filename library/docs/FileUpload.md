# FileUpload

Files to send with a form: chosen, or dropped on it. They are seen with their name and size, and can be taken out.

Also known as: dropzone.

- **Use it:** For photographs and documents. Say in `hint` which ones and how big: that is what people ask themselves.
- **Not for:** To see how much of it has been sent put a Meter with `progress` under it, with your own request. For an image that is seen at once, such as a portrait: that is of your project.

```astro
---
import FileUpload from 'tategu/FileUpload.astro';
---

<FileUpload label="Photographs" name="photos" multiple accept="image/*" maxSize={10} hint="Up to 10 MB each" chooseLabel="Choose photographs" dropText="or drop them here" removeLabel="Take out" typeMessage="it is not a photograph" sizeMessage="it is more than 10 MB" />
```

## Props

It also takes the attributes of `<input>`, and `class`.

| Prop | Type | |
|---|---|---|
| `chooseLabel` (required) | `string` | What the button says, such as "Choose photographs". |
| `dropText` (required) | `string` | What goes after it, such as "or drop them here". Not seen with a finger. |
| `removeLabel` (required) | `string` | The button that takes one out. The name of the file goes after it. |
| `maxSize` | `number` | The most that each one weighs, in MB. |
| `sizeMessage` | `string` | Needed with `maxSize`. What it says of a file that weighs more: its name and a colon go before. |
| `typeMessage` | `string` | Needed with `accept`. What it says of a file that is not of those: its name and a colon go before. |
| `invalidMessage` | `string` | What it says when it is required and there is none. |
| `loading` | `boolean`, `false` by default | Its value has not arrived. It keeps its size. Draw it again without this when it does. |
| `label` (required) | `string` | What it asks for. Always there. |
| `name` (required) | `string` | The name with which it is sent. It is also its id, unless `id` is given. |
| `id` | `string` | Only when the page has two controls with the same name. |
| `labelHidden` | `boolean` | Keeps the label only for screen readers. For a search beside its results. |
| `note` | `string` | A word at the end of the label, such as "Optional". |
| `hint` | `string` | What helps to answer. Not what the label already says. |
| `error` | `string` | An error found by the server. |

## With a script

They stay in the native input, so the form sends them with `enctype="multipart/form-data"`. Check their type and size again in the server. `setFiles(input, files)` from `tategu/scripts/upload.ts` changes them from a script: a `change` of yours would add to the ones that there are.

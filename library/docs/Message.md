# Message

What somebody wrote, with who and when.

It goes inside Messages.

- **Use it:** Inside Messages. With `own`, what the person who looks at it wrote is at the end and on a soft ground: only in a conversation, never in comments, where all are the same.
- **Not for:** Outside Messages. For something of the application, use Notice.

```astro
---
import Avatar from 'tategu/Avatar.astro';
import Message from 'tategu/Message.astro';
---

<Message name="Nora Lindqvist" time="10:42" datetime="2027-01-11T10:42">
    <Avatar slot="start" name="Nora Lindqvist" size="small" />
    Then keep the old varnish. I bring it on Monday.
</Message>
```

## Props

It also takes the attributes of `<li>`, and `class`.

| Prop | Type | |
|---|---|---|
| `name` (required) | `string` | Who wrote it. With `own` it is only read aloud: "You". |
| `nameHidden` | `boolean` | Its name is only read aloud: between two people, the side already says who it is. |
| `time` | `string` | When, as it is said: "10:42". |
| `datetime` | `string` | The same for a machine: `2027-01-11T10:42`. |
| `own` | `boolean` | The person who looks at it wrote it. |
| `continued` | `boolean` | The same person as the one before, a moment later: its name is not said again. |
| `sending` | `boolean` | It is on its way: quieter until it arrives. |
| `error` | `string` | It could not be sent, and why. |

## Slots

- `default`: What it says. For what a person wrote with new lines, `<p class="whitespace-pre-line">{text}</p>`; for Markdown, `<Prose size="small">`; pictures and files go here too.
- `start`: Before it: the Avatar of who writes. With more than two people.
- `actions`: Under it: what can be done with it, such as a CopyButton, or "Send again" beside an `error`.

## With a script

To send one without loading the page, draw it empty in a `<template>`: `delete one.dataset.sending` when it has arrived.

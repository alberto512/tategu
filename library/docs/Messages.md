# Messages

What people write to each other, from the first to the last.

Also known as: chat, comments, thread.

- **Use it:** Around several Message. As high as its place: in a page as high as the window (`tg-fill` of AppShell) or with a height of yours, only the messages move, it starts at the last one, and it stays there when another one arrives, unless the person went up to read. Without a height it is as long as they are, as in comments.
- **Not for:** For what happened to one thing use Timeline. For messages of the application use Toast or Notice.

```astro
---
import ArrowUp from '@lucide/astro/icons/arrow-up';
import Field from 'tategu/Field.astro';
import IconButton from 'tategu/IconButton.astro';
import Message from 'tategu/Message.astro';
import Messages from 'tategu/Messages.astro';
---

<Messages label="Conversation with Nora" endLabel="Go to the last one">
    {messages.map((one) => <Message name={one.name} time={one.time} own={one.isMine}>{one.text}</Message>)}
</Messages>
<form class="pt-3" method="post" data-tg-write>
    <Field name="message" label="Message to Nora" labelHidden multiline rows={1} placeholder="Write to Nora">
        <IconButton slot="end" type="submit" variant="primary" label="Send"><ArrowUp /></IconButton>
    </Field>
</form>
```

## Props

It also takes the attributes of `<div>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` | What they are, for screen readers. |
| `endLabel` (required) | `string` | The button that goes back to the last one, seen when it is far: "Go to the last one". |
| `emptyText` | `string` | What it says while there are none, such as "Nobody has written yet". Draw it also then: a first one goes in it, and it is Messages that sends with Enter. |

## Slots

- `default`: The Message of each one. An `<li>` of yours with a few words, such as a day, goes in the middle and quiet.

## With a script

To add one, `append` it to `root.querySelector('ol')`: it is read aloud, and it comes into sight. Draw an empty one inside a `<template>`, and put the words with `textContent`. While a text arrives little by little, `ariaBusy = 'true'` in its `<li>`, or each piece is read: the recipe "An assistant". The older ones go before with `prepend`, and what is being read does not move.

`data-tg-write` in the form: Enter sends it, and Shift and Enter write a new line. On a phone Enter is a new line. When it is empty Enter does nothing, and the button does send: your server decides, because it may be only a photograph.

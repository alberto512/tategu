# Tooltip

A few words about something that is already understood without them. They are seen with the pointer or the keyboard, never with a finger.

- **Use it:** For what a short label leaves out, such as a shortcut or a complete date. Around one thing that can have the focus.
- **Not for:** For an icon alone use IconButton, which has its own. For what everybody has to read, write it in the page. Nor to say why a button is disabled: the keyboard does not get to it.

```astro
---
import Button from 'tategu/Button.astro';
import Tooltip from 'tategu/Tooltip.astro';
---

<Tooltip text="Friday, 8 January 2027"><Button variant="ghost">8 Jan</Button></Tooltip>
```

## Props

| Prop | Type | |
|---|---|---|
| `text` (required) | `string` | A few words, without a link or a button. |

# Steps

How far a task of several pages has gone, and what is left.

Also known as: stepper.

- **Use it:** Over a form of three to five pages, each one with its address. The ones that are done can be links.
- **Not for:** For less than three. For what is done away from the page use Instructions. For something that is done in any order use Tabs, or a List with what is missing.

```astro
---
import Steps from 'tategu/Steps.astro';
---

<Steps label="Your request" current={2} items={[{ label: 'The piece', href: '/request/piece' }, { label: 'Photographs' }, { label: 'Your details' }]} doneLabel="Done" />
```

## Props

It also takes the attributes of `<nav>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` | What it is about, for screen readers. |
| `items` (required) | `{ label: string; href?: string }[]` |  |
| `current` (required) | `number` | The one that is being done, from 1. With one more than there are, all of them are done. |
| `doneLabel` (required) | `string` | What is read on the ones that are done. |

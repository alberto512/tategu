# Instructions

What somebody has to do, one thing after another, with its numbers.

Also known as: numbered list.

- **Use it:** For what is done away from this page, or in an order that matters: how to connect something, a recipe, what comes next. Each `<li>` is yours: a sentence, or an `<h3>` with a `<p>`, a Field or a Button under it.
- **Not for:** For the pages of a form use Steps. For what has happened, with its dates, use Timeline. For things to tick off use List with Task. Inside a long text, Prose already draws it.

```astro
---
import CodeBlock from 'tategu/CodeBlock.astro';
import Instructions from 'tategu/Instructions.astro';
---

<Instructions label="How to connect it">
    <li>Open the settings of the other application.</li>
    <li><h3>Paste this address</h3><CodeBlock code="https://example.com/in" copyLabel="Copy the address" doneLabel="Copied" failText="It was not copied" /></li>
</Instructions>
```

## Props

It also takes the attributes of `<ol>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` | `string` | What they are for, for screen readers. Without it, the title before it has to say it. |

## Slots

- `default`: Its `<li>`, in their order.

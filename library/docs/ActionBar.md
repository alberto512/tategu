# ActionBar

What a page ends in, always at hand: a figure or a few words, and what is done with it.

Also known as: sticky footer, checkout bar, call to action.

- **Use it:** Last in a page that is one task: the total of an order and "Pay", an estimate and "Accept". It stays at the foot of the window while the page is longer, and rests at the end of the page. As wide as what it is inside of. One or two actions.
- **Not for:** For a form that saves its changes use SaveBar, and for several things that were chosen SelectionBar. In a Dialog or a Panel use their `actions`. In a page that is only read, put the button where it is needed.

```astro
---
import ActionBar from 'tategu/ActionBar.astro';
import Button from 'tategu/Button.astro';
---

<ActionBar value="184.00 €" label="Total, with delivery"><Button variant="primary" href="/checkout">Go to pay</Button></ActionBar>
```

## Props

It also takes the attributes of `<div>`, and `class`.

| Prop | Type | |
|---|---|---|
| `value` | `string` | What leads: a total, a name, how many there are. |
| `label` | `string` | What it is, smaller and under it. |

## Slots

- `default`: The actions: the main one last.
- `label`: In place of `label`, for what changes: a SaveState.

## With a script

In a part that `refreshParts` draws again, give that part `class="contents"`: the bar only stays in sight as far as what it is inside of goes.

To change the figure: `bar.querySelector('[data-tg-value]').textContent = total`. It is not read aloud each time: say it with a toast when it matters.

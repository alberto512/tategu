# LogLine

One line of a Log.

It goes inside Log.

- **Use it:** Inside Log. With `href`, for what is long: here it is one line, and what it opens says all of it. Without it, its words are whole.
- **Not for:** For what has happened to one thing use Timeline.

```astro
---
import LogLine from 'tategu/LogLine.astro';
---

<LogLine time="10:42:07" level="Error" tone="danger" source="payments" href="/logs/7">The card was not accepted</LogLine>
```

## Props

It also takes the attributes of `<li>`, and `class`.

| Prop | Type | |
|---|---|---|
| `time` (required) | `string` | As it is read, and all of the same length: "10:42:07". |
| `datetime` | `string` | For machines, as `2027-01-08T10:42:07Z`. |
| `level` | `string` | A word: "Error", "Info". |
| `tone` | `'warning' \| 'danger'` | Only for what is out of the ordinary, and always with its `level`. |
| `source` | `string` | Who says it: a service, a machine, a person. |
| `href` | `string` | What it opens: the complete line. |
| `current` | `boolean` | It is the one that is open. |

## Slots

- `default`: Its words. What was searched goes in `<mark>`.

## With a script

`class`, `id` and `data-*` are of the `<li>`. To mark the open one: `li.querySelector('a').ariaCurrent = 'true'`.

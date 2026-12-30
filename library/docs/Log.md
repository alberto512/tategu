# Log

Lines that keep arriving, such as what an application or a machine says.

Also known as: console, terminal output.

- **Use it:** Around several LogLine, the newest at the end. Give it a height, or put it in a page as high as the window (`tg-fill` of AppShell): it follows the last line, stops when the person goes up to read, and says how many arrived meanwhile.
- **Not for:** For what people write use Messages. For what is searched, ordered and compared use Table. For what happened to one thing use Timeline.

```astro
---
import Log from 'tategu/Log.astro';
import LogLine from 'tategu/LogLine.astro';
---

<Log label="Lines of the shop" endLabel="Go to the last line" newLabel="New lines: {n}" max={2000} class="h-96">
    {lines.map((one) => <LogLine time={one.time} level={one.level} source={one.service} href={`/logs/${one.id}`}>{one.text}</LogLine>)}
</Log>

<Log label="What the last copy said" endLabel="Go to the last line" newLabel="New lines: {n}" copyLabel="Copy this line" doneLabel="Copied" failText="It was not copied" class="max-h-80">…</Log>
```

## Props

It also takes the attributes of `<div>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` | What they are, for screen readers. |
| `endLabel` (required) | `string` | The way back to the last one, when it is far. |
| `newLabel` (required) | `string` | What it says instead when some have arrived meanwhile: `{n}` is how many. |
| `max` | `number` | The oldest ones go when there are more, or a page that is open all day grows without end. |
| `emptyText` | `string` | What it says while there are none. |
| `copyLabel` | `string` | With it, each line has its button to copy it, such as "Copy this line". With `doneLabel` and `failText`. |
| `copyAllLabel` | `string` | With it, there is a button over the lines that copies all of them, such as "Copy all of it", and `label` is seen beside it. With `doneLabel` and `failText`. |
| `doneLabel` | `string`, `''` by default | What those buttons say for a moment afterwards, such as "Copied". |
| `failText` | `string`, `''` by default | What they say when the browser does not let it, such as "It was not copied". |

## Slots

- `default`: The LogLine of each one.
- `start`: Over the first one, and it moves with them: a Button that asks for the ones before. Put them before the first `<li>`, and what is read stays in its place.

## With a script

To add some, `append` them to `root.querySelector('ol')`. The easiest is that your server draws them: the recipe "A page that is watched".

They are not read aloud, because they never end. Say what matters with a toast. When they are links, the whole list is one stop of the keyboard, and the arrows go through it.

With `copyLabel`, the button is over the line under the pointer, the one that has the focus or, with a finger, the one that is pressed; on it, the arrows go from line to line. With a finger, a line that is a link is opened: let it be copied there.

All its words, one line for each: `logText(root)` from `tategu/scripts/log.ts`. With `copyText` of CopyButton, a button of your own copies them.

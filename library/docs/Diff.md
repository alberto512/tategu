# Diff

Two texts, line by line, with what was taken out and what was added.

Also known as: compare versions, changes of a file.

- **Use it:** For two versions of something long: the clauses of an estimate, a template, a configuration before it is saved. Two columns when there is room, and one when there is not. What is the same and far from a change is folded.
- **Not for:** For one short value, such as a price, use BeforeAfter. For the list of versions use Timeline.

```astro
---
import Diff from 'tategu/Diff.astro';
---

<Diff label="Changes of the estimate" before={saved.text} after={now.text} beforeLabel="Version 2" afterLabel="Version 3" removedLabel="Taken out" addedLabel="Added" sameLabel="Lines without changes: {n}" emptyText="The two versions are the same" />
```

## Props

It also takes the attributes of `<div>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` | What is compared, for screen readers. |
| `before` (required) | `string` |  |
| `after` (required) | `string` |  |
| `beforeLabel` (required) | `string` | The name of each one: "Version 2", or "Saved". |
| `afterLabel` (required) | `string` |  |
| `removedLabel` (required) | `string` | Only read aloud, before each line that went, as "Taken out". |
| `addedLabel` (required) | `string` | Only read aloud, before each line that came, as "Added". |
| `sameLabel` (required) | `string` | What opens the lines that are the same: `{n}` is how many. |
| `emptyText` (required) | `string` | What it says when nothing has changed. |
| `code` | `boolean` | The letters of a program, all of the same width. |

## With a script

Nothing to write: the server compares them, and nothing of it goes to the browser. Thousands of lines are compared in a moment. How a line ends (Windows or not) is not a difference.

# Timeline

What has happened to one thing, or will happen, in its order.

Also known as: history, audit trail.

- **Use it:** For the history of an order, a customer or a document, in its Panel or its page.
- **Not for:** For steps that somebody has to go through use Steps. For things that are opened use List. With only the dates and no words, use Facts. For how long it was in each state use StateLine.

```astro
---
import Timeline from 'tategu/Timeline.astro';
---

<Timeline label="History" items={[{ title: 'Ready to collect', time: '14 January', upcoming: true }, { title: 'Glued and clamped', time: '8 January, 10:40', datetime: '2027-01-08T10:40', detail: 'Two days to dry' }]} />
```

## Props

It also takes the attributes of `<ol>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` | Only read aloud. |
| `items` (required) | `TimelineItem[]` | In the order in which they are seen: the newest first, or last. |

### TimelineItem

| Prop | Type | |
|---|---|---|
| `title` (required) | `string` |  |
| `time` (required) | `string` | As it is read. |
| `datetime` | `string` | For machines, as `2027-01-08T10:40`. |
| `detail` | `string` |  |
| `href` | `string` |  |
| `tone` | `'ok' \| 'warning' \| 'danger'` | Only for what is out of the ordinary. It is only seen: the title has to say it too. |
| `upcoming` | `boolean` | It has not happened yet. It is only seen: the date has to say it too. |

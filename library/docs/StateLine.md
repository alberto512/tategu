# StateLine

In what state something was, moment by moment.

Also known as: uptime, sleep stages.

- **Use it:** For one thing that is always in one of two to five states, and when it changed matters: the phases of a night, whether a machine worked today or in the last 90 days, the shifts of a day. From an hour to a year. How long each state lasted is written under it.
- **Not for:** For how much there is of something use LineChart, and for each day of it Heatmap. When the order does not matter, only how much each one is, use ShareBar. For what happened, with words, use Timeline. For what is planned, with names, use Schedule.

```astro
---
import StateLine from 'tategu/StateLine.astro';
---

<StateLine label="Last night" locale="en-GB" states={[{ value: 'awake', label: 'Awake' }, { value: 'light', label: 'Light' }, { value: 'deep', label: 'Deep' }]} spans={[{ state: 'light', from: '2027-01-08T23:40', to: '2027-01-09T01:10' }, { state: 'deep', from: '2027-01-09T01:10', to: '2027-01-09T02:30' }]} emptyText="Not measured" />

<StateLine label="The server in the last 90 days" locale="en-GB" timeZone="Europe/Madrid" from={start} to={now} states={[{ value: 'up', label: 'Worked' }, { value: 'slow', label: 'Slow', tone: 'warning' }, { value: 'down', label: 'Stopped', tone: 'danger' }]} spans={spans} emptyText="No data" />
```

## Props

It also takes the attributes of `<div>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` | What it shows, such as "Last night". Only read aloud: the title that is seen is the one of the Card, or a heading. |
| `states` (required) | `StateLineState[]` | Two to five, from the highest to the lowest: awake before asleep, working before stopped. The height says it as much as the colour. |
| `spans` (required) | `StateLineSpan[]` | In any order. Two that touch and are the same are drawn as one. |
| `locale` (required) | `string` | How the hours, the days and what lasts are written, such as `en-GB`. |
| `timeZone` | `string` | Where it was, such as `Europe/Madrid`. |
| `from` | `string \| Date` | Where the line starts. Without it, with the first span. |
| `to` | `string \| Date` | Where it ends, such as now. Without it, with the last span. |
| `emptyText` (required) | `string` | What is said of the time that is in no span, and of the whole line when there is none: "Not measured", "Free". |
| `loading` | `boolean` | They have not arrived. It has the same size. |

### StateLineState

| Prop | Type | |
|---|---|---|
| `value` (required) | `string` |  |
| `label` (required) | `string` | As it is read: "Deep", "Stopped". |
| `tone` | `'warning' \| 'danger'` | Only for what is wrong. The usual one has none. |

### StateLineSpan

| Prop | Type | |
|---|---|---|
| `state` (required) | `string` | The `value` of its state. |
| `from` (required) | `string \| Date` | As `2027-01-08T23:40`, what the clock said there; or `2027-01-08`, for whole days. A `Date`, or a text with its zone, needs `timeZone`. |
| `to` (required) | `string \| Date` | When it ends, that is when the next one starts: the day after, for whole days. |

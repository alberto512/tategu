# PeriodNav

The week, the month or the year that is seen, and the ones beside it.

- **Use it:** Over something that is seen by periods: a Calendar, a report, the meals of a week. Also to go through some things one by one: "3 of 12", with the names of the one before and the next.
- **Not for:** For any two days use FilterDates. For the pages of a list use Pagination.

```astro
---
import PeriodNav from 'tategu/PeriodNav.astro';
---

<PeriodNav label="Month" text="December 2026" previous={{ label: 'November', href: '?month=2026-11' }} next={{ label: 'January', href: '?month=2027-01' }} now={{ label: 'This month', href: '?' }} />
```

## Props

It also takes the attributes of `<div>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` | What it changes, such as "Month". |
| `text` (required) | `string` | What is seen now, such as "December 2026". |
| `previous` (required) | `PeriodStep` |  |
| `next` (required) | `PeriodStep` |  |
| `now` | `PeriodStep` | Back to today. Leave it out when it is already there. |

### PeriodStep

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` | Where it goes: "November", or "The week before". |
| `href` | `string` |  |
| `disabled` | `boolean` | There is nothing further. |

## Slots

- `default`: At the end: other ways to see it, such as a SegmentedControl.

## With a script

Without `href` they are buttons, and send `tg-step` with `event.detail.step`: -1, 1, or 0 for now (its type is `StepDetail`, from `tategu/scripts/period.ts`). Then change the words of `[data-tg-period]`, that are read aloud.

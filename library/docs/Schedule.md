# Schedule

One day by its hours, or several side by side: bookings, classes.

Also known as: timetable.

- **Use it:** When how long it lasts and what is free between two things matter. One column is a day; several are the days of a week, or the rooms or the people of a day, up to seven. Put a PeriodNav over it to change the day. On a phone, several columns are lists.
- **Not for:** For the days of a month use Calendar. To choose one of a few free hours use RadioGroup with `variant="boxes"`. For what one thing has gone through use Timeline.

```astro
---
import Schedule from 'tategu/Schedule.astro';
---

<Schedule label="Friday, 8 January" locale="en-GB" from={9} to={18} columns={[{ value: 'wheel', label: 'Wheel room' }, { value: 'glaze', label: 'Glazes' }]} events={[{ column: 'wheel', from: '10:00', to: '12:30', label: 'First pots', detail: '6 of 8', href: '/classes/3' }]} emptyText="Free" />
```

## Props

It also takes the attributes of `<div>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` | What it has, for screen readers. |
| `columns` | `ScheduleColumn[]`, `[]` by default | Without them, one day. |
| `events` (required) | `ScheduleEvent[]` |  |
| `locale` (required) | `string` | How the hours are written, such as `en-GB`. |
| `from` | `number`, `8` by default | The first hour that is seen, from 0. An event before it is seen too. |
| `to` | `number`, `19` by default | The last one, up to 24. |
| `now` | `string` | A line in this hour, as `11:20`. |
| `emptyText` (required) | `string` | What is said of a column with nothing: "Free", "Closed". |
| `loading` | `boolean` | The events have not arrived. It has the same size. |

### ScheduleColumn

| Prop | Type | |
|---|---|---|
| `value` (required) | `string` |  |
| `label` (required) | `string` | As it is read: a room, a person, "Fri 8". |
| `current` | `boolean` | Today, or where one is. Without any, `now` is in all of them. |

### ScheduleEvent

| Prop | Type | |
|---|---|---|
| `column` | `string` | The `value` of its column. Not needed when there is only one. |
| `from` (required) | `string` | As `09:30`, always with 24 hours. It is read as in `locale`. |
| `to` (required) | `string` | As `10:45`, and up to `24:00`. |
| `label` (required) | `string` |  |
| `detail` | `string` | A few words more, seen when there is room. |
| `href` | `string` |  |
| `value` | `string` | It is a button, and this is what your script reads. |
| `tone` | `'danger'` | Only for what is wrong, such as two things in the same place. |
| `toneLabel` | `string` | Always with `tone`: what is wrong, for who does not see the colour. "Late". |

## With a script

An event without `href` and with `value` is a button: listen to `click`, and read `event.target.closest('[data-value]').dataset.value`.

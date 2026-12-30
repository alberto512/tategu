# AvatarGroup

The people who are in something, one over another, and how many more.

- **Use it:** Beside the name of a project, a booking or a document. Pressed, it says all the names.
- **Not for:** For only one use Avatar with the name beside it. For who they are and what they can do use List.

```astro
---
import AvatarGroup from 'tategu/AvatarGroup.astro';
---

<AvatarGroup id="people" label="Who is in it" people={[{ name: 'Nora Lindqvist' }, { name: 'Tomas Reuter' }, { name: 'Iris Okafor' }, { name: 'Pau Serra' }]} moreText="{n} more" />
```

## Props

It also takes the attributes of `<div>`, and `class`.

| Prop | Type | |
|---|---|---|
| `id` (required) | `string` | Of what it opens. |
| `label` (required) | `string` | What they have in common, such as "Who is in it". |
| `people` (required) | `GroupPerson[]` |  |
| `max` | `number`, `3` by default | How many are seen. |
| `moreText` (required) | `string` | What is said of the rest: `{n}` is how many. |
| `size` | `'small' \| 'medium'`, `'medium'` by default |  |
| `align` | `'start' \| 'end'`, `'start'` by default | The side from which it grows. |

### GroupPerson

| Prop | Type | |
|---|---|---|
| `name` (required) | `string` |  |
| `src` | `string` |  |
| `href` | `string` | To the page of this person. |

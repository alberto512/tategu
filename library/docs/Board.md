# Board

Things in columns by how far they are.

Also known as: kanban.

- **Use it:** For work in a few states, when each thing is moved by hand: repairs, tasks, requests. A card is taken with the pointer, or held for a moment with a finger; and its menu does the same.
- **Not for:** For more than about six states, or when most of the work is to look for one, or for more than some hundred cards at once: use Table with a FilterMenu. To change the state of one thing use Select or Menu. For hours use Schedule.

```astro
---
import Board from 'tategu/Board.astro';
---

<Board id="work" label="Repairs" menuLabel="More" moveLabel="Move to" emptyText="Nothing here" columns={[{ value: 'new', label: 'New', items: [{ value: '2041', title: 'Oak side table', detail: 'Nora Lindqvist', href: '/repairs/2041' }] }, { value: 'done', label: 'Done', items: [] }]} />
```

## Props

It also takes the attributes of `<section>`, and `class`.

| Prop | Type | |
|---|---|---|
| `id` (required) | `string` | The menu of each card starts with it. |
| `label` (required) | `string` | What they are. |
| `columns` (required) | `BoardColumn[]` |  |
| `menuLabel` (required) | `string` | The name of the menu of each card. The one of the card goes after it. |
| `moveLabel` (required) | `string` | Over the columns in that menu, such as "Move to". |
| `upLabel` | `string` | With both, the cards of a column have an order of their own: "Up" and "Down" in the menu. Without them, a card goes to the end. |
| `downLabel` | `string` |  |
| `emptyText` (required) | `string` | What a column says when it has none. |
| `readOnly` | `boolean` | For who may only look at it: the cards do not move, and their menu has only their `groups`. |
| `level` | `2 \| 3 \| 4`, `2` by default | The level of the titles of the columns in the page. |

### BoardColumn

| Prop | Type | |
|---|---|---|
| `value` (required) | `string` |  |
| `label` (required) | `string` |  |
| `items` (required) | `BoardItem[]` |  |

### BoardItem

| Prop | Type | |
|---|---|---|
| `value` (required) | `string` |  |
| `title` (required) | `string` |  |
| `detail` | `string` |  |
| `href` | `string` |  |
| `groups` | `MenuGroup[]` | More that can be done with it, in its menu. |

## Slots

- `default`: One function, that draws what is inside of a card, under its words: `{(item) => <Badge tone="danger">Late</Badge>}`. It is called with each one of `items`. Nothing that is pressed. They go in a line, with space between them: `ms-auto` takes one to the end, and one that has to fill it says `flex-1`.

## With a script

Each time that one is moved it sends `tg-move`: in `event.detail`, `value` is the card, `from` and `to` its columns, `index` its new place from 0, and `restore()` puts it back if it could not be saved: say that with a toast. The figures of the columns follow alone. In TypeScript, `(event as CustomEvent<MoveDetail>).detail`, from `tategu/scripts/order.ts`.

What is chosen in `groups` sends `tg-select`, as in Menu.

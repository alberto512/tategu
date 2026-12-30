# SplitView

A list, and beside it the thing that is chosen in it. On a phone, one of the two.

Also known as: master and detail.

- **Use it:** When people go from one to the next and read each one whole: conversations, requests, files, customers. Each thing has its own address. Its rows say `current`, and are links.
- **Not for:** To look at one for a moment, or to edit it, use Panel: the list keeps its width. When each one is a large page, go to it and give its PageHeader a `back`.

```astro
---
import EmptyState from 'tategu/EmptyState.astro';
import List from 'tategu/List.astro';
import PageHeader from 'tategu/PageHeader.astro';
import Row from 'tategu/Row.astro';
import SplitView from 'tategu/SplitView.astro';
---

<SplitView label="Conversations" open={Boolean(chosen)} back={{ href: '/messages', label: 'Messages' }}>
    <List slot="list" label="Conversations">
        {people.map((one) => <Row title={one.name} detail={one.last} href={`/messages/${one.id}`} current={one.id === chosen?.id} />)}
    </List>
    {chosen ? <PageHeader title={chosen.name} /> : <EmptyState title="Choose a conversation" centered />}
</SplitView>
```

## Props

It also takes the attributes of `<div>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` | What the list has, for screen readers. |
| `open` (required) | `boolean` | One is chosen: a phone shows it, and not the list. |
| `back` (required) | `{ href: string; label: string }` | On a phone, the way back to the list: its address without anything chosen, and its name. |

## Slots

- `list`: The list, and what goes over it: its title, its Filters.

## With a script

In a page as high as the window (`tg-fill` of AppShell) each side moves alone. The list has a third of the width, up to 20rem: when the list is the wide part, it is a page with a Panel. In any other one the list stays in sight while the page moves. From one row to the next the list does not move.

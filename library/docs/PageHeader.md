# PageHeader

The top of a page: its title, and what can be done in it.

- **Use it:** Once in each page, always in the same place. Its `primary` button is what people come to do. What filters or orders the page goes inside.
- **Not for:** On the first page of a public site: write your own `h1`. For the title of one part of the page use Section, or the `title` of Card.

```astro
---
import Button from 'tategu/Button.astro';
import PageHeader from 'tategu/PageHeader.astro';
import PageNav from 'tategu/PageNav.astro';
---

<PageHeader title="Repairs" note="12">
    <Button slot="actions" variant="primary">New repair</Button>
    <PageNav label="Repairs" items={[{ label: 'Open', href: '/repairs', current: true }, { label: 'Finished', href: '/repairs/finished' }]} />
</PageHeader>
```

## Props

It also takes the attributes of `<header>`, and `class`.

| Prop | Type | |
|---|---|---|
| `title` (required) | `string` | The name of the page. Where people come to know how things are, it can say it: "A good December, with one repair late". |
| `note` | `string \| number` | After the title and grey, such as how many there are. |
| `detail` | `string` | One line under the title. Only when it says something that the title does not. |
| `size` | `'medium' \| 'large'` | `large` for the pages of a public site. |
| `back` | `{ href: string; label: string }` | To the page above this one, with its name: "Repairs", and not "Back". |

## Slots

- `actions`: At the right of the title.
- `title`: Instead of the words of `title`, when it is changed there and saved alone: `<EditableText slot="title" size="large" name="title" label="Name of the piece" value={title} />`. `title` is still needed, and is the one of the page.

## With a script

To change the `note`: `document.querySelector('[data-tg-note]').textContent = '11'`. The `count` of a place of AppShell is each `[data-tg-count]` inside its links: with `phone="bar"` there are two.

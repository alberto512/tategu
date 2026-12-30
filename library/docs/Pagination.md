# Pagination

The pages of a long list, as links.

- **Use it:** Under a list or a table that the server gives in parts. Each page has its own address, so Back works.
- **Not for:** With less than about fifty things show them all. For the steps of a task use Steps.

```astro
---
import Pagination from 'tategu/Pagination.astro';
---

<Pagination label="Pages" page={4} pages={12} hrefOf={(page) => `?page=${page}`} previousLabel="Previous" nextLabel="Next" pageLabel="Page" />
```

## Props

It also takes the attributes of `<nav>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` | The name of this navigation, for screen readers. |
| `page` (required) | `number` | The one that is seen, from 1. |
| `pages` (required) | `number` | How many there are. With only one, nothing is drawn. |
| `hrefOf` (required) | `(page: number) => string` | The address of a page. |
| `previousLabel` (required) | `string` |  |
| `nextLabel` (required) | `string` |  |
| `pageLabel` (required) | `string` | What is read before each number, such as "Page". |
| `summary` | `string`, ``${page} / ${pages}`` by default | On a phone, instead of the numbers, such as "4 of 12". |

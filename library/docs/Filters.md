# Filters

The bar over a list: its search, its filters and its order. The server draws the list, and it changes while the person writes, without loading the page again.

- **Use it:** Over a List, a Table or Tiles with an `id`, once for each. Inside go Field with `type="search"`, FilterMenu, that with `single` is the order, FilterDates or SegmentedControl, each one with its `name`. The page reads them from its address, so it can be shared, and coming back from another page finds it as it was. Also over a chart, with a SegmentedControl for its period.
- **Not for:** Without a server that reads the address. With a `server:defer` part inside the results: a strict CSP blocks what it brings. For a list that is whole in the page and short: it does not need it. For a form that saves something use Fields.

```astro
---
import EmptyState from 'tategu/EmptyState.astro';
import Field from 'tategu/Field.astro';
import FilterMenu from 'tategu/FilterMenu.astro';
import Filters from 'tategu/Filters.astro';
import List from 'tategu/List.astro';
---

<Filters results="repairs" summary="12 repairs" submitLabel="Search" failText="The repairs did not arrive." retryLabel="Try again">
    <Field name="q" type="search" label="Search repairs" labelHidden placeholder="Search" value={Astro.url.searchParams.get('q') ?? ''} />
    <FilterMenu id="state" name="state" label="State" values={Astro.url.searchParams.getAll('state')} options={states} clearLabel="Show all" />
</Filters>
<div id="repairs">
    {found.length > 0 ? <List label="Repairs">…</List> : <EmptyState title="No repair matches" />}
</div>
```

## Props

It also takes the attributes of `<form>`, and `class`.

| Prop | Type | |
|---|---|---|
| `results` (required) | `string` | The id of what changes. Several, with a space between them. |
| `summary` (required) | `string` | How many there are, such as "12 repairs", written by the page. It is read aloud when it changes. |
| `submitLabel` (required) | `string` | The button of whoever has no scripts. |
| `failText` (required) | `string` | What it says when they do not arrive. |
| `retryLabel` (required) | `string` |  |

## With a script

With two in one page, give each one its `aria-label`. Each keeps in the address what the other one has.

It asks for this same page with what was chosen, and takes from it what has the `id` of `results`: what depends on what was chosen goes inside, or its `id` too, with a space between them. The page number is not kept: a new search starts at the first one. To keep something else, such as the order, put an `<input type="hidden">` inside. `tg-refresh` is sent from the list when it has changed, and `refreshResults(form)` from `tategu/scripts/filters.ts` asks again: with `{ keepPage: true }` after something was done with a row.

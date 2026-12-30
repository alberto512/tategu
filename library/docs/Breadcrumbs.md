# Breadcrumbs

Where this page is, and the way to the ones above it.

- **Use it:** With three levels or more. On a phone only the one above is seen.
- **Not for:** With two levels use the `back` of PageHeader. For the steps of a task use Steps.

```astro
---
import Breadcrumbs from 'tategu/Breadcrumbs.astro';
---

<Breadcrumbs label="Where you are" items={[{ label: 'Customers', href: '/customers' }, { label: 'Nora Lindqvist', href: '/customers/7' }]} />
```

## Props

It also takes the attributes of `<nav>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` | The name of this navigation, for screen readers. |
| `items` (required) | `{ label: string; href: string }[]` | The pages above this one, from the first. This page is not one of them: its title says it. |

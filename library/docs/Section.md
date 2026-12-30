# Section

A part of a page with its title, straight on the page.

Also known as: heading.

- **Use it:** For each part of a page that has a title: "Payments", "Before you come". What is done only there goes in `actions`.
- **Not for:** For the title of the page use PageHeader. When it has to stand apart, on its own surface, use Card. For a part of a form use Fields with `legend`. For what most people do not need use Disclosure.

```astro
---
import Button from 'tategu/Button.astro';
import Section from 'tategu/Section.astro';
---

<Section class="mt-10" title="Payments" note="3">
    <Button slot="actions" size="small">Add payment</Button>
    <p>Nora Lindqvist paid 140 € on 22 December.</p>
</Section>
```

## Props

It also takes the attributes of `<section>`, and `class`.

| Prop | Type | |
|---|---|---|
| `title` (required) | `string` |  |
| `note` | `string \| number` | After the title and grey, such as how many there are. |
| `detail` | `string` | One line under the title. |
| `level` | `2 \| 3 \| 4`, `2` by default | The level of its title in the page. |
| `size` | `'medium' \| 'large'` | `large` for the pages of a public site. |

## Slots

- `actions`: At the right of the title: a small Button, a Link or a Menu.

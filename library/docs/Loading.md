# Loading

A part of the page that has not arrived, drawn with Skeleton. If it does not arrive, it says so and offers to try again.

- **Use it:** As the `fallback` of a server island, or in the place of what a script brings. Only one for each part of the page.
- **Not for:** For a button that is working use its `busyLabel`. For the value of a control use its `loading`.

```astro
---
import Loading from 'tategu/Loading.astro';
import Skeleton from 'tategu/Skeleton.astro';
---

<RepairList server:defer>
    <Loading slot="fallback" label="Loading the repairs" failText="The repairs did not arrive." retryLabel="Try again" rows={6}>
        <div class="flex gap-4 py-3"><Skeleton class="w-40" /><Skeleton class="ml-auto w-16" /></div>
    </Loading>
</RepairList>
```

## Props

It also takes the attributes of `<div>`, and `class`.

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` | What is being loaded, for who cannot see it. |
| `failText` (required) | `string` | What it says if it does not arrive. |
| `retryLabel` (required) | `string` | The button that tries again. |
| `rows` | `number`, `1` by default | How many times what is inside is repeated, as in a list. |
| `timeout` | `number`, `20` by default | After how many seconds it gives up waiting. |

## With a script

A server island needs nothing. When a script brings the content, call `failLoading(element)` from `tategu/scripts/loading.ts` if it fails, listen to `tg-retry` and prevent it to try again yourself, and replace the element when it arrives.

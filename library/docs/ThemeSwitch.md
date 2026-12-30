# ThemeSwitch

Light, dark, or as the system says.

- **Use it:** Once, in the settings or in the menu of the account. The choice is kept in a cookie that is called `tg-mode`.
- **Not for:** When the project has only one mode.

```astro
---
import ThemeSwitch from 'tategu/ThemeSwitch.astro';
---

<ThemeSwitch label="Appearance" value={Astro.cookies.get('tg-mode')?.value} systemLabel="System" lightLabel="Light" darkLabel="Dark" />
```

## Props

| Prop | Type | |
|---|---|---|
| `label` (required) | `string` |  |
| `labelHidden` | `boolean` |  |
| `systemLabel` (required) | `string` |  |
| `lightLabel` (required) | `string` |  |
| `darkLabel` (required) | `string` |  |
| `value` | `string` | What was chosen: `light` or `dark`. Anything else is as the system says. |
| `iconOnly` | `boolean` | Icons with their names on hover, where there is little room. |

## With a script

So that the page arrives with it and does not flash, write it in the layout: `<html data-mode={Astro.cookies.get('tg-mode')?.value}>`. In a page without a server, see "A static site" in the recipes. From a script, such as a CommandPalette: `setMode('dark')`, `'light'` or `'system'`, from `tategu/scripts/mode.ts`.

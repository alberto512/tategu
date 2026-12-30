# Theme

The library gives the names, and each project gives the values, in one file.

```css
/* global.css */
@import 'tailwindcss';
@import 'tategu/styles.css';
@import './theme.css';
```

## Required

They have no default: without one a component looks broken, and `tategu check` says which.

| Token | What it is |
|---|---|
| `--tg-page` | the background of the page |
| `--tg-surface` | what lies on the page, one step nearer |
| `--tg-ink` | text, 4.5:1 on page and surface |
| `--tg-muted` | secondary text, 4.5:1 on page and surface |
| `--tg-line` | a line that separates |
| `--tg-field-line` | the edge of a field, 3:1 on page and surface |
| `--tg-accent` | what acts, and a link: 4.5:1 on page and surface; with an `--tg-accent-ink`, 3:1. For a light one, such as a yellow, give there a darker one of the same |
| `--tg-on-accent` | text on the accent, 4.5:1 |
| `--tg-focus` | the focus ring, 3:1 on page and surface |
| `--tg-danger` | text of a danger, 4.5:1 on page and surface |
| `--tg-ok` | the same for what went well |
| `--tg-warning` | the same for a warning |
| `--tg-font-body` | family of the text |
| `--tg-font-title` | family of the titles |
| `--tg-radius-control` | corners of buttons and fields |
| `--tg-radius-surface` | corners of panels and dialogs |
| `--tg-control-height` | the middle size of a control, with a mouse |

Both modes go in one value, with `light-dark()`, and colours in `oklch`. ThemeSwitch chooses the mode; by hand, it is `<html data-mode="dark">` or `light`. A second theme, for the whole site or for one part of a page, goes in `[data-theme='name']` with the same names, also its fonts, on `<html>` or on that part. `--font-mono` of Tailwind is the font of the code.

## A complete theme

Change every value: it is a start, and not a look.

```css
/* theme.css */
:root {
    color-scheme: light dark;
    --tg-page: light-dark(oklch(0.972 0.002 230), oklch(0.286 0.003 260));
    --tg-surface: light-dark(oklch(1 0 0), oklch(0.33 0.004 260));
    --tg-ink: light-dark(oklch(0.23 0.008 230), oklch(0.945 0.003 260));
    --tg-muted: light-dark(oklch(0.49 0.01 230), oklch(0.795 0.006 260));
    --tg-line: light-dark(oklch(0.905 0.004 230), oklch(1 0 0 / 0.085));
    --tg-field-line: light-dark(oklch(0.64 0.008 230), oklch(0.605 0.008 260));
    --tg-accent: light-dark(oklch(0.42 0.065 205), oklch(0.79 0.068 205));
    --tg-on-accent: light-dark(oklch(0.99 0.003 205), oklch(0.22 0.02 215));
    --tg-focus: light-dark(oklch(0.55 0.1 215), oklch(0.79 0.085 205));
    --tg-danger: light-dark(oklch(0.51 0.17 25), oklch(0.785 0.1 22));
    --tg-ok: light-dark(oklch(0.48 0.1 155), oklch(0.805 0.085 158));
    --tg-warning: light-dark(oklch(0.5 0.1 70), oklch(0.85 0.09 80));
    --tg-font-body: system-ui, sans-serif;
    --tg-font-title: system-ui, sans-serif;
    --tg-radius-control: 0.5rem;
    --tg-radius-surface: 1rem;
    --tg-control-height: 2rem;
}
```

## Tailwind classes

- Colours, as in `bg-surface`, `text-muted` or `border-line`: `page`, `surface`, `raised`, `ink`, `muted`, `line`, `field-line`, `accent`, `on-accent`, `accent-ink`, `focus`, `danger`, `ok`, `warning`, `hover`, `groove`.
- `font-body` and `font-title`; `rounded-control`, `rounded-box` for what has more than one line, `rounded-surface` and `rounded-float`; `shadow-raised` and `shadow-float`.

## Your own text

- An application is read at 14 px, as its components: AppShell says it for all of its content. A site keeps the 16 px of the browser for its own text. If its fields and its lists should have them too, `--tg-text-base: 1rem` goes with the theme, in `:root` or `[data-theme]`: in a class of yours it would be lost under the next `[data-theme]`.
- The title of a page is of PageHeader. On a public site it has `size="large"`, and the one of its first page is yours: `font-title text-4xl font-semibold tracking-tight text-balance`.
- The title of a part of a page is of Section, with `size="large"` on a site.

## Your own colour

One that the library does not have, such as the one of a chart of the project: both modes in one value, and a name for Tailwind. Never `dark:`.

```css
:root {
    --clay: light-dark(oklch(0.62 0.09 45), oklch(0.72 0.08 45));
}
@theme inline {
    --color-clay: var(--clay);
}
```

## The font

Code and short codes use `--font-mono`, the one of Tailwind, when the theme gives it.

Figures that are compared have the same width. In some fonts that leaves a hole at each side of a comma: write "1,230.50" with `font-variant-numeric: tabular-nums` before you choose one, and look at its 0 and its 1 too.

## What a strict CSP and Astro ask of your own pieces

- A `style` in the HTML is blocked, also with a value from your data. Give it a `data-` with a short list of values and a rule for each one, or `element.style.setProperty()` in a script.
- A `<style>` of a page has a scope, and does not reach inside a component: give the component a `class`, and write the rule in the global CSS, or with `:global()`.
- `require-trusted-types-for 'script'` is one step more, and is not supported: Filters and `refreshParts` read the page that arrives with `DOMParser`. Nor use `'strict-dynamic'` with them: they start the scripts of that page again, and it would trust any of them. With `'self'`, hashes or a nonce, what is blocked stays blocked.
- What a script puts in the page has no scope either, and its styles have to be in the page already.
- On paper there is only the content: no navigation, no buttons, no filters. What else should not be there has `print:hidden`.

## Optional

Derived from the ones above. Change one only when what comes out is not right. The height of the controls is `--tg-control-height`, and the others follow it.

```css
/* The line that a component draws: stronger when more contrast is asked for. */
--tg-edge: var(--tg-line);

/* Surfaces. In the dark, what is nearer is lighter. */
--tg-raised: light-dark(var(--tg-surface), color-mix(in oklab, var(--tg-surface), white 7%));
/* What is in the hand, nearer still. */
--tg-held: light-dark(var(--tg-raised), color-mix(in oklab, var(--tg-raised), white 6%));
/* Where something is written or chosen. In the dark it is lighter than what is around it, as
 * in the light: darker, it is a hole. */
--tg-sunken: light-dark(
    color-mix(in oklab, var(--tg-surface), var(--tg-ink) 1.5%),
    color-mix(in oklab, var(--tg-ink) 5%, transparent)
);
--tg-hover: color-mix(in oklab, var(--tg-ink) 6%, transparent);
/* The knob of a Switch that is off. */
--tg-knob-color: light-dark(white, oklch(0.93 0 0));
/* And on. With square corners and a dark --tg-on-accent it looks like a hole: give the one of before. */
--tg-knob-on: var(--tg-on-accent);
--tg-press: color-mix(in oklab, var(--tg-ink) 11%, transparent);
--tg-groove: light-dark(
    color-mix(in oklab, var(--tg-ink) 7%, transparent),
    color-mix(in oklab, var(--tg-ink) 11%, transparent)
);
/* The accent where it is written or drawn on the page: a link, the line of a chart. A theme
 * whose accent is too dark for that in the dark gives another one here. */
--tg-accent-ink: var(--tg-accent);
--tg-accent-hover: color-mix(in oklab, var(--tg-accent), var(--tg-ink) 14%);
/* A danger is readable on the page, so the page is readable on a danger. */
--tg-on-danger: var(--tg-page);
--tg-danger-hover: color-mix(in oklab, var(--tg-danger), var(--tg-ink) 14%);
/* In the light, a clean tint of the same colour: the colour itself, thinned over a grey, is
 * dirty. A dark amber is brown, so the one of a warning is a little nearer to yellow. */
--tg-danger-soft: light-dark(
    oklch(from var(--tg-danger) 0.935 0.022 h),
    color-mix(in oklab, var(--tg-danger) 10%, transparent)
);
--tg-ok-soft: light-dark(
    oklch(from var(--tg-ok) 0.94 0.022 h),
    color-mix(in oklab, var(--tg-ok) 10%, transparent)
);
--tg-warning-soft: light-dark(
    oklch(from var(--tg-warning) 0.945 0.035 calc(h + 12)),
    color-mix(in oklab, var(--tg-warning) 12%, transparent)
);

/* Text */
--tg-text-base: 0.875rem;
--tg-text-label: 0.8125rem;
--tg-text-small: 0.75rem;
/* Of a Section, a Card or a Dialog. The one of a page grows with it, from 1.5rem. */
--tg-text-title: 1.0625rem;

/* Depth */
--tg-shadow-color: light-dark(oklch(0.25 0.02 260), oklch(0 0 0));
/* In the dark a shadow is hardly seen: what is nearer has some light on its upper edge. */
--tg-light: light-dark(transparent, oklch(1 0 0 / 0.06));
/* Its line is inside, as the one of a field: side by side, both measure the same. */
--tg-shadow-raised:
    inset 0 1px 0 var(--tg-light),
    inset 0 0 0 1px color-mix(in oklab, var(--tg-shadow-color) 12%, transparent),
    0 1px 2px color-mix(in oklab, var(--tg-shadow-color) 12%, transparent);
/* The edge of a Card: a thin line, or a soft shadow, as the project likes. In the dark it has
 * none: it is lighter than the page. */
--tg-shadow-card:
    inset 0 1px 0 var(--tg-light), 0 0 0 1px light-dark(var(--tg-edge), transparent);
--tg-shadow-float:
    0 1px 2px color-mix(in oklab, var(--tg-shadow-color) 8%, transparent),
    0 6px 16px -4px color-mix(in oklab, var(--tg-shadow-color) 14%, transparent),
    0 20px 48px -12px color-mix(in oklab, var(--tg-shadow-color) 26%, transparent);
/* A project may have round buttons and square fields. */
--tg-radius-button: var(--tg-radius-control);
/* A project may use pills. What is higher than one line cannot be one. */
--tg-radius-box: min(var(--tg-radius-control), 0.75rem);
--tg-radius-float: calc(var(--tg-radius-box) + 0.3125rem);

/* Glass: only on what floats. The more text it holds, the more solid. */
--tg-glass-filter: blur(24px) saturate(1.8);
--tg-glass-menu: 78%;
--tg-glass-panel: 90%;
--tg-glass-bar: 72%;
--tg-glass-edge: light-dark(oklch(1 0 0 / 0.85), oklch(1 0 0 / 0.16));
--tg-glass-line: light-dark(oklch(0.25 0.02 260 / 0.1), oklch(1 0 0 / 0.1));

/* Motion: a small spring for what enters, slides or is pressed. What leaves
 * is fast and never bounces. */
--tg-motion-fast: 160ms;
--tg-motion-base: 320ms;
--tg-motion-slow: 480ms;
/* What opens in its place, and closes. */
--tg-motion-fold: 400ms;
--tg-ease-out: cubic-bezier(0.22, 1, 0.36, 1);
/* What opens or closes in its place: the same forwards and backwards. */
--tg-ease-in-out: cubic-bezier(0.45, 0, 0.55, 1);
--tg-ease-spring: cubic-bezier(0.34, 1.45, 0.64, 1);
--tg-ease-exit: cubic-bezier(0.4, 0, 1, 1);

/* Sizes. A finger needs 44 px, whatever the project chose for the mouse. What is
 * small keeps its look, and grows only where it can be pressed. */
--tg-height: var(--tg-control-height);
--tg-height-small: calc(var(--tg-control-height) - 0.25rem);
--tg-height-large: calc(var(--tg-control-height) + 0.5rem);

/* From the edge of a control to its text: more in a pill, or the curve would touch it. */
--tg-inset: max(0.625rem, min(var(--tg-radius-control), var(--tg-height) / 2) * 0.8);
--tg-leading-title: max(1.375rem, var(--tg-text-title) * 1.3);
/* From one line to the next, in what is written with `--tg-text-base`. */
--tg-leading: max(1.25rem, var(--tg-text-base) * 4 / 3);
--tg-panel-width: 26rem;
/* The line of SiteHeader and SiteFooter. */
--tg-site-width: 72rem;

/* What a person needs wins over the theme too, that is not in a layer. */
```

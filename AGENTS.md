# Tategu

A small library of Astro components for other projects, used mostly by agents. `library/` is what they install, `catalogue/` is where it is seen and tested.

## Rules

- **Always pnpm**, also in Docker, scripts and docs. Exact versions. No new dependency in `library/` without a strong reason.
- Code, docs and commits in English. Conventional Commits. 4 spaces and single quotes.
- **This repository is public.** No paths of a computer, no private code or data, no real people in the examples.
- Finish with `make verify` and `make test`. After a change in the props or the comments of a component, `make docs`: `library/index.md` and `library/docs/` are generated from them, and never edited by hand.
- While you work on one, with the catalogue on (`make dev`; `make up` is to see it, built and fast): `make look name=Button` makes one picture of it in the themes, the modes, a phone and 200 %. For its tests, `pnpm build` and then `pnpm exec playwright test --project=chromium -g "button/"`, with its slug, or the name of a file of `catalogue/tests`. Changes in what several share need `make test`. GitHub has only Chromium, because WebKit on Linux is not Safari: `make test` on a Mac is the one that tries it.
- **Few tests.** One enters only for a fault that would really happen, that matters, and that nobody sees by looking at the catalogue: the keyboard, the focus, what is sent, what is lost, what is heard. Never for a look, a movement, a measure or the catalogue. Before a new one, see whether another can say it too. GitHub is slow: a test never looks at what lasts a moment, nor finds by its words what is also told to a screen reader. `stopTime()` holds the time of the page.
- A new component enters only when two real uses need it, and an option is not added for one project. Rename or remove what is public (a component, a prop, a slot, a token, a `tg-*` event, a function or `data-tg-*` that the docs name) only in a major version. Every change that a project notices goes in `CHANGELOG.md`, under the next version; pushing it to `main` makes the tag.
- `status` in `catalogue/src/examples/` is `'draft'` or `'approved'`. **Only the owner approves**, and a change in the look of an approved one takes it back to `'draft'`.

## Components

- The comment at the top of each one is its documentation: what it is for, `@use`, `@avoid`, `@example`, `@slot`, `@script`. Write it for an agent that sees nothing else.
- One vocabulary: `variant` is how it looks, `tone` what it means, `size`. Closed lists, and nothing for a free colour, corner or shadow.
- No fixed words: each one is a prop, and the ones that a person needs are required.
- Native HTML first. The page has to work before its script arrives.
- No inline style or script: projects block them. `element.style.setProperty()` is allowed.
- Scripts are attached with `data-tg-*`, listen on the document once, and work with what is added later.

- `@also` gives the other names that people search it by, and `@part` says that it only goes inside another one. The first sentence of the comment is its line in the index, that has a limit: make it short.
- A new one touches: its file, its examples in `catalogue/src/examples/` with `status` and `group`, a test only if it does something that is not seen (`pages.test.ts` already looks at every component), the `@avoid` of its neighbours, `styles/styles.css` if it would be nothing on paper without its colour, `exports` of `library/package.json` if its script is public, and `CHANGELOG.md`. Then `make docs`.

## Styles, and what is easy to get wrong

- Inside the library, plain CSS in `tg-` classes. Tailwind does not read `node_modules`, so its classes would do nothing.
- **Every style block starts with `@layer theme, base, components, utilities;`.** Without it, Tailwind's reset wins over a component that is imported before the global CSS.
- What several components share is in `styles/parts/`, in the layer `components.parts`: the own rule of a component wins in any order of loading.
- A rule over the class of another component, such as a Button inside a Toast, needs one class more than it: with the same strength, the one that is loaded last wins. `pages.test.ts` finds them.
- What `:has()` finds is written in a property of that element, and the ones inside read it. With `:has(…) > *`, or `:hover` inside `:has()`, the browser looks at the whole page again: half a second in a long table. `pages.test.ts` finds them.
- Astro may put a `<script>` between two siblings, so `.a + .a` fails. Use `~`.
- Derived tokens are declared in `:root, [data-theme]`. No `dark:`: both modes go in one `light-dark()`.
- 32 px with a mouse and 44 with a finger. What is small keeps its look and grows only where it is pressed. Fields have 16 px of text on touch, or the iPhone zooms.
- Headless WebKit, Firefox and Chromium at 2x do not draw `backdrop-filter`. Judge glass in Chromium at 1x.

## Look

Modern, clean, calm and with life: life comes from depth, proportion and motion, never from decoration. Everything that can be taken out without losing something is taken out.

- One strong thing in each view, and the rest goes down one step. Hierarchy by weight and grey before boxes and size.
- Text of 14 px, labels of 13, nothing under 12. Sentence case. Figures of equal width.
- Neutral pieces and one accent with little area. Danger, ok and warning always come with an icon or a word.
- What rests has a thin line or a faint shadow. Only what floats has a real one, and only that is glass: the more text, the more solid. Dialogs are solid. In the dark, what is nearer is lighter.
- What is chosen is a raised light piece that slides in a groove. Never an underline nor a dark capsule, and **never a box inside a box**: in a menu it is a tick.
- What is chosen, open or lit up never touches another one: 4 px between rows, days and weeks. Only the days of one range are joined.
- A line between rows never comes nor goes: what is lit up or chosen keeps 4 px from it.
- A list moves with the wheel, a finger or the keys, never because the pointer is near its edge.
- Hover changes the background, and pressing shrinks it a little. The focus ring is 2 px, only for the keyboard.
- Motion answers the person and never makes them wait: 160 ms to press, 320 to slide, 480 to enter. A small spring for what enters or slides; what leaves is fast and never bounces. It comes from where it was called. Nothing moves in a loop except the spinner. With reduced motion, only short fades.
- Loading has the shape and the size of what comes, and a failure ends in a message with a way to try again.
- Errors wait until the field is left, and go away as soon as it is right. Offer to undo before asking to confirm.
- A message says what is not seen, or gives back what was deleted for good. Never what the person has just done and sees: a line that goes away, a name that changes.
- Never: gradients, glows, stripes at the side, badges on every row, dots before labels, small spaced capitals over a title, an icon in a tinted square on every card, emoji or sparkles, arrows at the end of a link, a helper text that repeats what is seen.

Before a component is finished, look at it in the three themes, in light and dark, at 200 %, on a phone, and with long texts, no data and an error.

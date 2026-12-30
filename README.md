# Tategu

UI components for [Astro](https://astro.build), made to be used by people and by AI agents.

Tategu (建具) are the doors, screens and panels a joiner makes to fit into any house. The pieces are shared, and each house keeps its own look: the library owns structure, behaviour, accessibility, proportions and motion, and each project gives colours, fonts, corners and character.

- Components for forms, data, navigation and what floats, in plain CSS and small scripts, on native HTML. No framework.
- Every word is a prop, so it speaks the language of the project.
- Light and dark, keyboard, touch, reduced motion and high contrast.
- Nothing inline: it works with a strict Content Security Policy.
- `tategu check` finds what leaves the library: missing tokens, text that cannot be read, raw colours, components made by hand.

## Use it in a project

It needs Astro 7.4.14 and Tailwind 4.3 or later.

1. Install it at a fixed version:

    ```sh
    pnpm add "github:alberto512/tategu#v1.0.0&path:/library"
    ```

2. Give it a theme. Tailwind 4 is used through `@tailwindcss/vite` in `astro.config`, and the global CSS is imported in the layout. [theme.md](library/docs/theme.md) has the list of tokens and a complete one to start from.

    ```css
    /* global.css */
    @import 'tailwindcss';
    @import 'tategu/styles.css';
    @import './theme.css';
    ```

3. Use the components. [index.md](library/index.md) has them all.

    ```astro
    ---
    import Button from 'tategu/Button.astro';
    ---

    <Button variant="primary" type="submit" busyLabel="Saving">Save repair</Button>
    ```

4. Add a type check and `pnpm exec tategu check` to its checks: a build does not see a wrong prop or a missing import. With TypeScript 7 the type check is `astro sync && tsc --noEmit --runExternalCode`, with `@astrojs/ts-content-mapper` as in [this tsconfig.json](catalogue/tsconfig.json). With TypeScript 6 it is `astro check`.

5. Put this in its `AGENTS.md`:

    ```md
    ## UI

    - The UI is made with Tategu. Before you write any, read `node_modules/tategu/index.md`, and the page in `node_modules/tategu/docs/` of each component you use.
    - Use its components. Do not write your own version of one that exists, and do not copy them here.
    - Never edit `node_modules`. The look is changed in the theme file; `class` is only for where a component goes.
    - Colours, corners and fonts come from the tokens: `bg-surface`, `text-muted`, `rounded-surface`. Never a raw colour or `dark:`.
    - Run `pnpm exec tategu check` when you finish. An exception is a comment: `tategu-allow: <rule> <reason>`.
    ```

### With Docker

This repository uses Git with SHA-256, and pnpm installs those with `git`. The stage that installs the dependencies needs it:

```dockerfile
RUN apt-get update && apt-get install --yes --no-install-recommends git ca-certificates && rm -rf /var/lib/apt/lists/*
```

## Work on the library

```sh
make install   # dependencies
make up        # see the catalogue in Docker, at http://127.0.0.1:47910
make dev       # the same, and it changes while you work: slower
make verify    # lint, types, docs, version, design rules and a build
make test      # keyboard, focus, what is sent and accessibility: under a minute
make help      # the rest
```

The first time, `pnpm exec playwright install` brings the browsers.

`library/` is the only thing that projects install. `catalogue/` shows every component in every state, with three themes that look nothing alike.

## Versions

[Semantic Versioning](https://semver.org). To rename or remove a component, a prop, a slot, a token, a `tg-*` event, or a function or a `data-tg-*` that the docs name, is a major version. The classes `tg-…` that the docs do not name, and the rest of the files, are not for projects. [CHANGELOG.md](CHANGELOG.md) says what changed.

## Licence

[Apache 2.0](LICENSE)

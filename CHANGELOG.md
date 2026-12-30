# Changelog

All notable changes to Tategu are documented here, following
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).
To rename or remove a component, a prop, a slot, a token, a `tg-*` event, or a function or
a `data-tg-*` that the docs name, is a major version.
The latest version here is the tag of the repository (`vX.Y.Z`).

## [1.0.0] - 2026-12-29

First version.

### Added

- Components in nine groups: actions, forms, what floats, feedback, lists, details, charts, navigation and structure.
- `StateLine`: in what state something was over time, such as the phases of a night or a machine that stops.
- The theme contract: 17 required tokens, and the rest derived from them.
- `tategu check`, which finds missing tokens, a theme with too little contrast, raw colours and hand-made versions of a component.
- `watch` in `tategu/scripts/watch.ts`: asks again for the parts of a page that is watched.
- `recipes.md`: whole pieces of a page, such as a shop, an account or an assistant that answers word by word, and `fillForm` to put values in a form.
- `index.md` and one page for each component, written from its own code.

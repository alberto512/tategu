# Tategu

UI components for Astro. Use them instead of writing your own, and read `docs/<name>.md` before you use one: it says when it is not the right one.

- Import each one: `import Button from 'tategu/Button.astro'`.
- Icons: `pnpm add @lucide/astro`, and `import Plus from '@lucide/astro/icons/plus'`.
- All the words are props, in the language of the project. A control always has its `label`.
- `variant` is how it looks, `tone` what it means, `size` how big. `class` is for its place, such as `class="mt-4"`, never to change its look.
- An error of the server goes in the `error` of its field, or in a Notice. What arrives late uses `loading`, or Loading as the `slot="fallback"` of a `server:defer` part.
- Put Toast once in the layout. A dialog, a panel or a menu is opened by a button, without a script.
- There is none for a map, a rating, a rich text editor or a tree of files: make it in the project, with the tokens. A language switch is a Menu with links, and what helps with a field is its `hint`.
- For your own pieces use the tokens as classes: `bg-surface`, `text-muted`, `border-line`, `rounded-surface`. See [theme](docs/theme.md).
- A layout, a search, a form with errors, a panel for the rows, parts that change, undo, signing in, a request of several pages, a shop, cookies: start from [recipes](recipes.md).
- Inside a component Astro takes out a space that is alone between two pieces: `<Fact label="Paid">{day}{' '}{hour}</Fact>`, and not `{day} {hour}`.
- They work with a strict CSP: `security: { csp: true }` in `astro.config`. With `<ClientRouter />`, see recipes.
- Run `pnpm exec tategu check` when you finish. An exception is a comment on the line before: `tategu-allow: <rule> <reason>`, with the rule that it printed.

One primary button in each view. Colour only when it means something. No box inside a box, no gradients, no badges on every row, no small capitals over a title. A button says what it does: "Send invite", not "Submit". Offer to undo instead of asking first.

## Actions

- ActionBar (sticky footer, checkout bar, call to action): What a page ends in, always at hand: a figure or a few words, and what is done with it.
- Button: Does something: saves, sends, opens.
- CopyButton: Copies something, and says that it did.
- FileButton: Chooses a file and sends it at once, with one press.
- IconButton: A button with only an icon, for actions that everybody knows by it: close, more, search.
- Link: A link inside a text or on its own.
- ToggleButton: A button that stays pressed: a favourite, a pin, bold text.

## Details

- Avatar: Who it is: a picture, or the first letters of the name.
- AvatarGroup: The people who are in something, one over another, and how many more.
- Badge (chip, tag): A word about the state of something, or a small fact beside a title.
- BeforeAfter: What something was, and what it is now.
- CodeBlock (snippet, terminal command): Code to read and to copy, with the name of its file.
- Diff (compare versions, changes of a file): Two texts, line by line, with what was taken out and what was added.
- Facts (description list): What is known about one thing: the name of each fact, and the fact.
    - Fact: One fact of a Facts: its name, and what is inside.
- Instructions (numbered list): What somebody has to do, one thing after another, with its numbers.
- Kbd: The keys of a shortcut.
- Meter (progress): How much there is of something that has an end.
- Prose: A long text to be read: what comes from Markdown, from an editor or from a file.
- Stat (metric, KPI): A figure that matters: large, with its unit small and grey.

## Forms

- Checkbox: Something to accept or to say yes to.
- CheckboxGroup: Several answers to one question, all of them in sight.
- CodeField (one-time code): A short code that arrives by email, by message or in an app, one figure in each box.
- Combobox (autocomplete, tags): One answer, or several, from a long list, found by writing a part of it.
- DatePicker: A day.
- DateRange: From one day to another: two DatePicker that know about each other.
- EditableText (inline edit, rename): A name that is changed where it is read.
- Field (input, textarea): Something to write: a text, an email, a password, a number, an hour, a search, several lines.
- Fields (conditional fields, fieldset): The parts of a form: the space between its fields, and what is only asked with some answers.
- FileUpload (dropzone): Files to send with a form: chosen, or dropped on it.
- QuantityField (number stepper): A small number that is changed step by step: people, days, kilos.
- RadioGroup: One answer of up to six, all of them in sight.
- Repeater (field array): The same fields several times: the lines of an invoice, the steps of a recipe.
- SaveBar: The end of a long form that edits: it saves it, and is in sight while something is not saved.
- SegmentedControl (toggle group): One of a few short options, side by side.
- Select: One answer from a known list of six or more, in a form.
- Slider: An amount that is chosen by eye, between two ends, when the exact figure matters little.
- Switch (toggle): A setting that is on or off, and changes at once.

## Feedback

- EmptyState (404): What is said where there is nothing yet, or nothing that matches.
- Loading: A part of the page that has not arrived, drawn with Skeleton.
    - Skeleton: The shape of something that has not arrived: some lines, a block or a circle.
- Notice (callout, alert, banner): A message that stays in the page: something to know, or that went wrong.
- SaveState (autosave, sync status): What happens with something that saves itself: saving, saved, waiting for a connection, or failed.
- Toast (snackbar): Says what is not seen, or gives back what was deleted.

## Structure

- Card: A part of the page that is read as one thing, on its own surface.
- Disclosure (accordion): Something that most people do not need, one press away.
- PageHeader: The top of a page: its title, and what can be done in it.
- Section (heading): A part of a page with its title, straight on the page.
- SplitView (master and detail): A list, and beside it the thing that is chosen in it.
- Tabs: Parts of the same thing, one at a time and in the same place.

## Floating

- ConfirmDialog (alert dialog): Asks before something that cannot be brought back.
- Dialog (modal): Something short that has to be finished, or left, before going on with the page.
- Menu (dropdown): A button that opens a short list of actions.
- Panel (drawer, sheet): The detail of something from the page, beside it.
- Popover: A button that opens something small beside it: what a word means, a few fields.
- Tooltip: A few words about something that is already understood without them.

## Lists

- Board (kanban): Things in columns by how far they are.
- Calendar (month view): A month with the plans of each day: appointments, deliveries, meals.
- FilterDates (date filter): A filter of a list by its days, from the first to the last one.
- FilterMenu: One filter of a list, or its order: a button that opens its options.
- Filters: The bar over a list: its search, its filters and its order.
- Gallery: Several pictures of one thing, small, that open large one after another.
- List (reorder, sortable): Things of the same kind, one under another, and in the order that a person gives them if it matters.
    - Row: One thing of a List.
    - Task: One thing of a List to tick off: something to do, to buy or to pack.
- Log (console, terminal output): Lines that keep arriving, such as what an application or a machine says.
    - LogLine: One line of a Log.
- Messages (chat, comments, thread): What people write to each other, from the first to the last.
    - Message: What somebody wrote, with who and when.
- Pick (row checkbox): Chooses one thing of a List or a Table, to do something with several at once.
- Schedule (timetable): One day by its hours, or several side by side: bookings, classes.
- SelectionBar (bulk actions): What can be done with several things at once.
- Table: Several things with the same facts, to compare them by columns.
    - TableGroup: A part of a Table, with its title: the rows of one month, or of one customer.
- Tiles (grid of cards): Things that are known by how they look, side by side.
    - Tile: One thing of a Tiles: its picture, its name, and little more.
- Timeline (history, audit trail): What has happened to one thing, or will happen, in its order.

## Charts

- BarChart: Amounts side by side: of a few days, or of separate things in order.
- Heatmap: When there is more and when less: days by hours, weeks by people.
- LineChart: How something changes over time: one line, or up to three to compare them.
- ShareBar (stacked bar, pie): The parts of a whole, and how large each one is.
- Sparkline: The course of something in the height of a line of text, without axis or figures.
- StateLine (uptime, sleep stages): In what state something was, moment by moment.

## Navigation

- AppShell (sidebar): The frame of an application: its navigation, always in the same place, and the page.
- Breadcrumbs: Where this page is, and the way to the ones above it.
- CommandPalette (⌘K): Goes anywhere, or does anything, by writing a part of its name.
- Contents (table of contents, on this page): The titles of a long page, with the one that is being read.
- PageNav (subnavigation): The few pages of one section, side by side: links that look like Tabs.
- Pagination: The pages of a long list, as links.
- PeriodNav: The week, the month or the year that is seen, and the ones beside it.
- SectionNav (documentation sidebar, page tree): The pages of a large section in a column, some of them inside others.
- SiteFooter: The end of a public site: its other pages, and what the law asks for.
- SiteHeader: The top of a public site: whose it is, its few pages, and what to do in it.
- Steps (stepper): How far a task of several pages has gone, and what is left.
- ThemeSwitch: Light, dark, or as the system says.

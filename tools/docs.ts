/**
 * Writes library/index.md and library/docs/ from the components themselves.
 * With --check it only says if they are old, for `make verify`.
 */
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { type Doc, type Prop, readDoc } from '../catalogue/src/lib/docs.ts';

const root = join(import.meta.dirname, '..');
const library = join(root, 'library');
const components = join(library, 'src/components');
const examples = join(root, 'catalogue/src/examples');
/** An agent reads the index every time: about four letters are a token. */
const INDEX_MAX = 10_000;

const read = (...path: string[]) => readFileSync(join(...path), 'utf8');

const sources = Object.fromEntries(
    readdirSync(components, { recursive: true, encoding: 'utf8' })
        .filter((file) => file.endsWith('.astro'))
        .map((file) => [file, read(components, file)]),
);
const names = readdirSync(components)
    .filter((file) => file.endsWith('.astro'))
    .map((file) => file.replace('.astro', ''))
    .sort();
const docs = names.map((name) => {
    const group = /group = '(\w+)'/.exec(read(examples, `${name}.astro`))?.[1];
    if (!group) throw new Error(`${name} has no group in its examples`);
    return { group, doc: readDoc(name, sources) };
});

const cell = (text: string) => text.replaceAll('|', '\\|').replaceAll('\n', ' ');

function table(props: Prop[]): string {
    const rows = props.map(
        ({ name, type, required, initial, text }) =>
            `| \`${name}\`${required ? ' (required)' : ''} | \`${cell(type)}\`${
                initial && !initial.startsWith('name') ? `, \`${initial}\` by default` : ''
            } | ${cell(text)} |`,
    );
    return ['| Prop | Type | |', '|---|---|---|', ...rows].join('\n');
}

/** Not every name that is not ours is an icon: some are of the project. */
const icons = new Map(
    ['aliases/aliases.ts', 'icons/index.ts'].flatMap((file) =>
        [
            ...read(library, 'node_modules/@lucide/astro/src', file).matchAll(
                /default as (\w+)\s*\} from '.*\/([\w-]+)'/g,
            ),
        ].map(([, name = '', path = '']) => [name, path] as const),
    ),
);

/** Everything that an example uses, so that it works as it is when it is copied. */
function importsOf(example: string): string {
    const used = [
        ...new Set(
            [...example.matchAll(/<([A-Z]\w+)|\bicon: ([A-Z]\w+)|icon=\{([A-Z]\w+)/g)].map(
                (match) => match[1] ?? match[2] ?? match[3] ?? '',
            ),
        ),
    ]
        .filter((one) => names.includes(one) || icons.has(one))
        .sort();
    return [
        // Each from its own file: from the package, `astro dev` reads its two thousand icons.
        ...used
            .filter((one) => !names.includes(one))
            .map((one) => `import ${one} from '@lucide/astro/icons/${icons.get(one)}';`),
        ...used
            .filter((one) => names.includes(one))
            .map((one) => `import ${one} from 'tategu/${one}.astro';`),
    ].join('\n');
}

function pageOf(doc: Doc): string {
    const {
        name,
        text,
        also: known,
        part,
        use,
        avoid,
        example,
        script,
        slots,
        props,
        types,
        element,
    } = doc;
    const also = element ? ` It also takes the attributes of \`<${element}>\`, and \`class\`.` : '';
    return [
        `# ${name}`,
        text,
        (known || part) &&
            [known && `Also known as: ${known}.`, part && `It goes inside ${part}.`]
                .filter(Boolean)
                .join(' '),
        `- **Use it:** ${use}\n- **Not for:** ${avoid}`,
        `\`\`\`astro\n---\n${importsOf(example)}\n---\n\n${example}\n\`\`\``,
        `## Props\n\n${also.trim()}${also ? '\n\n' : ''}${table(props)}`,
        ...types.map((type) => `### ${type.name}\n\n${table(type.props)}`),
        slots.length > 0 &&
            `## Slots\n\n${slots.map((slot) => `- \`${slot.name}\`: ${slot.text}`).join('\n')}`,
        script && `## With a script\n\n${script}`,
    ]
        .filter(Boolean)
        .join('\n\n')
        .concat('\n');
}

function themePage(): string {
    const css = read(library, 'src/styles/tokens.css');
    const required = [...css.slice(0, css.indexOf('*/')).matchAll(/^ \*\s+(--tg-[\w-]+) *(.*)$/gm)];
    const optional = css.slice(css.indexOf('[data-theme] {'), css.indexOf('@media'));
    // One of ours with the name of one of theirs would take its place, and nothing would say it.
    const twice = required.map(([, name]) => name).find((name) => optional.includes(`${name}:`));
    if (twice) throw new Error(`${twice} is a required token, and tokens.css gives it a value`);
    const example = read(root, 'catalogue/src/themes/plain.css')
        .replace(/^\/\*.*\*\/\n/, '')
        .replace("[data-theme='plain'] {", ':root {\n    color-scheme: light dark;');
    const classes = [
        ...read(library, 'src/styles/styles.css').matchAll(/^ {4}--(\w+)-([\w-]+):/gm),
    ];
    const of = (kind: string) =>
        classes.filter(([, one]) => one === kind).map(([, , name]) => `\`${name}\``);
    return `# Theme

The library gives the names, and each project gives the values, in one file.

\`\`\`css
/* global.css */
@import 'tailwindcss';
@import 'tategu/styles.css';
@import './theme.css';
\`\`\`

## Required

They have no default: without one a component looks broken, and \`tategu check\` says which.

| Token | What it is |
|---|---|
${required.map(([, name, text]) => `| \`${name}\` | ${text} |`).join('\n')}

Both modes go in one value, with \`light-dark()\`, and colours in \`oklch\`. ThemeSwitch chooses the mode; by hand, it is \`<html data-mode="dark">\` or \`light\`. A second theme, for the whole site or for one part of a page, goes in \`[data-theme='name']\` with the same names, also its fonts, on \`<html>\` or on that part. \`--font-mono\` of Tailwind is the font of the code.

## A complete theme

Change every value: it is a start, and not a look.

\`\`\`css
/* theme.css */
${example.trim()}
\`\`\`

## Tailwind classes

- Colours, as in \`bg-surface\`, \`text-muted\` or \`border-line\`: ${of('color').join(', ')}.
- \`font-body\` and \`font-title\`; \`rounded-control\`, \`rounded-box\` for what has more than one line, \`rounded-surface\` and \`rounded-float\`; \`shadow-raised\` and \`shadow-float\`.

## Your own text

- An application is read at 14 px, as its components: AppShell says it for all of its content. A site keeps the 16 px of the browser for its own text. If its fields and its lists should have them too, \`--tg-text-base: 1rem\` goes with the theme, in \`:root\` or \`[data-theme]\`: in a class of yours it would be lost under the next \`[data-theme]\`.
- The title of a page is of PageHeader. On a public site it has \`size="large"\`, and the one of its first page is yours: \`font-title text-4xl font-semibold tracking-tight text-balance\`.
- The title of a part of a page is of Section, with \`size="large"\` on a site.

## Your own colour

One that the library does not have, such as the one of a chart of the project: both modes in one value, and a name for Tailwind. Never \`dark:\`.

\`\`\`css
:root {
    --clay: light-dark(oklch(0.62 0.09 45), oklch(0.72 0.08 45));
}
@theme inline {
    --color-clay: var(--clay);
}
\`\`\`

## The font

Code and short codes use \`--font-mono\`, the one of Tailwind, when the theme gives it.

Figures that are compared have the same width. In some fonts that leaves a hole at each side of a comma: write "1,230.50" with \`font-variant-numeric: tabular-nums\` before you choose one, and look at its 0 and its 1 too.

## What a strict CSP and Astro ask of your own pieces

- A \`style\` in the HTML is blocked, also with a value from your data. Give it a \`data-\` with a short list of values and a rule for each one, or \`element.style.setProperty()\` in a script.
- A \`<style>\` of a page has a scope, and does not reach inside a component: give the component a \`class\`, and write the rule in the global CSS, or with \`:global()\`.
- \`require-trusted-types-for 'script'\` is one step more, and is not supported: Filters and \`refreshParts\` read the page that arrives with \`DOMParser\`. Nor use \`'strict-dynamic'\` with them: they start the scripts of that page again, and it would trust any of them. With \`'self'\`, hashes or a nonce, what is blocked stays blocked.
- What a script puts in the page has no scope either, and its styles have to be in the page already.
- On paper there is only the content: no navigation, no buttons, no filters. What else should not be there has \`print:hidden\`.

## Optional

Derived from the ones above. Change one only when what comes out is not right. The height of the controls is \`--tg-control-height\`, and the others follow it.

\`\`\`css
${optional
    .slice(optional.indexOf('{') + 2)
    .trimEnd()
    .replace(/^ {4}/gm, '')}
\`\`\`
`;
}

function indexPage(): string {
    const groups = [
        'Actions',
        'Details',
        'Forms',
        'Feedback',
        'Structure',
        'Floating',
        'Lists',
        'Charts',
        'Navigation',
    ];
    // Its first sentence: the rest is in its page.
    const line = ({ name, text, also }: Doc) =>
        `- ${name}${also ? ` (${also})` : ''}: ${/^.*?\.(?=\s|$)/.exec(text)?.[0] ?? text}`;
    // A piece of another one goes under it: it is not another thing to choose.
    const withParts = (doc: Doc) => [
        line(doc),
        ...docs.filter((one) => one.doc.part === doc.name).map((one) => `    ${line(one.doc)}`),
    ];
    return `# Tategu

UI components for Astro. Use them instead of writing your own, and read \`docs/<name>.md\` before you use one: it says when it is not the right one.

- Import each one: \`import Button from 'tategu/Button.astro'\`.
- Icons: \`pnpm add @lucide/astro\`, and \`import Plus from '@lucide/astro/icons/plus'\`.
- All the words are props, in the language of the project. A control always has its \`label\`.
- \`variant\` is how it looks, \`tone\` what it means, \`size\` how big. \`class\` is for its place, such as \`class="mt-4"\`, never to change its look.
- An error of the server goes in the \`error\` of its field, or in a Notice. What arrives late uses \`loading\`, or Loading as the \`slot="fallback"\` of a \`server:defer\` part.
- Put Toast once in the layout. A dialog, a panel or a menu is opened by a button, without a script.
- There is none for a map, a rating, a rich text editor or a tree of files: make it in the project, with the tokens. A language switch is a Menu with links, and what helps with a field is its \`hint\`.
- For your own pieces use the tokens as classes: \`bg-surface\`, \`text-muted\`, \`border-line\`, \`rounded-surface\`. See [theme](docs/theme.md).
- A layout, a search, a form with errors, a panel for the rows, parts that change, undo, signing in, a request of several pages, a shop, cookies: start from [recipes](recipes.md).
- Inside a component Astro takes out a space that is alone between two pieces: \`<Fact label="Paid">{day}{' '}{hour}</Fact>\`, and not \`{day} {hour}\`.
- They work with a strict CSP: \`security: { csp: true }\` in \`astro.config\`. With \`<ClientRouter />\`, see recipes.
- Run \`pnpm exec tategu check\` when you finish. An exception is a comment on the line before: \`tategu-allow: <rule> <reason>\`, with the rule that it printed.

One primary button in each view. Colour only when it means something. No box inside a box, no gradients, no badges on every row, no small capitals over a title. A button says what it does: "Send invite", not "Submit". Offer to undo instead of asking first.
${groups
    .map(
        (group) =>
            `\n## ${group}\n\n${docs
                .filter(({ group: own, doc }) => own === group && !doc.part)
                .flatMap(({ doc }) => withParts(doc))
                .join('\n')}\n`,
    )
    .join('')}`;
}

const files = new Map<string, string>([
    [join(library, 'index.md'), indexPage()],
    [join(library, 'docs/theme.md'), themePage()],
    ...docs.map(({ doc }): [string, string] => [join(library, `docs/${doc.name}.md`), pageOf(doc)]),
]);
const index = files.get(join(library, 'index.md')) ?? '';
if (index.length > INDEX_MAX)
    throw new Error(
        `index.md has ${index.length} letters, and ${INDEX_MAX} is the most. Shorten the first sentence of the comment of a component. The longest:\n${index
            .split('\n')
            .filter((line) => line.startsWith('- '))
            .sort((a, b) => b.length - a.length)
            .slice(0, 5)
            .join('\n')}`,
    );

mkdirSync(join(library, 'docs'), { recursive: true });
const extra = readdirSync(join(library, 'docs'))
    .map((file) => join(library, 'docs', file))
    .filter((file) => !files.has(file));
if (process.argv.includes('--check')) {
    const old = [...files].filter(([file, text]) => {
        try {
            return readFileSync(file, 'utf8') !== text;
        } catch {
            return true;
        }
    });
    const wrong = [...old.map(([file]) => file), ...extra].map((file) => relative(root, file));
    if (wrong.length > 0) {
        console.error(`Old docs: ${wrong.join(', ')}. Run: make docs`);
        process.exit(1);
    }
} else {
    for (const [file, text] of files) writeFileSync(file, text);
    for (const file of extra) rmSync(file);
    console.log(
        `${files.size} files, and an index of about ${Math.round(index.length / 4)} tokens`,
    );
}

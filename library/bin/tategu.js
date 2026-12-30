#!/usr/bin/env node
/**
 * `tategu check [folder...]`: looks for what makes a project leave the library.
 *
 * Missing tokens, raw colours and text that cannot be read are errors. The rest are guesses, so they are warnings.
 * An exception is a comment on the same line or the one before:
 *
 *     tategu-allow: <rule> <reason>
 *
 * The rule is the word that this command prints beside each thing it finds.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rulesOf, weakPairs } from './contrast.js';

const HOME = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const LAYERS = '@layer theme, base, components, utilities;';
const KINDS = new Set(['.astro', '.css', '.html', '.mdx', '.tsx', '.jsx', '.ts', '.js']);
const SKIPPED = new Set(['node_modules', 'dist', 'public', 'coverage']);

const COLOUR =
    /#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})\b|\b(?:rgba?|hsla?|hwb|oklch|oklab|lch|lab)\((?!\s*from\b)/gi;
/** Colours by their name, in what is a colour. */
const NAMED =
    /^\s*(?:white|black|red|green|blue|yellow|orange|purple|pink|gr[ae]y|brown|navy|teal|gold|silver)\b/i;
const PALETTE =
    'slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|taupe|mauve|mist|olive';
const PAINT =
    'bg|text|border(?:-[xytrblse])?|outline|ring|ring-offset|shadow|inset-shadow|fill|stroke|from|via|to|accent|caret|decoration|divide|placeholder';

/** What is written by hand and the library already has. */
const HAND_MADE = [
    [/<button\b(?![^>]*\btg-press\b)/g, 'Button, IconButton or Menu'],
    [/<select\b/g, 'Select or Combobox'],
    [/<textarea\b/g, 'Field with `multiline`'],
    [/<dialog\b/g, 'Dialog, ConfirmDialog or Panel'],
    [/<input\b(?=[^>]*type=["']checkbox)/g, 'Checkbox or Switch'],
    [/<input\b(?=[^>]*type=["']radio)/g, 'RadioGroup or SegmentedControl'],
    [/<input\b(?=[^>]*type=["']date["'])/g, 'DatePicker'],
    [/<input\b(?=[^>]*type=["']file)/g, 'FileUpload'],
    [
        /<input\b(?![^>]*type(?:=["']|=\{["'])(?:image|hidden|checkbox|radio|date["']|file|submit|button|range|color))/g,
        'Field',
    ],
    [/\brole=["'](?:tablist|tab)["']/g, 'Tabs'],
    [/\brole=["']menu["']/g, 'Menu'],
    [/\brole=["']switch["']/g, 'Switch'],
    [/\brole=["'](?:combobox|listbox)["']/g, 'Combobox'],
    [/\brole=["'](?:dialog|alertdialog)["']/g, 'Dialog or ConfirmDialog'],
    [/\brole=["']tooltip["']/g, 'Tooltip'],
];

/** Patterns that look as if nobody had decided. */
const SLOP = [
    [
        'transition-all',
        /\btransition-all\b|\btransition:\s*all\b/g,
        'Say what changes: transition-colors, transition-transform.',
    ],
    [
        'gradient',
        /\bbg-(?:linear|gradient|radial|conic)-|\b(?:linear|radial|conic)-gradient\(/g,
        'A flat colour. A gradient needs a reason.',
    ],
    ['gradient', /\bbg-clip-text\b|background-clip:\s*text/g, 'A title has one colour.'],
    [
        'glow',
        /\bshadow-\[0_0_|\bdrop-shadow-\[0_0_/g,
        'No glows. What floats has the shadow of the library.',
    ],
    [
        'side-stripe',
        /\bborder-[lrse]-(?:[3-9]|\[)/g,
        'No coloured stripe at the side. Use Notice for a message.',
    ],
    [
        'small-text',
        /\btext-\[(?:0?\.[0-6]\d*rem|(?:[1-9]|1[01])px)\]|\bfont-size:\s*(?:0?\.[0-6]\d*rem|(?:[1-9]|1[01])px)/g,
        'Nothing under 12 px.',
    ],
    [
        'eyebrow',
        /\buppercase\b(?=[^"'`]*\btracking-)|\btracking-(?:wide|wider|widest)\b(?=[^"'`]*\buppercase\b)/g,
        'No small spaced capitals over a title. Write it as a sentence, or take it out.',
    ],
    [
        'endless-motion',
        /\banimate-(?:pulse|bounce|ping|spin)\b/g,
        'Nothing moves alone. Use `loading`, Loading or `busyLabel`.',
    ],
    [
        'lift',
        /\bhover:(?:-translate-y|scale)-/g,
        'A card does not jump on hover. Change its background.',
    ],
    [
        'own-corner',
        /\brounded(?:-(?:[trbl]{1,2}|[se]{1,2}))?-(?:xs|sm|md|lg|[2-4]?xl|\[)/g,
        'The corners of the theme: rounded-control, rounded-box, rounded-surface.',
    ],
    [
        'own-shadow',
        /(?<!drop-|text-)\bshadow-(?:2xs|xs|sm|md|lg|xl|2xl|\[(?!0_0_))/g,
        'What rests has a line, border-line, or shadow-raised. Only what floats has shadow-float.',
    ],
    [
        'glass',
        /\bbackdrop-blur\b|\bbackdrop-filter:/g,
        'Glass only on what floats, and those are of the library: Menu, Panel, Toast.',
    ],
    [
        'dark-variant',
        /\bdark:(?=[a-z[-])/g,
        'A token has both modes with light-dark(). See docs/theme.md.',
    ],
    [
        'sparkle',
        /\b(?:Sparkles?|WandSparkles|Wand2?)\b(?=[^\n]*(?:lucide|\/>|aria-hidden))/g,
        'No sparkle for AI. Say what it does.',
    ],
    [
        'emoji',
        /[\u{1F300}-\u{1FAFF}\u{2728}\u{2705}\u{274C}\u{2B50}]/gu,
        'An icon of @lucide/astro, or nothing.',
    ],
    [
        'vague-text',
        /<(?:a|button|Button|Link)\b[^<]*>\s*(?:Submit|Click here|Learn more|Read more|Get started|OK|Enviar formulario|Haz clic aquí|Saber más)\s*</g,
        'Say what it does or where it goes, with its verb.',
    ],
    [
        'arrow-text',
        /[→➔➜›»]\s*<\/(?:a|Link|Button)>/g,
        'The text already says where it goes. Take the arrow out.',
    ],
];

/** `<Fact>{day} {hour}</Fact>`: with only a space between two pieces, Astro takes it out of a slot. */
const LOST_SPACE =
    /<[A-Z][\w.]*(?:[^<>{}]|\{(?:[^{}]|\{[^{}]*\})*\})*(?<!\/)>[^<>]*\}( +)(?=[{<])/g;

const CSP = [
    ['inline-style', /<[a-z][^>]*\sstyle=/g, 'A strict CSP blocks it. Use a class.'],
    [
        'inline-script',
        // Data, such as what a search engine reads of a product, does not run.
        /<script\b(?![^>]*\ssrc=)(?![^>]*\stype=["']application\/(?:ld\+)?json["'])[^>]*\b(?:is:inline|define:vars|set:html)\b/g,
        'A strict CSP blocks it. Use a normal <script>.',
    ],
];

const RULES = [
    ...new Set([
        'raw-colour',
        'missing-token',
        'contrast',
        'hand-made',
        ...CSP.map(([rule]) => rule),
        ...SLOP.map(([rule]) => rule),
        'lost-space',
        'own-class',
        'layers',
        'utility',
    ]),
];

function filesOf(path) {
    if (!statSync(path).isDirectory()) return [path];
    return readdirSync(path, { withFileTypes: true }).flatMap((entry) => {
        if (entry.name.startsWith('.') || SKIPPED.has(entry.name)) return [];
        const next = join(path, entry.name);
        // Where a link goes is not of this folder.
        if (entry.isSymbolicLink()) return [];
        if (entry.isDirectory()) return filesOf(next);
        return KINDS.has(extname(entry.name)) ? [next] : [];
    });
}

/** The same length and the same lines, without what is between. */
function blank(text) {
    return text.replace(/[^\n]/g, ' ');
}

/** What is style, what is written by hand in the page, and what is code. Each one as long as the file. */
function partsOf(file, source) {
    const plain = source
        .replace(/(?<![\w.*'"`])\/\*[\s\S]*?\*\//g, blank)
        .replace(/<!--[\s\S]*?-->/g, blank)
        .replace(/^\s*\/\/.*$/gm, blank)
        // In a page of text, code is only shown.
        .replace(file.endsWith('.mdx') ? /^(```+)[\s\S]*?^\1/gm : /$^/, blank);
    // A script has no page: only its classes and its tags, if it has them.
    if (/\.[tj]s$/.test(file)) return { css: '', page: '', all: plain };
    if (file.endsWith('.css')) return { css: plain, page: '', all: plain };
    let css = blank(plain);
    let page = plain.replace(/^---\n[\s\S]*?\n---$/m, blank);
    page = page.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/g, (all, open, body, _end, at) => {
        const from = at + open.length;
        css = css.slice(0, from) + body + css.slice(from + body.length);
        return blank(all);
    });
    page = page.replace(
        /(<script\b[^>]*>)([\s\S]*?)(<\/script>)/g,
        (_all, open, body, end) => open + blank(body) + end,
    );
    return { css, page, all: plain };
}

/** From its first letter only: tried from each one, a long file takes minutes. */
const SELECTOR = /(?<![^{};])[^{};]*(?=\{)/g;

function rawColours({ css, page, all }, report) {
    // Without what is not a colour: a file, a mask, and the names of a selector.
    const styles = css.replace(/url\([^)]*\)/g, blank).replace(SELECTOR, blank);
    for (const match of styles.matchAll(/(?<![\w-])([\w-]+)\s*:\s*([^;{}]+)/g)) {
        // Here is where they belong: the value of a token.
        if (match[1].startsWith('--')) continue;
        if (/mask/.test(match[1])) continue;
        const from = match.index + match[0].length - match[2].length;
        const named =
            /colou?r$|^(?:background|fill|stroke)$/.test(match[1]) && NAMED.exec(match[2]);
        if (named)
            report(
                'raw-colour',
                from,
                `${named[0].trim()}  Use a token, such as var(--tg-ink) for words or var(--tg-surface) for what is under them.`,
            );
        for (const colour of match[2].matchAll(COLOUR))
            report(
                'raw-colour',
                from + colour.index,
                `${colour[0]}…  Use a token, such as var(--tg-ink) for words or var(--tg-surface) for what is under them, or give it a name in your theme.`,
            );
    }
    const painted = new RegExp(
        `\\b(?:${PAINT})-(?:(?:${PALETTE})-\\d{2,3}|white|black|\\[(?:#|rgb|hsl|oklch)[^\\]]*\\])`,
        'g',
    );
    for (const match of all.matchAll(painted))
        report(
            'raw-colour',
            match.index,
            `${match[0]}  Use a token: bg-surface, text-muted, border-line, bg-accent, text-danger.`,
        );
    for (const match of page.matchAll(
        /\b(?:fill|stroke|stop-color|color|bgcolor)=["'{`]+([^"'`}]+)/g,
    ))
        if (match[1].search(COLOUR) === 0)
            report(
                'raw-colour',
                match.index,
                `${match[0]}"  Use currentColor and a class, such as text-muted.`,
            );
}

/** What a theme says that nobody could read. */
function contrast(css, base, report) {
    for (const { at, values } of rulesOf(css)) {
        if (!Object.keys(values).some((name) => name.startsWith('--tg-'))) continue;
        for (const { front, back, least, mode, ratio } of weakPairs({ ...base, ...values })) {
            const own = [front, back].find((name) => name in values);
            if (!own) continue;
            report(
                'contrast',
                css.indexOf(own, at),
                `${front} on ${back} has ${ratio}:1 in ${mode} mode, and needs ${least}:1.`,
            );
        }
    }
}

/** Only for the components of the library itself. */
function libraryRules(file, { css, page }, report) {
    if (file.endsWith('.css') && css.trim() && !css.trim().startsWith(LAYERS))
        report('layers', css.search(/\S/), `Start with ${LAYERS}`);
    for (const match of page.matchAll(/\bclass(?::list)?=(?:"([^"]*)"|\{\[?'([^']*)')/g)) {
        const wrong = (match[1] ?? match[2] ?? '')
            .split(/\s+/)
            .filter((name) => name && !name.startsWith('tg-'));
        if (wrong.length > 0)
            report(
                'utility',
                match.index,
                `${wrong.join(' ')}  Tailwind does not read node_modules: write it in the CSS, in a tg- class.`,
            );
    }
}

/** The `tg-` classes that the docs name. The others may change in any version. */
function publicClasses() {
    const docs = readdirSync(join(HOME, 'docs')).map((name) => join('docs', name));
    const text = [...docs, 'recipes.md'].map((name) => readFileSync(join(HOME, name), 'utf8'));
    return new Set(text.join('\n').match(/(?<!-)\btg-[\w-]+/g));
}

/** A rule of the project over a piece of a component. */
function ownClasses(css, names, report) {
    for (const selector of css.matchAll(SELECTOR))
        for (const { 0: match, 1: name, index } of selector[0].matchAll(/\.(tg-[\w-]+)/g))
            if (!names.has(name))
                report(
                    'own-class',
                    selector.index + index,
                    `${match}  It is of the inside of a component, and may change in any version. Use a token, a prop, or a \`class\` of yours for its place.`,
                );
}

function layersOfStyles(source, report) {
    for (const match of source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g))
        if (match[1].trim() && !match[1].trim().startsWith(LAYERS))
            report('layers', match.index, `Start the block with ${LAYERS}`);
}

/** The names that the library asks for, read from the comment that explains them. */
function requiredTokens() {
    const css = readFileSync(join(HOME, 'src/styles/tokens.css'), 'utf8');
    return [...css.slice(0, css.indexOf('*/')).matchAll(/^ \*\s+(--tg-[\w-]+)/gm)].map(
        ([, name]) => name,
    );
}

function check(paths, root = process.cwd()) {
    const found = [];
    const allowed = [];
    const isLibrary = readName(root) === 'tategu';
    const themes = [];
    const names = isLibrary ? new Set() : publicClasses();

    const files = paths.flatMap(filesOf).map((file) => {
        const source = readFileSync(file, 'utf8');
        return { file, source, parts: partsOf(file, source) };
    });
    // What the whole project has, before the theme of one part of it.
    const base = Object.assign(
        {},
        ...files.flatMap(({ parts }) =>
            rulesOf(parts.css)
                .filter(({ selector }) => /^:root$|^html$/.test(selector))
                .map(({ values }) => values)
                .reverse(),
        ),
    );

    for (const { file, source, parts } of files) {
        const lineOf = (at) => source.slice(0, at).split('\n').length;
        const name = relative(root, file);
        const mine = [];
        const add = (level) => (rule, at, message) =>
            mine.push({ level, rule, file: name, line: lineOf(at), message });
        const error = add('error');
        const warn = add('warning');

        if (parts.css.includes('--tg-')) themes.push(parts.css);
        rawColours(parts, error);
        for (const [rule, pattern, message] of CSP)
            for (const match of parts.page.matchAll(pattern))
                (isLibrary ? error : warn)(rule, match.index, message);
        if (isLibrary) {
            libraryRules(name, parts, error);
            if (!file.endsWith('.css')) layersOfStyles(source, error);
        } else {
            contrast(parts.css, base, error);
            ownClasses(parts.css, names, warn);
            for (const [pattern, instead] of HAND_MADE)
                for (const match of parts.page.matchAll(pattern))
                    warn('hand-made', match.index, `${match[0]}  The library has ${instead}.`);
            for (const match of file.endsWith('.astro') ? parts.page.matchAll(LOST_SPACE) : [])
                warn(
                    'lost-space',
                    match.index,
                    "Inside a component Astro takes out a space that is alone. Write {' '}.",
                );
            for (const [rule, pattern, message] of SLOP)
                for (const match of parts.all.matchAll(pattern))
                    warn(rule, match.index, `${match[0].trim().slice(0, 40)}  ${message}`);
        }

        const allows = [...source.matchAll(/tategu-allow:\s*([\w-]+)[ \t]*([^\n]*)/g)].map(
            (match) => ({
                rule: match[1],
                reason: match[2].replace(/\s*(?:\*\/\}?|-->).*$/, '').trim(),
                file: name,
                line: lineOf(match.index),
                isUsed: false,
            }),
        );
        for (const one of mine) {
            const allow = allows.find(
                ({ rule, line }) =>
                    rule === one.rule && (line === one.line || nextLine(source, line) === one.line),
            );
            if (allow) allow.isUsed = true;
            else found.push(one);
        }
        for (const allow of allows) {
            allowed.push(allow);
            if (!allow.reason)
                found.push({
                    ...allow,
                    level: 'error',
                    rule: 'no-reason',
                    message: `Say why: tategu-allow: ${allow.rule} <reason>`,
                });
            else if (!RULES.includes(allow.rule))
                found.push({
                    ...allow,
                    level: 'warning',
                    rule: 'unknown-rule',
                    message: `There is no rule called ${allow.rule}. They are: ${RULES.join(', ')}.`,
                });
            else if (!allow.isUsed)
                found.push({
                    ...allow,
                    level: 'warning',
                    rule: 'unused-allow',
                    message: `Nothing breaks ${allow.rule} here any more. Take it out.`,
                });
        }
    }

    if (!isLibrary) {
        const all = themes.join('\n');
        const required = requiredTokens();
        const missing = required.filter((token) => !new RegExp(`${token}\\s*:`).test(all));
        for (const [name, token] of [
            ...missing.map((token) => ['your theme', token]),
            ...missingOfEach(themes, base, required).filter(
                ([, token]) => !missing.includes(token),
            ),
        ])
            found.push({
                level: 'error',
                rule: 'missing-token',
                file: name,
                line: 0,
                message: `${token}  has no value in ${paths.map((path) => relative(root, path) || '.').join(', ')}. See node_modules/tategu/docs/theme.md.`,
            });
    }
    return { found, allowed };
}

/** Of several themes, what one of them forgot. One with only a few is for a part of the page, and takes the rest from around it. */
function missingOfEach(sheets, base, required) {
    const own = new Map();
    for (const { selector, values } of sheets.flatMap(rulesOf))
        for (const [name] of selector.matchAll(/\[data-theme[^\]]*\]/g))
            own.set(name, { ...own.get(name), ...values });
    return [...own]
        .filter(
            ([, values]) =>
                required.filter((token) => token in values).length > required.length / 2,
        )
        .flatMap(([name, values]) =>
            required
                .filter((token) => !(token in values) && !(token in base))
                .map((token) => [name, token]),
        );
}

/** The next one with something, after the comment. */
function nextLine(source, line) {
    const lines = source.split('\n');
    let next = line;
    // Several exceptions, one under the other, are for the same line.
    while (next < lines.length && (!lines[next].trim() || lines[next].includes('tategu-allow:')))
        next++;
    return next + 1;
}

function readName(folder) {
    const file = join(folder, 'package.json');
    return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).name : undefined;
}

/** What a file says, without the codes that would give orders to the terminal. */
const say = (line) => console.log(line.replace(/(?!\n)\p{Cc}/gu, ''));

function print({ found, allowed }) {
    const order = { error: 0, warning: 1 };
    found.sort(
        (a, b) =>
            order[a.level] - order[b.level] || a.file.localeCompare(b.file) || a.line - b.line,
    );
    for (const { level, rule, file, line, message } of found)
        say(`${file}${line ? `:${line}` : ''}  ${level}  ${rule}\n    ${message}`);
    const used = allowed.filter(({ reason }) => reason);
    if (used.length > 0) console.log(`\nExceptions (${used.length})`);
    for (const { file, line, rule, reason } of used) say(`    ${file}:${line}  ${rule}: ${reason}`);
    const errors = found.filter(({ level }) => level === 'error').length;
    console.log(`\n${errors} errors, ${found.length - errors} warnings`);
    return errors;
}

const [, , command, ...folders] = process.argv;
if (command === 'check') {
    const paths = (folders.length > 0 ? folders : ['src']).map((folder) => resolve(folder));
    const lost = paths.find((path) => !existsSync(path));
    if (lost) {
        console.error(`${lost} does not exist. Use: tategu check [folder...]`);
        process.exit(2);
    }
    process.exitCode = print(check(paths)) > 0 ? 1 : 0;
} else if (command) {
    console.error('Use: tategu check [folder...]');
    process.exitCode = 2;
}

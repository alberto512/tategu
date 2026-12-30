/** `tategu check`, run as a project does: in its own folder, with its own files. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { readLines } from '../library/src/scripts/form.ts';

const library = join(import.meta.dirname, '../library');
const theme = /```css\n\/\* theme\.css \*\/\n([\s\S]*?)```/.exec(
    readFileSync(join(library, 'docs/theme.md'), 'utf8'),
)?.[1];
const folders: string[] = [];
after(() => {
    for (const folder of folders) rmSync(folder, { recursive: true });
});

function check(files: Record<string, string>, name = 'house') {
    const folder = mkdtempSync(join(tmpdir(), 'tategu-'));
    folders.push(folder);
    const all = {
        'package.json': JSON.stringify({ name }),
        'src/theme.css': theme ?? '',
        ...files,
    };
    for (const [file, text] of Object.entries(all)) {
        mkdirSync(dirname(join(folder, file)), { recursive: true });
        writeFileSync(join(folder, file), text);
    }
    const { status, stdout } = spawnSync('node', [join(library, 'bin/tategu.js'), 'check'], {
        cwd: folder,
        encoding: 'utf8',
    });
    return { status, stdout };
}

test('the theme of the docs is complete, and a page made with the library is clean', () => {
    const page = `---
import Button from 'tategu/Button.astro';
---
<main class="bg-page text-ink"><a href="#top">Back to the list</a><Button>Save repair</Button></main>`;
    const { status, stdout } = check({ 'src/pages/index.astro': page });
    assert.match(stdout, /^\n0 errors, 0 warnings/);
    assert.equal(status, 0);
});

test('a token without a value is an error', () => {
    const { status, stdout } = check({
        'src/theme.css': (theme ?? '').replace(/--tg-focus:.*\n/, ''),
    });
    assert.match(stdout, /error {2}missing-token\n {4}--tg-focus/);
    assert.match(stdout, /1 errors/);
    assert.equal(status, 1);
});

test('of two themes, the one that forgot a token is named', () => {
    const plain = (theme ?? '').replace(':root', "[data-theme='day']");
    const { stdout } = check({
        'src/theme.css': plain,
        'src/night.css': plain.replace('day', 'night').replace(/--tg-focus:.*\n/, ''),
        'src/part.css': "[data-theme='quiet'] { --tg-accent: var(--tg-ink); }",
    });
    assert.match(stdout, /night.*error {2}missing-token\n {4}--tg-focus/);
    assert.match(stdout, /1 errors/);
});

test('a raw colour is an error, in a class, in the CSS and in an SVG', () => {
    const { status, stdout } = check({
        'src/a.astro':
            '<p class="text-gray-500">a</p>\n<svg fill="#ff0000"></svg>\n<style>\n.a { color: oklch(0.5 0.1 20); }\n</style>',
    });
    for (const line of [1, 2, 4])
        assert.match(stdout, new RegExp(`a\\.astro:${line} {2}error {2}raw-colour`));
    assert.equal(status, 1);
});

test('what the library has and slop are warnings, and do not stop', () => {
    const { status, stdout } = check({
        'src/a.astro':
            '<button>Save</button>\n<input type="date" />\n<div class="bg-linear-to-r uppercase tracking-wide"></div>\n<p style="top: 0">a</p>',
    });
    assert.match(stdout, /a\.astro:1 {2}warning {2}hand-made\n.*Button/);
    assert.match(stdout, /a\.astro:2 {2}warning {2}hand-made\n.*DatePicker/);
    for (const rule of ['gradient', 'eyebrow', 'inline-style'])
        assert.match(stdout, new RegExp(rule));
    assert.equal(status, 0);
});

test('an exception needs a reason and something to except, and is listed', () => {
    const { status, stdout } = check({
        'src/a.astro':
            '<!-- tategu-allow: hand-made a whole row is the button -->\n<button>Row</button>',
        'src/b.astro': '<!-- tategu-allow: hand-made -->\n<button>Row</button>',
        'src/d.astro': '<!-- tategu-allow: button it is a row -->\n<button>Row</button>',
        'src/c.astro': '<!-- tategu-allow: gradient there was one -->\n<p>a</p>',
    });
    assert.match(stdout, /a\.astro:1 {2}hand-made: a whole row is the button/);
    assert.match(stdout, /b\.astro:1 {2}error {2}no-reason/);
    assert.match(stdout, /d\.astro:1 {2}warning {2}unknown-rule\n.*hand-made/);
    assert.match(stdout, /c\.astro:1 {2}warning {2}unused-allow/);
    assert.equal(status, 1);
});

test('in the library, a style without its layers and a class of Tailwind are errors', () => {
    const { stdout } = check(
        { 'src/A.astro': '<p class="mt-4">a</p>\n<style is:global>\n.tg-a { top: 0; }\n</style>' },
        'tategu',
    );
    assert.match(stdout, /A\.astro:1 {2}error {2}utility/);
    assert.match(stdout, /A\.astro:2 {2}error {2}layers/);
});

test('what looks like a colour and is not does not stop', () => {
    const { status, stdout } = check({
        'src/a.astro':
            '<p>dark: it is only a word</p>\n<table><tbody><tr><td>OK</td></tr></tbody></table>\n<style>\n.a { fill: url(#fade); }\n.a:hover #add { opacity: 1; }\n.b { mask-image: linear-gradient(#000, transparent); }\n</style>\n<input type={"hidden"} name="id" />',
        'src/b.mdx': '```html\n<button>Save</button>\n```\n',
    });
    assert.doesNotMatch(stdout, /raw-colour|dark-variant|vague-text|hand-made/);
    assert.equal(status, 0);
});

test('a colour is found where it hides', () => {
    const { stdout } = check({
        'src/a.astro':
            "---\nconst tone = 'text-green-600';\n---\n<p class={tone}>a</p>\n<style>\n.a { color: red; background: white; }\n</style>",
        'src/b.tsx': 'export const B = () => <p className="bg-red-500">b</p>;',
    });
    for (const found of ['text-green-600', 'red  Use', 'white  Use', 'bg-red-500'])
        assert.ok(stdout.includes(found), found);
});

test('a theme that cannot be read is an error, in the mode where it happens', () => {
    const { status, stdout } = check({
        'src/theme.css': (theme ?? '').replace(
            /--tg-muted:.*\n/,
            '--tg-muted: light-dark(#999, oklch(0.72 0.008 230));\n',
        ),
    });
    assert.match(
        stdout,
        /theme\.css:\d+ {2}error {2}contrast\n {4}--tg-muted on --tg-page has 2\.\d:1 in light mode/,
    );
    assert.doesNotMatch(stdout, /dark mode/);
    assert.equal(status, 1);
});

test('the theme of one part of a page is judged over that of the whole page', () => {
    const { stdout } = check({
        'src/part.css': "[data-theme='night'] {\n    --tg-page: black;\n    --tg-surface: #111;\n}",
        'src/unknown.css':
            "[data-theme='far'] {\n    --tg-muted: color-mix(in oklab, red, blue);\n}",
    });
    assert.match(
        stdout,
        /part\.css:2 {2}error {2}contrast\n {4}--tg-ink on --tg-page has 1\.\d:1 in light mode/,
    );
    assert.doesNotMatch(stdout, /unknown\.css/);
});

test('corners and shadows by hand are warnings', () => {
    const { status, stdout } = check({
        'src/a.astro': `<Card title="One" class="rounded-xl"><p class="shadow-lg">a</p></Card>
<i class="rounded-full rounded-box shadow-raised"></i>`,
    });
    for (const rule of ['own-corner', 'own-shadow'])
        assert.equal(stdout.split(rule).length, 2, `${rule}\n${stdout}`);
    assert.equal(status, 0);
});

test('the lines of a Repeater are read in the order of the form', () => {
    const data = new FormData();
    const sent = [
        ['lines[4].text', 'Glue'],
        ['lines[4].price', '20'],
        ['other', 'x'],
        ['lines[0].text', 'Oil'],
        ['steps[2]', 'Sand'],
        ['lines[1].__proto__', 'bad'],
    ] as const;
    for (const [name, value] of sent) data.append(name, value);
    const lines = readLines(data, 'lines');
    assert.deepEqual(lines.slice(0, 2), [{ text: 'Glue', price: '20' }, { text: 'Oil' }]);
    assert.equal(Object.getPrototypeOf(lines[2]), Object.prototype);
    assert.deepEqual(readLines(data, 'steps'), [{ value: 'Sand' }]);
});

test('a file type is not the start of a comment', () => {
    const { stdout } = check({
        'src/a.astro':
            '<input type="hidden" accept="image/*" />\n<p class="text-red-500">a</p>\n<i title="*/" />',
    });
    assert.match(stdout, /a\.astro:2 {2}error {2}raw-colour/);
});

test('an accent that is only for buttons may be darker, when a theme says what a link has', () => {
    const own =
        "[data-theme='night'] { --tg-page: #101010; --tg-surface: #181818; --tg-accent: #c81e6b; ";
    const without = check({ 'src/part.css': `${own}}` });
    assert.match(without.stdout, /--tg-accent on --tg-page/);
    const { stdout } = check({ 'src/part.css': `${own}--tg-accent-ink: #e889b6; }` });
    assert.doesNotMatch(stdout, /--tg-(accent|mark) on/);
});

test('a rule over the inside of a component is found, and not over what the docs name', () => {
    const { status, stdout } = check({
        'src/global.css': '.tg-toasts { bottom: 9rem; }\n.tg-fill > .tg-press { color: red2; }\n',
    });
    assert.match(stdout, /own-class/);
    assert.match(stdout, /\.tg-toasts/);
    assert.doesNotMatch(stdout, /\.tg-(?:fill|press)/);
    assert.equal(status, 0);
});

test('a space that Astro takes out, and data that a CSP does not block', () => {
    const page = `---
import Fact from 'tategu/Fact.astro';
---
<script type="application/ld+json" is:inline set:html={JSON.stringify(piece)} />
<Fact label="Paid" onpick={() => go()} {...rest}>{day} {hour}</Fact>
<Fact label="Due">{day}{' '}{hour}</Fact>
<Fact label="By">{name} the carpenter</Fact>
<p><Star /> {day} {hour}</p>
<Card shown={many > 0} {...rest}><p>{day} {hour}</p></Card>
<script type='application/json' is:inline set:html={JSON.stringify(piece)} />`;
    const { status, stdout } = check({ 'src/pages/index.astro': page });
    assert.equal(status, 0);
    assert.equal(stdout.match(/lost-space/g)?.length, 1);
    assert.match(stdout, /index\.astro:5/);
    assert.doesNotMatch(stdout, /inline-script/);
});

test('a long file does not hold it for minutes, and cannot give orders to the terminal', () => {
    const began = Date.now();
    const { stdout } = check({
        'src/long.astro': `<p>${'word '.repeat(16_000)}</p>`,
        'src/image.ts': `export const image = '${'a'.repeat(80_000)}';`,
        'src/row.astro':
            '<!-- tategu-allow: hand-made \u001b[2Jthe row is the button -->\n<button>Row</button>',
    });
    assert.ok(Date.now() - began < 5_000);
    assert.match(stdout, /the row is the button/);
    assert.ok(!stdout.includes('\u001b'));
});

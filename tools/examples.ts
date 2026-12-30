/**
 * Every example of the docs and every recipe, with the same type check as a page: an agent copies them.
 * They name things of the project, such as `repairs`, which nobody has declared: only that is forgiven.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const catalogue = join(root, 'catalogue');
const folder = join(catalogue, '.astro/examples');
/** A variable, or one of the few pieces of a project that the examples name; and what comes out of them. */
const UNKNOWN =
    /Cannot find name '(?:[a-z]\w*|RepairList|Content|Prism)'|shorthand property '[a-z]|error TS70(?:06|31)/;

rmSync(folder, { recursive: true, force: true });
mkdirSync(folder, { recursive: true });

const pages = readdirSync(join(root, 'library/docs')).map((name) => join('docs', name));
let count = 0;
for (const page of [...pages, 'recipes.md']) {
    const text = readFileSync(join(root, 'library', page), 'utf8');
    const name = page.replace(/^docs\/|\.md$/g, '');
    for (const [at, match] of [...text.matchAll(/```(astro|ts)\n([\s\S]*?)```/g)].entries()) {
        const code = (match[2] ?? '').replace("'astro:content'", "'project:content'");
        writeFileSync(join(folder, `${name}-${at + 1}.${match[1]}`), code);
        count++;
    }
}
// What the recipes take from the project.
writeFileSync(
    join(folder, 'project.d.ts'),
    `declare module '../lib/*';\ndeclare module '../scripts/*';\ndeclare module '../layouts/*' {\n    const Layout: (props: Record<string, unknown>) => unknown;\n    export default Layout;\n}\n`,
);
// The types of `astro:content` come from the collections, and the catalogue has none.
writeFileSync(
    join(folder, 'collections.d.ts'),
    `declare module 'project:content' {
    interface Entry { id: string; data: { title: string; topics: string[] } }
    export function getCollection(name: string): Promise<Entry[]>;
    export function render(entry: Entry): Promise<{ Content: (props: object) => unknown; headings: import('astro').MarkdownHeading[] }>;
}
`,
);
writeFileSync(
    join(folder, 'tsconfig.json'),
    JSON.stringify({
        extends: '../../tsconfig.json',
        include: ['../types.d.ts', './*'],
        exclude: [],
    }),
);

const { stdout, stderr } = spawnSync(
    'pnpm',
    ['exec', 'tsc', '--noEmit', '--runExternalCode', '--pretty', 'false', '-p', folder],
    { cwd: catalogue, encoding: 'utf8' },
);
const wrong = `${stdout}${stderr}`
    .split('\n')
    .filter((line) => /error TS/.test(line))
    .filter((line) => !UNKNOWN.test(line));
for (const line of wrong) console.error(line);
console.log(`${count} examples, ${wrong.length} wrong`);
process.exitCode = wrong.length > 0 ? 1 : 0;

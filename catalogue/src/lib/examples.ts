import type { AstroComponentFactory } from 'astro/runtime/server/index.js';
import { type Doc, readDoc } from './docs';

export type Status = 'draft' | 'approved';

interface Examples {
    default: AstroComponentFactory;
    status: Status;
    group: (typeof groups)[number];
}

export interface Example {
    name: string;
    note?: string;
    /** How high its place is before it is there. */
    tall?: 'menu' | 'panel';
    /** Its frame has a line, as a window. */
    edges: boolean;
    code: string;
}

/** From the simplest to what holds the others. */
export const groups = [
    'Actions',
    'Details',
    'Forms',
    'Feedback',
    'Structure',
    'Floating',
    'Lists',
    'Charts',
    'Navigation',
] as const;

const modules = import.meta.glob<Examples>('../examples/*.astro', { eager: true });
const code = import.meta.glob<string>('../examples/*.astro', {
    eager: true,
    query: '?raw',
    import: 'default',
});
const library = import.meta.glob<string>('../../../library/src/components/**/*.astro', {
    eager: true,
    query: '?raw',
    import: 'default',
});
const sources = Object.fromEntries(
    Object.entries(library).map(([path, source]) => [path.split('/components/')[1] ?? '', source]),
);

/** IconButton → icon-button: how it is written in the address and in the names. */
export const slugOf = (name: string) => name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();

function dedent(text: string): string {
    const lines = text.split('\n');
    const indent = Math.min(
        ...lines.filter((line) => line.trim()).map((line) => line.search(/\S/)),
    );
    return lines
        .map((line) => line.slice(indent))
        .join('\n')
        .trim();
}

/** Each <Example> of a file, with the code that is inside it. */
function read(source: string): Example[] {
    return [...source.matchAll(/^<Example ([^>]*)>\n([\s\S]*?)\n<\/Example>/gm)].map(
        ([, head = '', body = '']) => ({
            name: /name="([^"]+)"/.exec(head)?.[1] ?? '',
            note: /note="([^"]+)"/.exec(head)?.[1],
            tall: /tall="menu"/.test(head)
                ? 'menu'
                : /\btall\b(?!=)/.test(head.replace(/"[^"]*"/g, ''))
                  ? 'panel'
                  : undefined,
            edges: /\b(edges|full)\b/.test(head.replace(/"[^"]*"/g, '')),
            code: dedent(body),
        }),
    );
}

export const components = Object.entries(modules)
    .map(([path, module]) => {
        const name = /(\w+)\.astro$/.exec(path)?.[1] ?? '';
        return {
            name,
            slug: slugOf(name),
            status: module.status,
            group: module.group,
            Examples: module.default,
            examples: read(code[path] ?? ''),
        };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

export const docOf = (name: string): Doc => readDoc(name, sources);

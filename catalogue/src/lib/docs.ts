/** Reads what each component says about itself: its first comment and its props. */
export interface Prop {
    name: string;
    type: string;
    required: boolean;
    initial?: string;
    text: string;
}

export interface Doc {
    name: string;
    text: string;
    /** What other libraries call it, for who looks for that name. */
    also?: string;
    /** The component that it is a piece of. */
    part?: string;
    use: string;
    avoid: string;
    example: string;
    script?: string;
    slots: { name: string; text: string }[];
    props: Prop[];
    /** What the lists of its props are made of, such as the items of a Menu. */
    types: { name: string; props: Prop[] }[];
    /** The native element whose attributes it also takes. */
    element?: string;
}

/** The text between two brackets, from the first one after `from`. */
function between(source: string, from: number, open: string, close: string): string {
    const start = source.indexOf(open, from);
    let depth = 0;
    for (let at = start; at < source.length; at++) {
        if (source[at] === open) depth++;
        else if (source[at] === close && --depth === 0) return source.slice(start + 1, at);
    }
    return '';
}

const uncomment = (text: string) =>
    text
        .split('\n')
        .map((line) => line.replace(/^\s*\*? ?/, ''))
        .join('\n')
        .trim();

function membersOf(
    body: string,
): { comment: string; name: string; type: string; required: boolean }[] {
    const members = [];
    const pattern = /(?:\/\*\*([\s\S]*?)\*\/\s*)?(?:'([\w:-]+)'|(\w+))(\?)?:\s*/y;
    let at = 0;
    while (at < body.length) {
        const space = /\s*/y;
        space.lastIndex = at;
        space.exec(body);
        pattern.lastIndex = space.lastIndex;
        const match = pattern.exec(body);
        if (!match) break;
        let depth = 0;
        let end = pattern.lastIndex;
        for (; end < body.length; end++) {
            const letter = body[end] ?? '';
            if ('{([<'.includes(letter)) depth++;
            else if ('})]'.includes(letter) || (letter === '>' && body[end - 1] !== '=')) depth--;
            else if (letter === ';' && depth === 0) break;
        }
        members.push({
            comment: uncomment(match[1] ?? ''),
            name: match[2] ?? match[3] ?? '',
            type: body
                .slice(pattern.lastIndex, end)
                .replace(/\s+/g, ' ')
                .replace(/^\| /, '')
                .trim(),
            required: !match[4],
        });
        at = end + 1;
    }
    return members;
}

/** `sources` are the files of the library's components, by their path from that folder. */
export function readDoc(name: string, sources: Record<string, string>): Doc {
    const source = sources[`${name}.astro`];
    if (!source) throw new Error(`${name} is not a component`);
    const [, front = ''] = source.split(/^---$/m);
    const comment = uncomment(/\/\*\*([\s\S]*?)\*\//.exec(front)?.[1] ?? '');
    const [text = '', ...tags] = comment.split(/^@/m);
    const tag = (key: string) =>
        tags
            .filter((one) => one.startsWith(`${key} `) || one.startsWith(`${key}\n`))
            .map((one) => one.slice(key.length).trim());

    const initials = Object.fromEntries(
        [...between(front, front.indexOf('const {'), '{', '}').matchAll(/(\w+) = ([^,\n]+),/g)].map(
            (match) => [match[1], match[2]],
        ),
    );

    let element: string | undefined;
    const props: Prop[] = [];
    const seen = new Set<string>();
    const omitted = new Set<string>();
    const add = (file: string, type: string, only?: Set<string>) => {
        const from = file.search(new RegExp(`interface ${type}\\b`));
        if (from < 0) return;
        const head = file.slice(from, file.indexOf('{', from));
        for (const { comment: about, name: key, type: value, required } of membersOf(
            between(file, from, '{', '}'),
        )) {
            if (seen.has(key) || omitted.has(key) || key === 'class') continue;
            if (only && !only.has(key)) continue;
            seen.add(key);
            props.push({ name: key, type: value, required, initial: initials[key], text: about });
        }
        for (const [, keys = ''] of head.matchAll(
            /Omit<(?!\s*HTMLAttributes)[^,]*?(?:<[^>]*>)?,([^>]*)>/g,
        ))
            for (const [, key = ''] of keys.matchAll(/'([\w-]+)'/g)) omitted.add(key);
        if (!only) element ??= /HTMLAttributes<'(\w+)'>/.exec(head)?.[1];

        for (const [, base = ''] of head.matchAll(/\b(\w+Props)\b/g))
            if (base !== type && base !== 'ComponentProps') add(partWith(base), base, only);
        // Some of the props of another one, also through a `type Day = ComponentProps<…>`.
        for (const [, base = '', keys = ''] of head.matchAll(
            /Pick<\s*(?:ComponentProps<typeof )?(\w+)>?,([^>]*)>/g,
        )) {
            const alias = new RegExp(`type ${base} = ComponentProps<typeof (\\w+)>`).exec(
                file,
            )?.[1];
            const picked = new Set([...keys.matchAll(/'([\w-]+)'/g)].map(([, key = '']) => key));
            add(sources[`${alias ?? base}.astro`] ?? '', 'Props', picked);
        }
        const whole = head.replace(/Pick<[^>]*>?,[^>]*>/g, '');
        for (const [, base = ''] of whole.matchAll(/ComponentProps<typeof (\w+)>/g))
            add(sources[`${base}.astro`] ?? '', 'Props', only);
    };
    const partWith = (type: string) =>
        Object.values(sources).find((one) => one.includes(`export interface ${type}`)) ?? '';
    add(front, 'Props');

    const types: Doc['types'] = [];
    const describeType = (type: string) => {
        for (const [, one = ''] of type.matchAll(/\b([A-Z]\w+)\b/g)) {
            const from = front.search(new RegExp(`interface ${one}\\b`));
            if (from < 0 || types.some(({ name: known }) => known === one)) continue;
            const members = membersOf(between(front, from, '{', '}')).map(
                ({ comment: about, ...member }) => ({ ...member, text: about }),
            );
            types.push({ name: one, props: members });
            for (const member of members) describeType(member.type);
        }
    };
    for (const prop of props) describeType(prop.type);

    return {
        name,
        text: text.trim(),
        also: tag('also')[0],
        part: tag('part')[0],
        use: tag('use').join(' '),
        avoid: tag('avoid').join(' '),
        example: tag('example').join('\n\n'),
        script: tag('script').join('\n\n') || undefined,
        slots: tag('slot').map((one) => {
            const [slot = '', ...words] = one.replace(/^(\w+) - /, '$1 ').split(' ');
            return { name: slot, text: words.join(' ') };
        }),
        props,
        types,
        element,
    };
}

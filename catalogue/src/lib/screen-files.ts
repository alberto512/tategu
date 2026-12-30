const sources = import.meta.glob<string>('../screens/*.{astro,ts}', {
    eager: true,
    query: '?raw',
    import: 'default',
});
const pages = import.meta.glob<string>('./screens.ts', {
    eager: true,
    query: '?raw',
    import: 'default',
})['./screens.ts'];

/** The file of a screen, and after it the ones that it is made of. Not the ones that only have invented data. */
export function filesOf(slug: string): { name: string; code: string }[] {
    const screen = new RegExp(`slug: '${slug}',[\\s\\S]*?Screen: (\\w+)`).exec(pages ?? '')?.[1];
    const names = new Set([`${screen}.astro`]);
    for (const name of names) {
        const code = sources[`../screens/${name}`] ?? '';
        for (const [, part] of code.matchAll(/from '\.\/(\w+\.astro)'/g)) if (part) names.add(part);
        for (const [, script] of code.matchAll(/^\s*import '\.\/([\w-]+)';/gm))
            names.add(`${script}.ts`);
    }
    return [...names].flatMap((name) => {
        const code = sources[`../screens/${name}`];
        return code ? [{ name, code: code.trim() }] : [];
    });
}

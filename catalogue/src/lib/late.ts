/** How what arrives late behaves, chosen in the bar. */
export type Load = 'slow' | 'fails' | undefined;

export function readLoad(text: string | null): Load {
    return text === 'slow' || text === 'fails' ? text : undefined;
}

/** For a server island: how long it takes, and until when it fails. */
export const lateness = (load: Load) => ({
    seconds: load === 'slow' ? 2.5 : load === 'fails' ? 1 : 0,
    failsUntil: load === 'fails' ? Date.now() + 4000 : 0,
});

/** It waits, or it fails, as it was asked to. */
export async function beLate({ seconds, failsUntil }: ReturnType<typeof lateness>): Promise<void> {
    await new Promise((done) => setTimeout(done, seconds * 1000));
    if (Date.now() < failsUntil) throw new Error('It fails on purpose, to show what happens then');
}

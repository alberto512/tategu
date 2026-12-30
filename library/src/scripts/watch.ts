/**
 * A page that is watched: it asks again only while it is seen, and at once when the person
 * comes back. The recipe "A page that is watched" says what to do with it.
 */
/** What takes more than this has not arrived. */
const LATE_MS = 15_000;
const alive = new Set<string>();
/** What does not arrive now: there is one message for all. */
const failing = new Set<string>();

/**
 * Asks each so many seconds. `ask` says if it arrived, or 'done'. It stops then, or when `id` is not in the page any more.
 * `say` is told if everything that is watched has arrived.
 */
export function watch(
    id: string,
    seconds: number,
    ask: () => Promise<boolean | 'done'>,
    say: (isUpToDate: boolean) => void,
): void {
    if (alive.has(id)) return;
    alive.add(id);
    let timer = 0;
    let isAsking = false;
    const tell = (hasArrived: boolean) => {
        if (hasArrived) failing.delete(id);
        else failing.add(id);
        say(failing.size === 0);
    };
    const next = async () => {
        clearTimeout(timer);
        if (isAsking || document.visibilityState === 'hidden') return;
        if (!document.getElementById(id)) return stop();
        isAsking = true;
        const late = new Promise<false>((done) => setTimeout(done, LATE_MS, false));
        const asked = (async () => ask())().catch(() => false);
        const answer = await Promise.race([asked, late]);
        isAsking = false;
        if (answer === 'done') return stop();
        // Slower while it fails: the server may be the one that needs it.
        timer = window.setTimeout(next, seconds * 1000 * (answer ? 1 : 3));
        tell(Boolean(answer));
    };
    const stop = () => {
        alive.delete(id);
        document.removeEventListener('visibilitychange', next);
        tell(true);
    };
    document.addEventListener('visibilitychange', next);
    timer = window.setTimeout(next, seconds * 1000);
}

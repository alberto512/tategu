/** Who a CommandPalette or a Combobox asks: a server that searches, or a file with everything. */

/** An address that ends in `.json` is a file. Nobody searches in it: whoever asks does. */
export const isFile = (src: string) => new URL(src, location.href).pathname.endsWith('.json');

/** A file is the same for every question. */
const files = new Map<string, Promise<Answer>>();

// biome-ignore lint/suspicious/noExplicitAny: whatever the project answers.
type Answer = any[];

async function read(url: URL, signal?: AbortSignal): Promise<Answer> {
    const response = await fetch(url, { signal, headers: { accept: 'application/json' } });
    if (!response.ok) throw new Error(String(response.status));
    const answer: unknown = await response.json();
    if (!Array.isArray(answer)) throw new Error('The answer is not a list');
    return answer.filter((one) => typeof one === 'object' && one !== null);
}

export function askSource(src: string, query: string, signal: AbortSignal): Promise<Answer> {
    const url = new URL(src, location.href);
    if (!isFile(src)) {
        url.searchParams.set('q', query);
        return read(url, signal);
    }
    const known = files.get(url.href) ?? read(url);
    files.set(url.href, known);
    // The next time it is asked again.
    known.catch(() => files.delete(url.href));
    return known;
}

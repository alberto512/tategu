/** What two texts have in common, line by line, and inside each line that changed. */

export interface Piece {
    text: string;
    changed: boolean;
}
export interface Side {
    number: number;
    pieces: Piece[];
}
/** `same` has both, and the others one or two of them. */
export interface Line {
    same: boolean;
    before?: Side;
    after?: Side;
}
export interface Part {
    folded: boolean;
    lines: Line[];
}

/** More cells than this are not compared one by one: it would take seconds. */
const MOST = 1_000_000;
/** In one line: there may be hundreds of them. */
const MOST_WORDS = 100_000;
/** Two lines with less than this in common are not one that changed. */
const LIKE = 0.4;

type Step<T> = { before?: T; after?: T };

/** The steps from one list to another, with as much in common as there can be. */
function stepsOf<T>(a: T[], b: T[], most = MOST): Step<T>[] {
    let start = 0;
    while (start < a.length && start < b.length && a[start] === b[start]) start++;
    let end = 0;
    while (end < a.length - start && end < b.length - start && a.at(-1 - end) === b.at(-1 - end))
        end++;
    const [from, to] = [a.slice(start, a.length - end), b.slice(start, b.length - end)];
    const both = (one: T): Step<T> => ({ before: one, after: one });
    return [
        ...a.slice(0, start).map(both),
        ...(from.length * to.length <= most ? middleOf(from, to) : betweenOf(from, to, most)),
        ...a.slice(a.length - end).map(both),
    ];
}

/** All of them against all of them. */
function middleOf<T>(a: T[], b: T[]): Step<T>[] {
    const width = b.length + 1;
    const most = new Uint32Array((a.length + 1) * width);
    const at = (row: number, column: number) => most[row * width + column] ?? 0;
    for (let row = a.length - 1; row >= 0; row--)
        for (let column = b.length - 1; column >= 0; column--)
            most[row * width + column] =
                a[row] === b[column]
                    ? at(row + 1, column + 1) + 1
                    : Math.max(at(row + 1, column), at(row, column + 1));
    const steps: Step<T>[] = [];
    let [i, j] = [0, 0];
    while (i < a.length && j < b.length) {
        if (a[i] === b[j]) steps.push({ before: a[i++], after: b[j++] });
        else if (at(i + 1, j) >= at(i, j + 1)) steps.push({ before: a[i++] });
        else steps.push({ after: b[j++] });
    }
    while (i < a.length) steps.push({ before: a[i++] });
    while (j < b.length) steps.push({ after: b[j++] });
    return steps;
}

/** Too many: what is only once in each one holds them together, and what is between is compared. */
function betweenOf<T>(a: T[], b: T[], most: number): Step<T>[] {
    const placeOf = (all: T[]) => {
        const places = new Map<T, number>();
        for (const [index, one] of all.entries()) places.set(one, places.has(one) ? -1 : index);
        return places;
    };
    const places = placeOf(b);
    const pairs: { from: number; to: number; before?: number }[] = [];
    for (const [one, from] of placeOf(a)) {
        const to = places.get(one) ?? -1;
        if (from >= 0 && to >= 0) pairs.push({ from, to });
    }
    pairs.sort((one, other) => one.from - other.from);
    // The longest row of them that is in the same order in both.
    const ends: number[] = [];
    for (const [index, pair] of pairs.entries()) {
        let [low, high] = [0, ends.length];
        while (low < high) {
            const middle = (low + high) >> 1;
            if ((pairs[ends[middle] ?? 0]?.to ?? 0) < pair.to) low = middle + 1;
            else high = middle;
        }
        if (low > 0) pair.before = ends[low - 1];
        ends[low] = index;
    }
    const held: { from: number; to: number }[] = [];
    for (let at = ends.at(-1); at !== undefined; at = pairs[at]?.before) {
        const pair = pairs[at];
        if (pair) held.push(pair);
    }
    held.reverse();
    if (held.length === 0)
        return [...a.map((before) => ({ before })), ...b.map((after) => ({ after }))];
    const steps: Step<T>[] = [];
    let [i, j] = [0, 0];
    for (const { from, to } of [...held, { from: a.length, to: b.length }]) {
        for (const step of stepsOf(a.slice(i, from), b.slice(j, to), most)) steps.push(step);
        if (from < a.length) steps.push({ before: a[from], after: b[to] });
        [i, j] = [from + 1, to + 1];
    }
    return steps;
}

/** Words, spaces, and each sign alone. What is seen as one letter is not cut: accents, emoji, flags. */
const WORDS =
    /[\p{L}\p{N}\p{M}_]+|\s+|\p{RI}{2}|\p{ExtPict}[\p{M}\p{EMod}]*(?:\u200d\p{ExtPict}[\p{M}\p{EMod}]*)*|./gsu;
const wordsOf = (text: string) => text.match(WORDS) ?? [];

/** How much of the longer one is in the other, in any order: from 0 to 1, and fast. */
function likenessOf(one: string[], other: string[]): number {
    const counts = new Map<string, number>();
    let [all, most, shared] = [0, 0, 0];
    for (const word of one)
        if (word.trim()) {
            counts.set(word, (counts.get(word) ?? 0) + 1);
            most += word.length;
        }
    for (const word of other)
        if (word.trim()) {
            all += word.length;
            const left = counts.get(word) ?? 0;
            if (left > 0) shared += word.length;
            counts.set(word, left - 1);
        }
    return shared / Math.max(all, most, 1);
}

/** Two lines word by word, or nothing when they are two different ones. */
function piecesOf(before: string[], after: string[]): { before: Piece[]; after: Piece[] } | null {
    const steps = stepsOf(before, after, MOST_WORDS);
    const isBoth = (step: Step<string>) => step.before !== undefined && step.after !== undefined;
    const shared = steps
        .filter(isBoth)
        .reduce((sum, one) => sum + (one.before ?? '').trim().length, 0);
    const lengthOf = (words: string[]) => words.reduce((sum, one) => sum + one.trim().length, 0);
    const length = Math.max(lengthOf(before), lengthOf(after));
    if (shared < length * LIKE) return null;
    const sideOf = (side: 'before' | 'after') => {
        const pieces: Piece[] = [];
        for (const step of steps) {
            const text = step[side];
            if (text === undefined) continue;
            const last = pieces.at(-1);
            const changed = !isBoth(step);
            if (last?.changed === changed) last.text += text;
            // A space between two that changed is a part of what changed.
            else if (last?.changed && !text.trim()) last.text += text;
            else pieces.push({ text, changed });
        }
        for (const [index, piece] of pieces.entries()) {
            const next = pieces[index + 1];
            const space = piece.changed ? piece.text.slice(piece.text.trimEnd().length) : '';
            if (!next || !space || space === piece.text) continue;
            piece.text = piece.text.slice(0, -space.length);
            next.text = space + next.text;
        }
        return pieces;
    };
    return { before: sideOf('before'), after: sideOf('after') };
}

const plain = (text: string): Piece[] => [{ text, changed: false }];

/** The lines that went and the ones that came, each one beside the one that it became. */
function pairsOf(gone: string[], come: string[], from: number, to: number): Line[] {
    const lines: Line[] = [];
    let next = 0;
    const alone = (until: number) => {
        for (; next < until; next++)
            lines.push({
                same: false,
                after: { number: to + next, pieces: plain(come[next] ?? '') },
            });
    };
    const words = come.map(wordsOf);
    for (const [index, text] of gone.entries()) {
        const own = wordsOf(text);
        // The one that is the most like it, and not very far.
        const near = words
            .slice(next, next + 12)
            .map((other, index) => ({ at: next + index, likeness: likenessOf(own, other) }))
            .filter(({ likeness }) => likeness > LIKE)
            .sort((one, other) => other.likeness - one.likeness);
        let at = -1;
        let pieces: ReturnType<typeof piecesOf> = null;
        for (const one of near) {
            at = one.at;
            // The same words in another order are not the same line.
            pieces = piecesOf(own, words[at] ?? []);
            if (pieces) break;
        }
        const before = { number: from + index, pieces: pieces?.before ?? plain(text) };
        if (!pieces) {
            lines.push({ same: false, before });
            continue;
        }
        alone(at);
        lines.push({ same: false, before, after: { number: to + at, pieces: pieces.after } });
        next = at + 1;
    }
    alone(come.length);
    return lines;
}

/** All the lines, in parts: around each change, and what is the same and far from any. */
export function partsOf(before: string, after: string, around = 3): Part[] {
    const lines: Line[] = [];
    let [gone, come] = [[] as string[], [] as string[]];
    let [from, to] = [1, 1];
    const close = () => {
        // One by one: there may be more than a call takes.
        for (const line of pairsOf(gone, come, from, to)) lines.push(line);
        from += gone.length;
        to += come.length;
        [gone, come] = [[], []];
    };
    const linesOf = (text: string) =>
        text ? text.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n') : [];
    for (const step of stepsOf(linesOf(before), linesOf(after))) {
        if (step.before !== undefined && step.after !== undefined) {
            close();
            const pieces = plain(step.before);
            lines.push({
                same: true,
                before: { number: from++, pieces },
                after: { number: to++, pieces },
            });
        } else if (step.before !== undefined) gone.push(step.before);
        else come.push(step.after ?? '');
    }
    close();

    const changes = lines.flatMap(({ same }, index) => (same ? [] : [index]));
    let next = 0;
    const parts: Part[] = [];
    for (const [index, line] of lines.entries()) {
        while ((changes[next] ?? Number.POSITIVE_INFINITY) < index - around) next++;
        const folded = (changes[next] ?? Number.POSITIVE_INFINITY) > index + around;
        const last = parts.at(-1);
        if (last?.folded === folded) last.lines.push(line);
        else parts.push({ folded, lines: [line] });
    }
    // To hide two lines behind a button takes the room of the two.
    return parts.map((part) => (part.lines.length < 4 ? { ...part, folded: false } : part));
}

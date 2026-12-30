/** What Diff compares, without a page. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { partsOf } from '../library/src/components/parts/diff.ts';

const linesOf = (before: string, after: string) =>
    partsOf(before, after).flatMap(({ lines }) => lines);
const textOf = (before: string, after: string, side: 'before' | 'after') =>
    linesOf(before, after)
        .flatMap((line) => line[side] ?? [])
        .map(({ pieces }) => pieces.map(({ text }) => text).join(''))
        .join('\n');

test('a long text with two changes says only those two, and soon', () => {
    const before = Array.from({ length: 2003 }, (_, index) => `line ${index}`);
    const after = [...before];
    after[0] = 'the first one';
    after[2002] = 'the last one';
    const start = performance.now();
    const lines = linesOf(before.join('\n'), after.join('\n'));
    assert.equal(lines.filter(({ same }) => same).length, 2001);
    assert.ok(performance.now() - start < 1000);
});

test('what is seen as one letter is not cut', () => {
    const [line] = linesOf('the flag 🇪🇸 of cafe\u0301 one', 'the flag 🇫🇷 of cafe\u0301 one');
    assert.ok(line?.before?.pieces.some(({ text }) => text === '🇪🇸'));
    assert.ok(line?.after?.pieces.some(({ text }) => text === '🇫🇷'));
});

test('each side gives back its own text', () => {
    let seed = 7;
    const next = (most: number) => {
        seed = (seed * 1103515245 + 12345) % 2147483648;
        return Math.floor((seed / 2147483648) * most);
    };
    const words = ['a', 'b ', 'e\u0301', '👨‍👩‍👧', ' ', 'x', '.'];
    const some = () =>
        Array.from({ length: 1 + next(6) }, () =>
            Array.from({ length: next(5) }, () => words[next(words.length)]).join(''),
        ).join('\n');
    for (let round = 0; round < 3000; round++) {
        const [before, after] = [`${some()}\nend`, `${some()}\nend`];
        assert.equal(textOf(before, after, 'before'), before);
        assert.equal(textOf(before, after, 'after'), after);
    }
});

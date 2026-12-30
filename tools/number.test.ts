/** What people write as a number, and what is found when they search. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fold } from '../library/src/scripts/fold.ts';
import { readNumber } from '../library/src/scripts/number.ts';

test('a number is read as it was written', () => {
    const all: [string, string | undefined, number | null][] = [
        ['12,5', 'en', 12.5],
        ['12.5', 'es', 12.5],
        ['1.234,50', undefined, 1234.5],
        ['1 234,5', 'fr', 1234.5],
        ["1'234.5", 'de-CH', 1234.5],
        ['1.234.567', undefined, 1234567],
        ['−5', 'en', -5],
        // Two numbers, and the language of the page says which.
        ['1.500', 'es', 1500],
        ['1,500', 'en', 1500],
        ['1.500', 'en', 1.5],
        ['1.500', undefined, 1.5],
        ['0,500', 'en', 0.5],
        ['1.500', 'not a language', 1.5],
        ['٥', 'ar', 5],
        ['١٬٢٣٤٫٥', 'ar', 1234.5],
        ['２０', 'ja', 20],
        ['1,2.3,4', 'en', null],
        ['five', 'en', null],
        ['', 'en', null],
    ];
    for (const [text, locale, number] of all)
        assert.equal(readNumber(text, locale), number, `${text} in ${locale}`);
});

test('what is searched without its marks is found', () => {
    assert.equal(fold('Álamo'), fold('alamo'));
    assert.equal(fold('أحمد'), fold('احمد'));
    assert.equal(fold('שָׁלוֹם'), fold('שלום'));
    // In others a mark is a letter.
    assert.notEqual(fold('मीठा'), fold('मठा'));
});

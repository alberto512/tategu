/** Letters that are not another one with a mark. */
const ALONE: Record<string, string> = {
    ø: 'o',
    ł: 'l',
    đ: 'd',
    ð: 'd',
    ı: 'i',
    ß: 'ss',
    æ: 'ae',
    œ: 'oe',
    þ: 'th',
};

/** Without accents, capitals or apostrophes: "Álamo" is found with "ala". */
export function fold(text: string): string {
    return (
        text
            .normalize('NFD')
            // In other scripts a mark is a letter: without it, two months of Thai are the same.
            .replace(
                /(?<=[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Arabic}\p{Script=Hebrew}])\p{M}+/gu,
                '',
            )
            .replace(/['’ʼ`´]/g, '')
            .toLowerCase()
            .replace(/[øłđðıßæœþ]/g, (letter) => ALONE[letter] ?? letter)
            .normalize('NFC')
            .trim()
    );
}

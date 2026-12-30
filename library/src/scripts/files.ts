/** What a file has to be: its type and its size. FileUpload and FileButton. */
const MB = 1_000_000;

/** As the browser reads `accept`: .pdf, image/*, application/pdf. */
function isAccepted(file: File, accept: string): boolean {
    const rules = accept
        .toLowerCase()
        .split(',')
        .map((rule) => rule.trim())
        .filter(Boolean);
    const name = file.name.toLowerCase();
    const type = file.type.toLowerCase();
    return (
        rules.length === 0 ||
        rules.some((rule) => {
            if (rule.startsWith('.')) return name.endsWith(rule);
            return rule.endsWith('/*') ? type.startsWith(rule.slice(0, -1)) : type === rule;
        })
    );
}

/** Why a file is not taken, with its name before, or nothing. The words are in `data-*` of `root`. */
export function refusalOf(file: File, input: HTMLInputElement, root: HTMLElement): string {
    const { max, sizeMessage = '', typeMessage = '' } = root.dataset;
    const isRight = isAccepted(file, input.accept);
    if (isRight && !(max && file.size > Number(max) * MB)) return '';
    return [file.name, isRight ? sizeMessage : typeMessage].filter(Boolean).join(': ');
}

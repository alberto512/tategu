import type { Page } from '@playwright/test';

/**
 * Two rules as strong as each other, of two components and on one element: the one that is
 * loaded last wins, and in each project that is another one. The rule of the component that
 * is outside needs one class more.
 */
export const tiesIn = (page: Page) =>
    page.evaluate(() => {
        type Weight = [number, number, number];
        type Rule = {
            /** As it is written, and as it is without what somebody does with the pointer. */
            text: string;
            still: string;
            /** `::before`, or nothing. */
            piece: string;
            weight: string;
            home: string;
            style: Map<string, string>;
            box: string;
        };
        const rules: Rule[] = [];
        const add = (one: Weight, other: Weight): Weight => [
            one[0] + other[0],
            one[1] + other[1],
            one[2] + other[2],
        ];
        const strongest = (all: Weight[]): Weight =>
            all
                .sort((one, other) => one[0] - other[0] || one[1] - other[1] || one[2] - other[2])
                .at(-1) ?? [0, 0, 0];
        /** Where the bracket that opens here is closed. */
        const endOf = (text: string, from: number) => {
            let depth = 0;
            for (let at = from; at < text.length; at++) {
                if ('(['.includes(text[at] ?? '')) depth++;
                if (')]'.includes(text[at] ?? '') && --depth === 0) return at;
            }
            return text.length;
        };
        /** At its commas, and not at the ones inside `:is(…)`. */
        const split = (text: string) => {
            const parts = [''];
            for (let at = 0; at < text.length; at++) {
                const end = '(['.includes(text[at] ?? '') ? endOf(text, at) : at;
                if (text[at] === ',') parts.push('');
                else parts[parts.length - 1] += text.slice(at, end + 1);
                at = end;
            }
            return parts.map((part) => part.trim());
        };
        /** As a browser does it: `:is()` is as strong as the strongest that it has. */
        const weigh = (text: string): Weight => {
            const [piece] = /^(::[\w-]+|[.#][\w-]+|:[\w-]+|\[|[a-z][\w-]*|.)/i.exec(text) ?? [''];
            if (!piece) return [0, 0, 0];
            const hasMore = piece === '[' || text[piece.length] === '(';
            const start = piece === '[' ? 0 : piece.length;
            const end = hasMore ? endOf(text, start) + 1 : piece.length;
            const inside = hasMore ? text.slice(start + 1, end - 1) : '';
            const rest = weigh(text.slice(end));
            if (/^:(is|not|has)$/.test(piece))
                return add(rest, strongest(split(inside).map(weigh)));
            if (piece === ':where') return rest;
            if (piece.startsWith('::') || /^[a-z]/i.test(piece)) return add(rest, [0, 0, 1]);
            if (piece.startsWith('#')) return add(rest, [1, 0, 0]);
            if (/^[.:[]/.test(piece)) {
                const of = / of (.*)$/.exec(inside)?.[1];
                return add(add(rest, [0, 1, 0]), of ? strongest(split(of).map(weigh)) : [0, 0, 0]);
            }
            return rest;
        };
        /** Without what each browser calls in two ways. A shorthand with `var()` reads as empty. */
        const flat = (style: CSSStyleDeclaration) =>
            new Map(
                [...style].map((name) => [
                    name
                        .replace('inline-start', 'left')
                        .replace('inline-end', 'right')
                        .replace('block-start', 'top')
                        .replace('block-end', 'bottom'),
                    style.getPropertyValue(name) || style.cssText,
                ]),
            );
        const read = (list: CSSRuleList, layer: string, box: string) => {
            for (const rule of list) {
                if (rule instanceof CSSStyleRule) {
                    if (layer !== 'components') continue;
                    const style = flat(rule.style);
                    for (const text of split(rule.selectorText)) {
                        const names = text.match(/\.tg-[a-z]+/g) ?? [];
                        const home = [...new Set(names)].sort().join('');
                        const piece = /::[\w-]+(\(.*\))?$/.exec(text)?.[0] ?? '';
                        const still = text
                            .slice(0, text.length - piece.length)
                            .replace(
                                /:(hover|active|focus|focus-visible|focus-within)(?![\w-])/g,
                                '',
                            )
                            .replace(/:(is|not|has)\([\s,]*\)/g, '');
                        if (home)
                            rules.push({
                                text,
                                still,
                                piece,
                                weight: weigh(text).join(),
                                home,
                                style,
                                box,
                            });
                    }
                } else if (rule instanceof CSSLayerBlockRule)
                    read(rule.cssRules, layer ? `${layer}.${rule.name}` : rule.name, box);
                else if (rule instanceof CSSMediaRule && matchMedia(rule.conditionText).matches)
                    read(rule.cssRules, layer, box);
                else if (rule instanceof CSSSupportsRule && CSS.supports(rule.conditionText))
                    read(rule.cssRules, layer, box);
                else if (rule instanceof CSSContainerRule)
                    read(rule.cssRules, layer, rule.conditionText);
            }
        };
        for (const { cssRules } of document.styleSheets) read(cssRules, '', '');
        /** Where there is little room and where there is much are never the same place. */
        const isNever = (one: string, other: string) => {
            const side = (text: string) => (text.includes('>') ? 1 : text.includes('<') ? -1 : 0);
            return side(one) * side(other) < 0;
        };
        const all = [
            document,
            ...[...document.querySelectorAll('template')].map((one) => one.content),
        ];
        const found = new Map<string, Element[]>();
        const placesOf = (selector: string): Element[] => {
            const known = found.get(selector);
            if (known) return known;
            let places: Element[] = [];
            try {
                places = all.flatMap((root) => [...root.querySelectorAll(selector || '*')]);
            } catch {
                // This browser does not know it.
            }
            found.set(selector, places);
            return places;
        };
        const worn = new Map<Element, Rule[]>();
        for (const rule of rules)
            for (const element of placesOf(rule.still))
                if (/(^|\s)tg-/.test(element.getAttribute('class') ?? ''))
                    worn.set(element, [...(worn.get(element) ?? []), rule]);
        const ties = new Set<string>();
        for (const own of worn.values()) {
            own.forEach((one, index) => {
                for (const other of own.slice(index + 1)) {
                    if (one.weight !== other.weight || one.home === other.home) continue;
                    if (one.piece !== other.piece || isNever(one.box, other.box)) continue;
                    const both = [...one.style].filter(
                        ([name, value]) => (other.style.get(name) ?? value) !== value,
                    );
                    if (both.length)
                        ties.add(
                            `${[one.text, other.text].sort().join(' and ')}: ${both.map(([name]) => name).join(', ')}`,
                        );
                }
            });
        }
        return [...ties];
    });

/**
 * What makes the browser look at the whole page again when one thing changes: with a
 * thousand rows, half a second for each press. What `:has()` finds is written in a property
 * of the element itself, and the ones inside read it.
 */
export const heavyIn = (page: Page) =>
    page.evaluate(() => {
        const found: string[] = [];
        /** Without what is inside `:has(…)`, that is given back. */
        const cut = (text: string) => {
            const inside: string[] = [];
            let rest = text;
            for (let at = rest.indexOf(':has('); at >= 0; at = rest.indexOf(':has(')) {
                let depth = 1;
                let end = at + 5;
                while (depth > 0 && end < rest.length) {
                    if (rest[end] === '(') depth++;
                    if (rest[end] === ')') depth--;
                    end++;
                }
                inside.push(rest.slice(at + 5, end - 1));
                rest = `${rest.slice(0, at)}¬${rest.slice(end)}`;
            }
            return { inside, rest };
        };
        const read = (rules: CSSRuleList) => {
            for (const rule of rules) {
                if (rule instanceof CSSStyleRule && rule.selectorText.includes('.tg-'))
                    for (const text of rule.selectorText.split(/,(?![^(]*\))/)) {
                        const { inside, rest } = cut(text);
                        if (inside.length === 0) continue;
                        const after = rest.slice(rest.lastIndexOf('¬') + 1);
                        const last = after
                            .split(/[\s>~+]+(?![^(]*\))/)
                            .slice(1)
                            .at(-1);
                        const isAny =
                            after.includes('::details-content') ||
                            (last !== undefined && !/[.#[]|^\w/.test(last));
                        if (isAny || inside.some((one) => one.includes(':hover')))
                            found.push(text.trim());
                    }
                if ('cssRules' in rule) read(rule.cssRules as CSSRuleList);
            }
        };
        for (const { cssRules } of document.styleSheets) read(cssRules);
        return found;
    });

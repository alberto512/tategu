/** The arithmetic of the charts. It runs in the server: the page only gets what is drawn. */
export interface Scale {
    /** From the top to the bottom, always at the same distance. */
    ticks: number[];
    /** Where a value is, in hundredths from the top. */
    at: (value: number) => number;
}

const STEPS = [1, 2, 2.5, 5];

/** Round numbers that hold all the values: 0, 50, 100, and not 0, 47, 94. */
export function scaleOf(values: number[], isFromZero: boolean, lines = 4): Scale {
    const all = values.filter(Number.isFinite);
    let low = Math.min(...all, ...(isFromZero || all.length === 0 ? [0] : []));
    let high = Math.max(...all, ...(isFromZero ? [0] : []), low);
    if (low === high) {
        high += Math.abs(high) || 1;
        if (!isFromZero) low -= Math.abs(low) || 1;
    }
    // The round step that leaves the least empty space, with about as many lines as asked.
    const range = high - low;
    const power = 10 ** Math.floor(Math.log10(range / lines));
    const firstOf = (step: number) => Math.floor(low / step + 1e-9);
    const lastOf = (step: number) => Math.ceil(high / step - 1e-9);
    const count = (step: number) => lastOf(step) - firstOf(step);
    const steps = [1, 10].flatMap((ten) => STEPS.map((one) => one * power * ten));
    const fit = steps.filter(
        (one) => count(one) >= Math.max(2, lines - 1) && count(one) <= lines + 1,
    );
    const step = (fit.length > 0 ? fit : steps.filter((one) => count(one) <= lines + 1)).reduce(
        (best, one) => (count(one) * one < count(best) * best - 1e-9 ? one : best),
    );
    const from = firstOf(step);
    const to = lastOf(step);
    const ticks = Array.from({ length: to - from + 1 }, (_, index) =>
        Number(((to - index) * step).toPrecision(12)),
    );
    const top = to * step;
    const size = (to - from) * step;
    return { ticks, at: (value) => round(((top - value) / size) * 100) };
}

export const round = (value: number) => Math.round(value * 100) / 100;

type Point = [x: number, y: number];

/** Straight from one to the next: a soft line draws values that are not there. */
const lineOf = (points: Point[]) =>
    points.map(([x, y], index) => `${index ? 'L' : 'M'}${x} ${y}`).join('');

/** One line, or several when there are days without a value. With `floor`, what is under it. */
export function pathOf(values: (number | null)[], at: Scale['at'], floor?: number): string {
    const last = Math.max(1, values.length - 1);
    const runs: Point[][] = [[]];
    values.forEach((value, index) => {
        if (value === null) runs.push([]);
        else runs.at(-1)?.push([round((index / last) * 100), at(value)]);
    });
    return runs
        .filter((run) => run.length > 0)
        .map((run) => {
            const line = lineOf(run);
            if (floor === undefined) return run.length === 1 ? `${line}h0.01` : line;
            return `${line}L${run.at(-1)?.[0]} ${floor}L${run[0]?.[0]} ${floor}Z`;
        })
        .join('');
}

/** What is between two lines: along the high one, and back along the low one. */
export function bandOf(ends: ([low: number, high: number] | null)[], at: Scale['at']): string {
    const last = Math.max(1, ends.length - 1);
    const runs: [x: number, low: number, high: number][][] = [[]];
    ends.forEach((one, index) => {
        if (one === null) runs.push([]);
        else runs.at(-1)?.push([round((index / last) * 100), at(one[0]), at(one[1])]);
    });
    return (
        runs
            .filter((run) => run.length > 0)
            // One alone has no width: it gets a little.
            .map(([first, ...others]): (typeof runs)[number] =>
                first && others.length === 0
                    ? [-0.75, 0.75].map((by) => [
                          Math.min(100, Math.max(0, first[0] + by)),
                          first[1],
                          first[2],
                      ])
                    : ([first, ...others] as (typeof runs)[number]),
            )
            .map((run) => {
                const back = run.toReversed().map(([x, low]) => `L${x} ${low}`);
                return `${lineOf(run.map(([x, , high]) => [x, high]))}${back.join('')}Z`;
            })
            .join('')
    );
}

/** What is between two lines, in two parts: where the first is over the second, and where it is under. */
export function betweenOf(
    [first = [], second = []]: (number | null)[][],
    at: Scale['at'],
): [over: string, under: string] {
    const last = Math.max(1, first.length - 1);
    const runs: [x: number, first: number, second: number][][] = [[]];
    first.forEach((a, index) => {
        const b = second[index] ?? null;
        if (a === null || b === null) {
            runs.push([]);
            return;
        }
        const run = runs.at(-1);
        const before = run?.at(-1);
        const x = (index / last) * 100;
        // Where they cross, it goes from one part to the other.
        if (before && (before[1] - before[2]) * (a - b) < 0) {
            const [d, e] = [Math.abs(before[1] - before[2]), Math.abs(a - b)];
            const part = d / (d + e);
            const y = before[1] + (a - before[1]) * part;
            run?.push([before[0] + (x - before[0]) * part, y, y]);
        }
        run?.push([x, a, b]);
    });
    const draw = (low: 1 | 2) =>
        runs
            .filter((run) => run.length > 1)
            .map((run) => {
                const high = lineOf(
                    run.map((one) => [round(one[0]), at(Math.max(one[1], one[2]))]),
                );
                const back = run.toReversed().map((one) => `L${round(one[0])} ${at(one[low])}`);
                return `${high}${back.join('')}Z`;
            })
            .join('');
    const isOver = (sign: 1 | -1) =>
        runs.some((run) => run.some((one) => (one[1] - one[2]) * sign > 0));
    return [isOver(1) ? draw(2) : '', isOver(-1) ? draw(1) : ''];
}

/** Which of many names are written: as many as fit, always with the same distance, and the last one.
 * With `among`, fewer of the ones that are there already. */
export function namesShown(count: number, most: number, among?: Set<number>): Set<number> {
    const all = among ? [...among] : Array.from({ length: count }, (_, at) => count - 1 - at);
    const step = Math.max(1, Math.ceil(all.length / most));
    return new Set(all.filter((_, at) => at % step === 0));
}

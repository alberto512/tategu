/**
 * The values of a chart, under the pointer, the finger or the arrows of the keyboard.
 * They are read from its own table, which is there for whoever does not see it.
 */
import { whenAdded } from './face';
import { isFirst } from './once';

const CHART = '[data-tg-chart]';
const MOVES: Record<string, (at: number, last: number) => number> = {
    ArrowRight: (at) => at + 1,
    ArrowUp: (at) => at + 1,
    ArrowLeft: (at) => at - 1,
    ArrowDown: (at) => at - 1,
    PageUp: (at) => at + 7,
    PageDown: (at) => at - 7,
    Home: () => 0,
    End: (_at, last) => last,
};

interface Seen {
    plot: HTMLElement;
    rows: HTMLTableRowElement[];
    names: string[];
    index: number;
}

/** What lasts less than a finger or a pointer can hit is found from a little further. */
const NEAR_PX = { mouse: 5, touch: 12 };

const kindOf = (chart: Element) => chart.getAttribute('data-tg-chart');

/** From where to where a row of a StateLine goes, in hundredths. */
const endsOf = ({ dataset }: HTMLElement) => [Number(dataset.from), Number(dataset.to)] as const;

/** Where the row is that is spoken of, in hundredths. */
function placeOf(chart: Element, rows: HTMLElement[], index: number): number {
    const row = rows[index];
    if (kindOf(chart) === 'states' && row) {
        const [from, to] = endsOf(row);
        return (from + to) / 2;
    }
    return kindOf(chart) === 'line'
        ? (index / Math.max(1, rows.length - 1)) * 100
        : ((index + 0.5) / rows.length) * 100;
}

/** The state that is there, or a very short one that is almost there. */
function stateAt(rows: HTMLElement[], at: number, width: number, near: number): number {
    const reach = (near / width) * 100;
    const [closest] = rows
        .map((row, index) => {
            const [from, to] = endsOf(row);
            return { index, size: to - from, away: Math.abs(at - (from + to) / 2) };
        })
        .filter(({ size, away }) => size < reach * 2 && away <= reach)
        .sort((one, other) => one.away - other.away);
    if (closest) return closest.index;
    const index = rows.findIndex((row) => at <= endsOf(row)[1]);
    return index < 0 ? rows.length - 1 : index;
}

const charts = new WeakMap<Element, Seen>();

function chartOf(target: EventTarget | null): Element | null {
    return target instanceof Element && target.closest('[data-tg-plot]')
        ? target.closest(CHART)
        : null;
}

function line(text: string, name?: string): HTMLElement {
    const row = document.createElement('p');
    if (name) {
        const label = document.createElement('span');
        label.textContent = name;
        row.append(label);
    }
    row.append(text);
    return row;
}

function show(chart: Element, index: number): void {
    const seen = charts.get(chart);
    const row = seen?.rows[index];
    const tip = chart.querySelector<HTMLElement>('[data-tg-tip]');
    if (!seen || !row || !tip) return;
    if (seen.index === index && !tip.hidden) return;
    seen.index = index;
    const { plot, rows, names } = seen;
    const [label, ...cells] = [...row.cells];
    const x = placeOf(chart, rows, index);

    tip.replaceChildren(
        line(label?.textContent ?? ''),
        // Where there is none, there is nothing to say.
        ...cells.flatMap((cell, at) =>
            cell.textContent === '–' && cells.length > 1
                ? []
                : line(cell.textContent ?? '', cells.length > 1 ? names[at] : undefined),
        ),
    );
    tip.hidden = false;
    tip.style.setProperty('--tg-tip-x', `${x}%`);
    tip.toggleAttribute('data-before', x > 55);
    plot.ariaValueNow = String(index + 1);
    plot.ariaValueText = `${label?.textContent}: ${cells
        .map((cell, at) =>
            cells.length > 1 ? `${names[at]} ${cell.textContent}` : cell.textContent,
        )
        .join(', ')}`;

    plot.dataset.active = '';
    const cursor = plot.querySelector('[data-tg-cursor]');
    cursor?.setAttribute('x1', `${x}%`);
    cursor?.setAttribute('x2', `${x}%`);
    plot.querySelectorAll('[data-tg-dot]').forEach((dot, at) => {
        const y = cells[at]?.dataset.at;
        dot.toggleAttribute('data-none', y === undefined);
        dot.setAttribute('cx', `${x}%`);
        if (y !== undefined) dot.setAttribute('cy', `${y}%`);
    });
    for (const old of plot.querySelectorAll('[data-over]')) old.removeAttribute('data-over');
    plot.querySelector(`[data-tg-column="${index}"]`)?.setAttribute('data-over', '');
}

function hide(chart: Element): void {
    const plot = charts.get(chart)?.plot;
    const tip = chart.querySelector<HTMLElement>('[data-tg-tip]');
    if (!plot || !tip) return;
    tip.hidden = true;
    delete plot.dataset.active;
    for (const old of plot.querySelectorAll('[data-over]')) old.removeAttribute('data-over');
}

if (isFirst('charts')) {
    whenAdded(CHART, (chart) => {
        const plot = chart.querySelector<HTMLElement>('[data-tg-plot]');
        const table = chart.querySelector('table');
        if (!plot || !table) return;
        const rows = [...(table.tBodies[0]?.rows ?? [])];
        const names = [...table.querySelectorAll('thead th')].map((one) => one.textContent ?? '');
        charts.set(chart, { plot, rows, names, index: rows.length - 1 });
    });

    for (const type of ['pointermove', 'pointerdown'] as const)
        document.addEventListener(type, (event) => {
            const chart = chartOf(event.target);
            const seen = chart && charts.get(chart);
            if (!chart || !seen) return;
            const { left, width } = seen.plot.getBoundingClientRect();
            const isTurned = getComputedStyle(seen.plot).direction === 'rtl';
            const part = (event.clientX - left) / width;
            const at = isTurned ? 1 - part : part;
            const last = seen.rows.length - 1;
            const near = event.pointerType === 'mouse' ? NEAR_PX.mouse : NEAR_PX.touch;
            const index =
                kindOf(chart) === 'line'
                    ? Math.round(at * last)
                    : kindOf(chart) === 'states'
                      ? stateAt(seen.rows, at * 100, width, near)
                      : Math.floor(at * (last + 1));
            show(chart, Math.min(last, Math.max(0, index)));
        });
    document.addEventListener('pointerout', (event) => {
        const chart = chartOf(event.target);
        if (!chart || event.pointerType === 'touch') return;
        if (chartOf(event.relatedTarget) === chart) return;
        if (!chart.querySelector(':focus-visible')) hide(chart);
    });
    // With a finger it stays until something else is pressed.
    document.addEventListener('pointerdown', ({ target }) => {
        const chart = chartOf(target);
        for (const plot of document.querySelectorAll('[data-tg-plot][data-active]')) {
            const other = plot.closest(CHART);
            if (other && other !== chart) hide(other);
        }
    });
    document.addEventListener('focusin', ({ target }) => {
        const chart = chartOf(target);
        const seen = chart && charts.get(chart);
        if (chart && seen?.plot.matches(':focus-visible')) show(chart, seen.index);
    });
    document.addEventListener('focusout', ({ target }) => {
        const chart = chartOf(target);
        if (chart) hide(chart);
    });
    document.addEventListener('keydown', (event) => {
        const chart = chartOf(event.target);
        const seen = chart && charts.get(chart);
        if (!chart || !seen) return;
        if (event.key === 'Escape') hide(chart);
        const move = MOVES[event.key];
        if (!move || event.altKey || event.metaKey || event.ctrlKey) return;
        event.preventDefault();
        const last = seen.rows.length - 1;
        const isTurned = getComputedStyle(seen.plot).direction === 'rtl';
        const turned = { ArrowRight: seen.index - 1, ArrowLeft: seen.index + 1 }[event.key];
        const to = isTurned && turned !== undefined ? turned : move(seen.index, last);
        show(chart, Math.min(last, Math.max(0, to)));
    });
}

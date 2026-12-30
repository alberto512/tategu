import { isFirst } from './once';

/** The buttons of a PeriodNav that are not links: they only say where to go. */
export interface StepDetail {
    /** -1 for the one before, 1 for the next, 0 for the one of today. */
    step: number;
}

if (isFirst('periods')) {
    document.addEventListener('click', ({ target }) => {
        const button =
            target instanceof Element
                ? target.closest<HTMLElement>('button[data-tg-period-step]')
                : undefined;
        if (!button?.closest('.tg-period')) return;
        const step = Number(button.dataset.tgPeriodStep);
        button.dispatchEvent(
            new CustomEvent<StepDetail>('tg-step', { bubbles: true, detail: { step } }),
        );
    });
}

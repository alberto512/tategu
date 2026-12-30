import { isFirst } from './once';

/** A button that stays pressed. Everything listens on the document. */
export interface ToggleDetail {
    pressed: boolean;
}

if (isFirst('toggles')) {
    document.addEventListener('click', ({ target }) => {
        const button =
            target instanceof Element ? target.closest<HTMLElement>('[data-tg-toggle]') : null;
        if (!button) return;
        const pressed = button.ariaPressed !== 'true';
        button.ariaPressed = String(pressed);
        button.dispatchEvent(
            new CustomEvent<ToggleDetail>('tg-toggle', { bubbles: true, detail: { pressed } }),
        );
    });
}

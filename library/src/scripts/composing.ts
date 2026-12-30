/**
 * Whether this key only chooses what is being composed, as in Japanese or Chinese. Safari
 * ends it before the Enter that confirmed it, and only its old code says so.
 */
export const isComposing = (event: KeyboardEvent) => event.isComposing || event.keyCode === 229;

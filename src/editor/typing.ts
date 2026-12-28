/** True when the key event belongs to a form field, so canvas shortcuts must stay out of the way. */
export const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement && !!target.closest('input:not([type=radio], [type=checkbox], [type=range]), textarea, select, [contenteditable="true"]')

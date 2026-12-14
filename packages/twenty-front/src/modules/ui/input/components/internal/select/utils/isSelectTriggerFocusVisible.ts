import { type FocusEvent } from 'react';

export const isSelectTriggerFocusVisible = ({
  event,
}: {
  event: FocusEvent<HTMLElement>;
}) =>
  event.target === event.currentTarget &&
  event.currentTarget.matches(':focus-visible');

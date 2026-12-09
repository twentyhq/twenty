import { type FocusEvent, useState } from 'react';

export const useSelectTriggerFocus = () => {
  const [isTriggerFocused, setIsTriggerFocused] = useState(false);

  const handleTriggerFocus = (event: FocusEvent<HTMLElement>) =>
    setIsTriggerFocused(
      event.target === event.currentTarget &&
        event.currentTarget.matches(':focus-visible'),
    );

  const handleTriggerBlur = () => setIsTriggerFocused(false);

  return { isTriggerFocused, handleTriggerFocus, handleTriggerBlur };
};

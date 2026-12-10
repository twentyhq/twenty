import { isSelectTriggerFocusVisible } from '@/ui/input/components/internal/select/utils/isSelectTriggerFocusVisible';
import { type FocusEvent, useState } from 'react';

export const useSelectTriggerFocus = () => {
  const [isTriggerFocused, setIsTriggerFocused] = useState(false);

  const handleTriggerFocus = (event: FocusEvent<HTMLElement>) =>
    setIsTriggerFocused(isSelectTriggerFocusVisible({ event }));

  const handleTriggerBlur = () => setIsTriggerFocused(false);

  return { isTriggerFocused, handleTriggerFocus, handleTriggerBlur };
};

import { type KeyboardEvent } from 'react';

// Enter on a picker trigger opens it instead of saving the field
export const keepEnterAwayFromFieldHotkeys = (
  event: KeyboardEvent<HTMLButtonElement>,
) => {
  if (event.key === 'Enter') {
    event.stopPropagation();
  }
};

import { type KeyboardEvent } from 'react';

// Enter on a picker trigger inside a field input opens the picker instead of saving the field
export const keepEnterAwayFromFieldHotkeys = (
  event: KeyboardEvent<HTMLButtonElement>,
) => {
  if (event.key !== 'Enter') {
    return;
  }

  event.stopPropagation();
};

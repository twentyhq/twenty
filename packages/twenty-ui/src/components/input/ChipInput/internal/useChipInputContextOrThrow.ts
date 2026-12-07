import { useContext } from 'react';

import { doNotTranslate } from '@ui/utilities/internal/doNotTranslate';
import { isDefined } from '@ui/utilities/utils/isDefined';

import { ChipInputContext } from './ChipInputContext';

export const useChipInputContextOrThrow = () => {
  const context = useContext(ChipInputContext);

  if (!isDefined(context)) {
    throw new Error(
      doNotTranslate('ChipInput components must be inside ChipInput.Root'),
    );
  }

  return context;
};

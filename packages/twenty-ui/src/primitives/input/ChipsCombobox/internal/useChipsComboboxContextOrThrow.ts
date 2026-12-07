import { useContext } from 'react';

import { doNotTranslate } from '@ui/utilities/internal/doNotTranslate';
import { isDefined } from '@ui/utilities/utils/isDefined';

import { ChipsComboboxContext } from './ChipsComboboxContext';

export const useChipsComboboxContextOrThrow = () => {
  const context = useContext(ChipsComboboxContext);

  if (!isDefined(context)) {
    throw new Error(
      doNotTranslate(
        'ChipsCombobox components must be inside ChipsCombobox.Root',
      ),
    );
  }

  return context;
};

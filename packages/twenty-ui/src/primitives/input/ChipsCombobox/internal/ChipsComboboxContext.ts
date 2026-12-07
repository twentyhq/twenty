import { createContext } from 'react';

import { type ChipsComboboxContextValue } from './ChipsComboboxContextValue';

export const ChipsComboboxContext = createContext<
  ChipsComboboxContextValue | undefined
>(undefined);

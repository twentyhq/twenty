import { createContext } from 'react';

import { type ChipInputContextValue } from './ChipInputContextValue';

export const ChipInputContext = createContext<
  ChipInputContextValue | undefined
>(undefined);

import { createContext } from 'react';

import { type SplitViewPaneContextValue } from '@/object-record/record-split-view/types/SplitViewPaneContextValue';

export const SplitViewPaneContext =
  createContext<SplitViewPaneContextValue | null>(null);

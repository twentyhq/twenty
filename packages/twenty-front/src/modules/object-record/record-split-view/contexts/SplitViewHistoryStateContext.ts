import { createContext } from 'react';
import { type SplitViewHistoryState } from '@/object-record/record-split-view/types/SplitViewHistoryState';

export const SplitViewHistoryStateContext = createContext<
  SplitViewHistoryState | undefined
>(undefined);

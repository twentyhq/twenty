import { createContext } from 'react';

export type RecordSplitViewContextValue = {
  isListShown: boolean;
  toggleList: () => void;
  closeRecord: () => void;
};

export const RecordSplitViewContext =
  createContext<RecordSplitViewContextValue | null>(null);

import { createContext } from 'react';

export type RecordSplitViewContextValue = {
  isListShown: boolean;
  toggleList: () => void;
};

export const RecordSplitViewContext =
  createContext<RecordSplitViewContextValue | null>(null);

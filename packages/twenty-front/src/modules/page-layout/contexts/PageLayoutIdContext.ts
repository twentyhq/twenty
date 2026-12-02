import { createContext } from 'react';

export const PageLayoutIdContext = createContext<string | null | undefined>(
  undefined,
);

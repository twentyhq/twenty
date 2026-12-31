import { createContext } from 'react';

export const IsHotkeyBoundaryActiveContext = createContext<() => boolean>(
  () => true,
);

import { createContext } from 'react';

import { type PaneContextValue } from '@/pane-page/types/PaneContextValue';

export const PaneContext = createContext<PaneContextValue | null>(null);

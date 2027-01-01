import { createContext } from 'react';

import { type PageLayoutFilterDefaultValue } from '~/generated-metadata/graphql';

export const DashboardFilterValueChangeContext = createContext<
  ((value: PageLayoutFilterDefaultValue) => void) | undefined
>(undefined);

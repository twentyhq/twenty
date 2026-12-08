import { createContext } from 'react';
import { type PageFilterValueInput } from '~/generated-metadata/graphql';

export const DashboardFilterValuesContext = createContext<
  | ReadonlyMap<string, (PageFilterValueInput & { fieldMetadataId: string })[]>
  | undefined
>(undefined);

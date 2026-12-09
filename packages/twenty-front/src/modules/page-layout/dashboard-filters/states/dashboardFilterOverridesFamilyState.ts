import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';
import { type PageLayoutFilterDefaultValue } from '~/generated-metadata/graphql';

export const dashboardFilterOverridesFamilyState = createAtomFamilyState<
  Partial<Record<string, PageLayoutFilterDefaultValue>>,
  string
>({
  key: 'dashboardFilterOverridesFamilyState',
  defaultValue: {},
  useLocalStorage: true,
  localStorageOptions: { getOnInit: true },
});

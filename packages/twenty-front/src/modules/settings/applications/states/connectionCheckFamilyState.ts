import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';
import { type ApplicationHealthCheckResultFieldsFragment } from '~/generated-metadata/graphql';

export const connectionCheckFamilyState = createAtomFamilyState<
  ApplicationHealthCheckResultFieldsFragment | null,
  string
>({
  key: 'connectionCheckFamilyState',
  defaultValue: null,
});

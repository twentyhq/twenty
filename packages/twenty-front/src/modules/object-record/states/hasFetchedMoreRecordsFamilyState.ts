import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

export const hasFetchedMoreRecordsFamilyState = createAtomFamilyState<
  boolean,
  string | undefined
>({
  key: 'hasFetchedMoreRecordsFamilyState',
  defaultValue: false,
});

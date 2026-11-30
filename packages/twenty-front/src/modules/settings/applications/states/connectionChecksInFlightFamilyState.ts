import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

export const connectionChecksInFlightFamilyState = createAtomFamilyState<
  boolean,
  string
>({
  key: 'connectionChecksInFlightFamilyState',
  defaultValue: false,
});

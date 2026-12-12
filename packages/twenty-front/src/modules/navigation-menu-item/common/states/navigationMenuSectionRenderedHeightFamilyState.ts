import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

export const navigationMenuSectionRenderedHeightFamilyState =
  createAtomFamilyState<number | null, string>({
    key: 'navigationMenuSectionRenderedHeightFamilyState',
    defaultValue: null,
  });

import { isNonEmptyString } from '@sniptt/guards';

import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';

export const dashboardPageLayoutIdFamilySelector = createAtomFamilySelector<
  string | null,
  string
>({
  key: 'dashboardPageLayoutIdFamilySelector',
  get:
    (recordId) =>
    ({ get }) => {
      const pageLayoutId: unknown = get(
        recordStoreFamilyState,
        recordId,
      )?.pageLayoutId;

      return isNonEmptyString(pageLayoutId) ? pageLayoutId : null;
    },
});

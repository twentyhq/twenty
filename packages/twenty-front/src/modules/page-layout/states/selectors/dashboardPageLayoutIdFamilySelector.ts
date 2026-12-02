import { isNonEmptyString } from '@sniptt/guards';

import { type DashboardRecord } from '@/dashboards/types/DashboardRecord';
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
      const dashboard: DashboardRecord | null | undefined = get(
        recordStoreFamilyState,
        recordId,
      );
      const pageLayoutId = dashboard?.pageLayoutId;

      return isNonEmptyString(pageLayoutId) ? pageLayoutId : null;
    },
});

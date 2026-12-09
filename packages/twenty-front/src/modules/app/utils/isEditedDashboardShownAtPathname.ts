import { type Store } from 'jotai/vanilla/store';
import { isDefined } from 'twenty-shared/utils';

import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { currentPageLayoutIdState } from '@/page-layout/states/currentPageLayoutIdState';
import { isDashboardInEditModeComponentState } from '@/page-layout/states/isDashboardInEditModeComponentState';
import { getPaneRecordShowRecordIds } from '@/pane-page/utils/getPaneRecordShowRecordIds';

export const isEditedDashboardShownAtPathname = ({
  pathname,
  store,
}: {
  pathname: string;
  store: Store;
}) => {
  const currentPageLayoutId = store.get(currentPageLayoutIdState.atom);

  if (
    !isDefined(currentPageLayoutId) ||
    !store.get(
      isDashboardInEditModeComponentState.atomFamily({
        instanceId: currentPageLayoutId,
      }),
    )
  ) {
    return false;
  }

  return Object.values(getPaneRecordShowRecordIds(pathname))
    .filter(isDefined)
    .some(
      (recordId) =>
        store.get(recordStoreFamilyState.atomFamily(recordId))?.pageLayoutId ===
        currentPageLayoutId,
    );
};

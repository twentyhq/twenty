import { type getDefaultStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';

import { getRecordPageTabListInstanceId } from '@/page-layout/utils/getRecordPageTabListInstanceId';
import { activeTabIdComponentState } from '@/ui/layout/tab-list/states/activeTabIdComponentState';

export const setRecordPageActiveTabId = ({
  recordId,
  objectNameSingular,
  tabId,
  store,
}: {
  recordId: string;
  objectNameSingular: string;
  tabId: string | null;
  store: ReturnType<typeof getDefaultStore>;
}) => {
  const tabListInstanceId = getRecordPageTabListInstanceId({
    recordId,
    objectNameSingular,
    store,
  });

  if (!isDefined(tabListInstanceId)) {
    return;
  }

  store.set(
    activeTabIdComponentState.atomFamily({ instanceId: tabListInstanceId }),
    tabId,
  );
};

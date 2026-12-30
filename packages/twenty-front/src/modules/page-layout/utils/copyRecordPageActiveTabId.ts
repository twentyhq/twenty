import { type getDefaultStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';

import { getRecordPageTabListInstanceId } from '@/page-layout/utils/getRecordPageTabListInstanceId';
import { setRecordPageActiveTabId } from '@/page-layout/utils/setRecordPageActiveTabId';
import { activeTabIdComponentState } from '@/ui/layout/tab-list/states/activeTabIdComponentState';

export const copyRecordPageActiveTabId = ({
  objectNameSingular,
  fromRecordId,
  toRecordId,
  store,
}: {
  objectNameSingular: string;
  fromRecordId: string;
  toRecordId: string;
  store: ReturnType<typeof getDefaultStore>;
}) => {
  const sourceTabListInstanceId = getRecordPageTabListInstanceId({
    recordId: fromRecordId,
    objectNameSingular,
    store,
  });

  if (!isDefined(sourceTabListInstanceId)) {
    return;
  }

  const activeTabId = store.get(
    activeTabIdComponentState.atomFamily({
      instanceId: sourceTabListInstanceId,
    }),
  );

  if (!isDefined(activeTabId)) {
    return;
  }

  setRecordPageActiveTabId({
    recordId: toRecordId,
    objectNameSingular,
    tabId: activeTabId,
    store,
  });
};

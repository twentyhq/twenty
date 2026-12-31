import { type getDefaultStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';

import { getRecordPageTabListInstanceId } from '@/page-layout/utils/getRecordPageTabListInstanceId';
import { setRecordPageActiveTabId } from '@/page-layout/utils/setRecordPageActiveTabId';
import { activeTabIdComponentState } from '@/ui/layout/tab-list/states/activeTabIdComponentState';

export const copyRecordPageActiveTabId = ({
  objectNameSingular,
  sourceRecordId,
  destinationRecordId,
  store,
}: {
  objectNameSingular: string;
  sourceRecordId: string;
  destinationRecordId: string;
  store: ReturnType<typeof getDefaultStore>;
}) => {
  const sourceTabListInstanceId = getRecordPageTabListInstanceId({
    recordId: sourceRecordId,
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
    recordId: destinationRecordId,
    objectNameSingular,
    tabId: activeTabId,
    store,
  });
};

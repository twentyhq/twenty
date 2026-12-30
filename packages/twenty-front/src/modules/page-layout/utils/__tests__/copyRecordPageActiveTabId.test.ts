import { createStore } from 'jotai';

import { copyRecordPageActiveTabId } from '@/page-layout/utils/copyRecordPageActiveTabId';
import { activeTabIdComponentState } from '@/ui/layout/tab-list/states/activeTabIdComponentState';

jest.mock('@/page-layout/utils/getRecordPageTabListInstanceId', () => ({
  getRecordPageTabListInstanceId: ({ recordId }: { recordId: string }) =>
    `tab-list-${recordId}`,
}));

const getActiveTabIdAtom = (recordId: string) =>
  activeTabIdComponentState.atomFamily({
    instanceId: `tab-list-${recordId}`,
  });

describe('copyRecordPageActiveTabId', () => {
  it('sets the active tab of the source record on the destination record', () => {
    const store = createStore();

    store.set(getActiveTabIdAtom('company-1'), 'tab-timeline');

    copyRecordPageActiveTabId({
      objectNameSingular: 'company',
      fromRecordId: 'company-1',
      toRecordId: 'company-2',
      store,
    });

    expect(store.get(getActiveTabIdAtom('company-2'))).toBe('tab-timeline');
  });

  it('keeps the destination tab when the source record has no active tab', () => {
    const store = createStore();

    store.set(getActiveTabIdAtom('company-2'), 'tab-tasks');

    copyRecordPageActiveTabId({
      objectNameSingular: 'company',
      fromRecordId: 'company-1',
      toRecordId: 'company-2',
      store,
    });

    expect(store.get(getActiveTabIdAtom('company-2'))).toBe('tab-tasks');
  });
});

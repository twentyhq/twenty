import { createStore } from 'jotai';

import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { copyRecordPageActiveTabId } from '@/page-layout/utils/copyRecordPageActiveTabId';
import { getTabListInstanceIdFromPageLayoutAndRecord } from '@/page-layout/utils/getTabListInstanceIdFromPageLayoutAndRecord';
import { activeTabIdComponentState } from '@/ui/layout/tab-list/states/activeTabIdComponentState';
import { PageLayoutType } from '~/generated-metadata/graphql';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';
import { setTestObjectMetadataItemsInMetadataStore } from '~/testing/utils/setTestObjectMetadataItemsInMetadataStore';

const companyRecordPageLayout = {
  id: 'company-record-page-layout-id',
  name: 'Company record page',
  type: PageLayoutType.RECORD_PAGE,
  objectMetadataId: getMockObjectMetadataItemOrThrow('company').id,
  universalIdentifier: 'company-record-page-layout-universal-identifier',
  isSystemSideEffect: true,
  defaultTabToFocusOnMobileAndSidePanelId: null,
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  deletedAt: null,
};

const createStoreWithCompanyRecordPageLayout = () => {
  const store = createStore();

  setTestObjectMetadataItemsInMetadataStore(
    store,
    getTestEnrichedObjectMetadataItemsMock(),
  );
  store.set(metadataStoreState.atomFamily('pageLayouts'), {
    current: [companyRecordPageLayout],
    draft: [],
    status: 'up-to-date',
  });

  return store;
};

const getCompanyActiveTabIdAtom = (recordId: string) =>
  activeTabIdComponentState.atomFamily({
    instanceId: getTabListInstanceIdFromPageLayoutAndRecord({
      pageLayoutId: companyRecordPageLayout.id,
      layoutType: PageLayoutType.RECORD_PAGE,
      targetRecordIdentifier: {
        id: recordId,
        targetObjectNameSingular: 'company',
      },
    }),
  });

describe('copyRecordPageActiveTabId', () => {
  it('sets the active tab of the source record on the destination record', () => {
    const store = createStoreWithCompanyRecordPageLayout();

    store.set(getCompanyActiveTabIdAtom('company-1'), 'tab-timeline');

    copyRecordPageActiveTabId({
      objectNameSingular: 'company',
      sourceRecordId: 'company-1',
      destinationRecordId: 'company-2',
      store,
    });

    expect(store.get(getCompanyActiveTabIdAtom('company-2'))).toBe(
      'tab-timeline',
    );
  });

  it('keeps the destination tab when the source record has no active tab', () => {
    const store = createStoreWithCompanyRecordPageLayout();

    store.set(getCompanyActiveTabIdAtom('company-2'), 'tab-tasks');

    copyRecordPageActiveTabId({
      objectNameSingular: 'company',
      sourceRecordId: 'company-1',
      destinationRecordId: 'company-2',
      store,
    });

    expect(store.get(getCompanyActiveTabIdAtom('company-2'))).toBe('tab-tasks');
  });
});

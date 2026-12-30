import { createStore } from 'jotai';

import { keepActiveTabWhenReplacingSecondPaneRecord } from '@/object-record/record-index/utils/keepActiveTabWhenReplacingSecondPaneRecord';
import { copyRecordPageActiveTabId } from '@/page-layout/utils/copyRecordPageActiveTabId';

jest.mock('@/page-layout/utils/copyRecordPageActiveTabId', () => ({
  copyRecordPageActiveTabId: jest.fn(),
}));

describe('keepActiveTabWhenReplacingSecondPaneRecord', () => {
  const store = createStore();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('copies the active tab to another record of the same object', () => {
    keepActiveTabWhenReplacingSecondPaneRecord({
      secondPaneLocation: { pathname: '/object/company/company-1' },
      destinationPath: '/object/company/company-2?viewId=view-1',
      store,
    });

    expect(copyRecordPageActiveTabId).toHaveBeenCalledTimes(1);
    expect(copyRecordPageActiveTabId).toHaveBeenCalledWith({
      objectNameSingular: 'company',
      sourceRecordId: 'company-1',
      destinationRecordId: 'company-2',
      store,
    });
  });

  it.each([
    {
      context: 'the destination is a record of another object',
      secondPaneLocation: { pathname: '/object/company/company-1' },
      destinationPath: '/object/person/person-1',
    },
    {
      context: 'the destination asks for a tab',
      secondPaneLocation: { pathname: '/object/company/company-1' },
      destinationPath: '/object/company/company-2#tab-timeline',
    },
    {
      context: 'the second pane shows no record',
      secondPaneLocation: { pathname: '/objects/companies' },
      destinationPath: '/object/company/company-2',
    },
    {
      context: 'the second pane has no location',
      secondPaneLocation: null,
      destinationPath: '/object/company/company-2',
    },
  ])(
    'does not copy the active tab when $context',
    ({ secondPaneLocation, destinationPath }) => {
      keepActiveTabWhenReplacingSecondPaneRecord({
        secondPaneLocation,
        destinationPath,
        store,
      });

      expect(copyRecordPageActiveTabId).not.toHaveBeenCalled();
    },
  );
});

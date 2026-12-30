import { getRecordsToCopyActiveTabBetweenInSecondPane } from '@/object-record/record-index/utils/getRecordsToCopyActiveTabBetweenInSecondPane';

describe('getRecordsToCopyActiveTabBetweenInSecondPane', () => {
  it('returns the displayed and destination records of the same object', () => {
    expect(
      getRecordsToCopyActiveTabBetweenInSecondPane({
        secondPaneLocation: { pathname: '/object/company/company-1' },
        destinationPath: '/object/company/company-2?viewId=view-1',
      }),
    ).toEqual({
      objectNameSingular: 'company',
      sourceRecordId: 'company-1',
      destinationRecordId: 'company-2',
    });
  });

  it('returns null when the destination is a record of another object', () => {
    expect(
      getRecordsToCopyActiveTabBetweenInSecondPane({
        secondPaneLocation: { pathname: '/object/company/company-1' },
        destinationPath: '/object/person/person-1',
      }),
    ).toBeNull();
  });

  it('returns null when the destination asks for a tab', () => {
    expect(
      getRecordsToCopyActiveTabBetweenInSecondPane({
        secondPaneLocation: { pathname: '/object/company/company-1' },
        destinationPath: '/object/company/company-2#tab-timeline',
      }),
    ).toBeNull();
  });

  it('returns null when the second pane shows no record', () => {
    expect(
      getRecordsToCopyActiveTabBetweenInSecondPane({
        secondPaneLocation: { pathname: '/objects/companies' },
        destinationPath: '/object/company/company-2',
      }),
    ).toBeNull();

    expect(
      getRecordsToCopyActiveTabBetweenInSecondPane({
        secondPaneLocation: null,
        destinationPath: '/object/company/company-2',
      }),
    ).toBeNull();
  });
});

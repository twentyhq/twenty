import { getRecordPageTabCarryInSecondPane } from '@/object-record/record-index/utils/getRecordPageTabCarryInSecondPane';

describe('getRecordPageTabCarryInSecondPane', () => {
  it('carries the tab between two records of the same object', () => {
    expect(
      getRecordPageTabCarryInSecondPane({
        secondPaneLocation: { pathname: '/object/company/company-1' },
        destinationPath: '/object/company/company-2?viewId=view-1',
      }),
    ).toEqual({
      objectNameSingular: 'company',
      fromRecordId: 'company-1',
      toRecordId: 'company-2',
    });
  });

  it('does not carry the tab to a record of another object', () => {
    expect(
      getRecordPageTabCarryInSecondPane({
        secondPaneLocation: { pathname: '/object/company/company-1' },
        destinationPath: '/object/person/person-1',
      }),
    ).toBeNull();
  });

  it('does not carry the tab when the destination asks for a tab', () => {
    expect(
      getRecordPageTabCarryInSecondPane({
        secondPaneLocation: { pathname: '/object/company/company-1' },
        destinationPath: '/object/company/company-2#tab-timeline',
      }),
    ).toBeNull();
  });

  it('does not carry the tab when the second pane shows no record', () => {
    expect(
      getRecordPageTabCarryInSecondPane({
        secondPaneLocation: { pathname: '/objects/companies' },
        destinationPath: '/object/company/company-2',
      }),
    ).toBeNull();

    expect(
      getRecordPageTabCarryInSecondPane({
        secondPaneLocation: null,
        destinationPath: '/object/company/company-2',
      }),
    ).toBeNull();
  });
});

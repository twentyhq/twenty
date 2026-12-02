import { getSplitViewHistoryState } from '@/object-record/record-split-view/utils/getSplitViewHistoryState';

describe('getSplitViewHistoryState', () => {
  it('restores valid pane history independently when the other pane has an incomplete parent view', () => {
    const parentView = {
      parentViewComponentId: 'company-list',
      parentViewObjectNameSingular: 'company',
      parentViewFilters: [],
      parentViewFilterGroups: [],
      parentViewSorts: [],
    };
    const initialListPath = '/objects/companies?viewId=filtered';
    const standaloneRecordPathname = '/object/company/record-id';

    expect(
      getSplitViewHistoryState({
        splitView: {
          initialListPath,
          standaloneRecordPathname,
          parentViews: {
            first: parentView,
            second: { parentViewComponentId: 'other' },
          },
        },
      }),
    ).toEqual({
      initialListPath,
      standaloneRecordPathname,
      parentViews: { first: parentView },
    });
  });

  it.each([null, 'caller state'])('returns empty history for %p', (state) => {
    expect(getSplitViewHistoryState(state)).toEqual({});
  });
});

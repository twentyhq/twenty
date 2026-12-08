import { addDateFilterEditToPageLayoutDraft } from '@/page-layout/dashboard-filters/utils/addDateFilterEditToPageLayoutDraft';
import { type DraftPageLayout } from '@/page-layout/types/DraftPageLayout';
import { PageLayoutType } from '~/generated-metadata/graphql';

const draft: DraftPageLayout = {
  id: 'dashboard',
  name: 'Sales dashboard',
  type: PageLayoutType.DASHBOARD,
  objectMetadataId: null,
  isFirstTabPinned: false,
  defaultTabToFocusOnMobileAndSidePanelId: null,
  tabs: [],
  dateFilterEdits: {
    'reporting-period': {
      label: 'Reporting period',
      widgetBindings: {
        'pipeline-chart': {
          fieldMetadataId: 'close-date',
          objectMetadataId: 'opportunity',
        },
      },
    },
  },
};

describe('addDateFilterEditToPageLayoutDraft', () => {
  it('should keep earlier edits of the same filter', () => {
    expect(
      addDateFilterEditToPageLayoutDraft({
        draft,
        filterId: 'reporting-period',
        edit: { widgetBindings: { 'team-chart': null } },
      }).dateFilterEdits,
    ).toEqual({
      'reporting-period': {
        label: 'Reporting period',
        widgetBindings: {
          'pipeline-chart': {
            fieldMetadataId: 'close-date',
            objectMetadataId: 'opportunity',
          },
          'team-chart': null,
        },
      },
    });
  });

  it('should let a later edit replace an earlier one', () => {
    expect(
      addDateFilterEditToPageLayoutDraft({
        draft,
        filterId: 'reporting-period',
        edit: {
          label: 'Closing window',
          widgetBindings: { 'pipeline-chart': null },
        },
      }).dateFilterEdits,
    ).toEqual({
      'reporting-period': {
        label: 'Closing window',
        widgetBindings: { 'pipeline-chart': null },
      },
    });
  });

  it('should leave edits of other filters untouched', () => {
    expect(
      addDateFilterEditToPageLayoutDraft({
        draft,
        filterId: 'created-during',
        edit: { isDeleted: true },
      }).dateFilterEdits,
    ).toEqual({
      ...draft.dateFilterEdits,
      'created-during': { isDeleted: true, widgetBindings: {} },
    });
  });
});

import { getDraftPageLayoutWithSavedFilters } from '@/page-layout/dashboard-filters/utils/getDraftPageLayoutWithSavedFilters';
import { type DraftPageLayout } from '@/page-layout/types/DraftPageLayout';
import {
  PageLayoutFilterType,
  PageLayoutType,
} from '~/generated-metadata/graphql';

const renameEdit = { label: 'Closing window' };

const draft: DraftPageLayout = {
  id: 'layout-1',
  name: 'Pipeline',
  type: PageLayoutType.DASHBOARD,
  objectMetadataId: null,
  tabs: [],
  defaultTabToFocusOnMobileAndSidePanelId: null,
  isFirstTabPinned: false,
  filters: [],
  dateFilterEdits: { 'saved-filter': renameEdit },
};

const savedFilters = [
  {
    id: 'saved-filter',
    label: 'Closing window',
    type: PageLayoutFilterType.DATE,
    position: 0,
    bindings: [],
  },
];

describe('getDraftPageLayoutWithSavedFilters', () => {
  it('should take the saved filters and drop the edits once they are all saved', () => {
    const draftWithSavedFilters = getDraftPageLayoutWithSavedFilters({
      draft,
      savedFilters,
      sentDateFilterEdits: draft.dateFilterEdits,
    });

    expect(draftWithSavedFilters.filters).toBe(savedFilters);
    expect(draftWithSavedFilters).not.toHaveProperty('dateFilterEdits');
  });

  it('should keep the edits made while the save was in flight', () => {
    const editMadeDuringSave = { ...renameEdit, label: 'Reporting period' };

    expect(
      getDraftPageLayoutWithSavedFilters({
        draft: {
          ...draft,
          dateFilterEdits: {
            'saved-filter': editMadeDuringSave,
            'new-filter': { label: 'Created during' },
          },
        },
        savedFilters,
        sentDateFilterEdits: draft.dateFilterEdits,
      }).dateFilterEdits,
    ).toEqual({
      'saved-filter': editMadeDuringSave,
      'new-filter': { label: 'Created during' },
    });
  });
});

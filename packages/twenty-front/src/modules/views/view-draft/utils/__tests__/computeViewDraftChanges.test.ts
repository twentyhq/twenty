import { type View } from '@/views/types/View';
import { type ViewField } from '@/views/types/ViewField';
import { ViewType } from '@/views/types/ViewType';
import { EMPTY_VIEW_DRAFT } from '@/views/view-draft/constants/EmptyViewDraft';
import { applyViewDraftToView } from '@/views/view-draft/utils/applyViewDraftToView';
import { computeViewDraftChanges } from '@/views/view-draft/utils/computeViewDraftChanges';
import { isViewDraftDirty } from '@/views/view-draft/utils/isViewDraftDirty';
import { isViewDraftEmpty } from '@/views/view-draft/utils/isViewDraftEmpty';
import { removeSavedChangesFromViewDraft } from '@/views/view-draft/utils/removeSavedChangesFromViewDraft';
import { setViewFieldsInViewDraft } from '@/views/view-draft/utils/setViewFieldsInViewDraft';

const buildViewField = (
  id: string,
  overrides: Partial<ViewField> = {},
): ViewField => ({
  id,
  fieldMetadataId: `field-of-${id}`,
  position: 0,
  isActive: true,
  isVisible: true,
  size: 100,
  ...overrides,
});

const view: View = {
  id: 'view-1',
  name: 'By stage',
  type: ViewType.TABLE,
  objectMetadataId: 'object-1',
  isCompact: false,
  viewFields: [buildViewField('name'), buildViewField('city')],
  viewGroups: [
    { id: 'group-new', fieldValue: 'NEW', isVisible: true, position: 0 },
    { id: 'group-won', fieldValue: 'WON', isVisible: true, position: 1 },
  ],
  viewFilters: [],
  viewSorts: [],
  mainGroupByFieldMetadataId: 'stage',
  shouldHideEmptyGroups: false,
  position: 0,
  icon: 'IconList',
  isPrivate: true,
  isActive: true,
};

describe('computeViewDraftChanges', () => {
  it('should find nothing to save when edits were reverted by hand', () => {
    const viewDraft = {
      ...EMPTY_VIEW_DRAFT,
      settings: { name: 'By stage', icon: 'IconList' },
      viewFieldChangesById: { name: { size: 100 } },
      viewGroups: [view.viewGroups[0]],
    };

    expect(isViewDraftDirty({ view, viewDraft })).toBe(false);
  });

  it('should not save an empty name', () => {
    expect(
      isViewDraftDirty({
        view,
        viewDraft: { ...EMPTY_VIEW_DRAFT, settings: { name: '   ' } },
      }),
    ).toBe(false);
  });

  it('should send only what changed', () => {
    const changes = computeViewDraftChanges({
      view,
      viewDraft: {
        ...EMPTY_VIEW_DRAFT,
        settings: { name: ' Pipeline ' },
        viewFieldChangesById: { city: { size: 240 } },
        removedViewFieldIds: ['name', 'already-deleted-by-a-teammate'],
        viewGroups: [{ ...view.viewGroups[1], isVisible: false }],
      },
    });

    expect(changes.settingsToUpdate).toEqual({ name: 'Pipeline' });
    expect(changes.viewFieldsToCreate).toEqual([]);
    expect(changes.viewFieldsToUpdate.map(({ input }) => input.id)).toEqual([
      'city',
    ]);
    expect(changes.viewFieldIdsToDelete).toEqual(['name']);
    expect(changes.viewGroupsToUpdate).toEqual([
      { id: 'group-won', fieldValue: 'WON', isVisible: false, position: 1 },
    ]);
  });

  it('should update the column a teammate added for the same field instead of adding a second one', () => {
    const viewWithTeammateColumn = {
      ...view,
      viewFields: [
        ...view.viewFields,
        buildViewField('teammate-column', { fieldMetadataId: 'employees' }),
      ],
    };
    const viewDraft = {
      ...EMPTY_VIEW_DRAFT,
      createdViewFields: [
        buildViewField('my-column', { fieldMetadataId: 'employees', size: 80 }),
      ],
    };

    const { viewFieldsToCreate, viewFieldsToUpdate } = computeViewDraftChanges({
      view: viewWithTeammateColumn,
      viewDraft,
    });

    expect(viewFieldsToCreate).toEqual([]);
    expect(viewFieldsToUpdate.map(({ input }) => input.id)).toEqual([
      'teammate-column',
    ]);
    expect(
      applyViewDraftToView({
        view: { ...viewWithTeammateColumn, __typename: 'View' } as Parameters<
          typeof applyViewDraftToView
        >[0]['view'],
        viewDraft,
      }).viewFields,
    ).toHaveLength(3);
  });
});

describe('setViewFieldsInViewDraft', () => {
  it('should only send the moved position, keeping the width a teammate saved', () => {
    const viewDraft = setViewFieldsInViewDraft({
      view,
      viewDraft: EMPTY_VIEW_DRAFT,
      viewFields: [buildViewField('city', { position: 5 })],
    });
    const viewResizedByTeammate = {
      ...view,
      viewFields: [
        buildViewField('name'),
        buildViewField('city', { size: 320 }),
      ],
    };

    const { viewFieldsToUpdate } = computeViewDraftChanges({
      view: viewResizedByTeammate,
      viewDraft,
    });

    expect(viewFieldsToUpdate).toHaveLength(1);
    expect(viewFieldsToUpdate[0].input.update).toEqual({ position: 5 });
  });

  it('should forget a column put back to its saved state', () => {
    const viewDraft = setViewFieldsInViewDraft({
      view,
      viewDraft: {
        ...EMPTY_VIEW_DRAFT,
        viewFieldChangesById: { city: { size: 240 } },
      },
      viewFields: [buildViewField('city')],
    });

    expect(isViewDraftEmpty(viewDraft)).toBe(true);
  });

  it('should keep a column put back while its view is saving', () => {
    const viewDraftBeingSaved = {
      ...EMPTY_VIEW_DRAFT,
      viewFieldChangesById: { city: { size: 240 } },
    };

    const viewDraft = setViewFieldsInViewDraft({
      view,
      viewDraft: viewDraftBeingSaved,
      viewFields: [buildViewField('city')],
      shouldKeepTouchedProperties: true,
    });

    expect(viewDraft.viewFieldChangesById).toEqual({ city: { size: 100 } });
    expect(
      removeSavedChangesFromViewDraft({
        viewDraft,
        savedViewDraft: viewDraftBeingSaved,
      }).viewFieldChangesById,
    ).toEqual({ city: { size: 100 } });
  });
});

describe('removeSavedChangesFromViewDraft', () => {
  const savedViewDraft = {
    ...EMPTY_VIEW_DRAFT,
    settings: { name: 'Pipeline' },
    viewFieldChangesById: { city: { size: 240 } },
  };

  it('should leave nothing when no edit was made during the save', () => {
    expect(
      isViewDraftEmpty(
        removeSavedChangesFromViewDraft({
          viewDraft: savedViewDraft,
          savedViewDraft,
        }),
      ),
    ).toBe(true);
  });

  it('should keep an edit made while the save was running', () => {
    expect(
      removeSavedChangesFromViewDraft({
        viewDraft: {
          ...savedViewDraft,
          settings: { name: 'Pipeline 2027' },
          viewFieldChangesById: { city: { size: 240, position: 2 } },
        },
        savedViewDraft,
      }),
    ).toEqual({
      ...EMPTY_VIEW_DRAFT,
      settings: { name: 'Pipeline 2027' },
      viewFieldChangesById: { city: { position: 2 } },
    });
  });

  it('should drop saved filters but keep those changed during the save', () => {
    const filtersAndSorts = {
      viewFilters: [],
      viewFilterGroups: [],
      viewSorts: [],
      anyFieldFilterValue: 'acme',
    };
    const newerFiltersAndSorts = {
      ...filtersAndSorts,
      anyFieldFilterValue: 'airbnb',
    };

    expect(
      isViewDraftEmpty(
        removeSavedChangesFromViewDraft({
          viewDraft: { ...EMPTY_VIEW_DRAFT, filtersAndSorts },
          savedViewDraft: { ...EMPTY_VIEW_DRAFT, filtersAndSorts },
        }),
      ),
    ).toBe(true);
    expect(
      removeSavedChangesFromViewDraft({
        viewDraft: {
          ...EMPTY_VIEW_DRAFT,
          filtersAndSorts: newerFiltersAndSorts,
        },
        savedViewDraft: { ...EMPTY_VIEW_DRAFT, filtersAndSorts },
      }).filtersAndSorts,
    ).toBe(newerFiltersAndSorts);
  });
});

describe('a view draft with filters', () => {
  const viewDraft = {
    ...EMPTY_VIEW_DRAFT,
    filtersAndSorts: {
      viewFilters: [],
      viewFilterGroups: [],
      viewSorts: [],
      anyFieldFilterValue: 'acme',
    },
  };

  it('should be unsaved and show on the view', () => {
    expect(isViewDraftEmpty(viewDraft)).toBe(false);
    expect(isViewDraftDirty({ view, viewDraft })).toBe(true);
    expect(applyViewDraftToView({ view, viewDraft }).anyFieldFilterValue).toBe(
      'acme',
    );
  });

  it('should have nothing to save once the view has the same filters', () => {
    expect(
      isViewDraftDirty({
        view: { ...view, anyFieldFilterValue: 'acme' },
        viewDraft,
      }),
    ).toBe(false);
  });
});

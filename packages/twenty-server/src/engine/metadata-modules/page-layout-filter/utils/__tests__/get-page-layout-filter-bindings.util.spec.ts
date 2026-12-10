import { type FlatPageLayoutFilterBinding } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/types/flat-page-layout-filter-binding.type';
import { getPageLayoutFilterBindings } from 'src/engine/metadata-modules/page-layout-filter/utils/get-page-layout-filter-bindings.util';

const buildBinding = (
  overrides: Pick<FlatPageLayoutFilterBinding, 'id' | 'pageLayoutFilterId'> &
    Partial<FlatPageLayoutFilterBinding>,
): FlatPageLayoutFilterBinding => ({
  applicationId: 'application-id',
  applicationUniversalIdentifier: 'application-universal-identifier',
  workspaceId: 'workspace-id',
  createdAt: '2026-08-27T00:00:00.000Z',
  updatedAt: '2026-08-27T00:00:00.000Z',
  universalIdentifier: `${overrides.id}-universal-identifier`,
  pageLayoutFilterUniversalIdentifier: `${overrides.pageLayoutFilterId}-universal-identifier`,
  pageLayoutWidgetId: 'widget-id',
  pageLayoutWidgetUniversalIdentifier: 'widget-universal-identifier',
  fieldMetadataId: 'field-id',
  fieldMetadataUniversalIdentifier: 'field-universal-identifier',
  relationTargetFieldMetadataId: null,
  relationTargetFieldMetadataUniversalIdentifier: null,
  subFieldName: null,
  isActive: true,
  deletedAt: null,
  overrides: null,
  ...overrides,
});

const REQUESTED_BINDING = buildBinding({
  id: 'requested-binding',
  pageLayoutFilterId: 'requested-filter',
});
const OTHER_REQUESTED_BINDING = buildBinding({
  id: 'other-requested-binding',
  pageLayoutFilterId: 'other-requested-filter',
});
const DELETED_BINDING = buildBinding({
  id: 'deleted-binding',
  pageLayoutFilterId: 'requested-filter',
  deletedAt: '2026-08-28T00:00:00.000Z',
});
const UNREQUESTED_BINDING = buildBinding({
  id: 'unrequested-binding',
  pageLayoutFilterId: 'unrequested-filter',
});

const ALL_BINDINGS = [
  REQUESTED_BINDING,
  OTHER_REQUESTED_BINDING,
  DELETED_BINDING,
  UNREQUESTED_BINDING,
];

const byUniversalIdentifier = Object.fromEntries(
  ALL_BINDINGS.map((binding) => [binding.universalIdentifier, binding]),
);

const bindingUniversalIdentifiersByFilterId = {
  'requested-filter': [
    REQUESTED_BINDING.universalIdentifier,
    DELETED_BINDING.universalIdentifier,
  ],
  'other-requested-filter': [OTHER_REQUESTED_BINDING.universalIdentifier],
  'unrequested-filter': [UNREQUESTED_BINDING.universalIdentifier],
};

const FILTER_IDS = ['requested-filter', 'other-requested-filter'];

describe('getPageLayoutFilterBindings', () => {
  it('returns the non-deleted bindings of the requested filters', () => {
    expect(
      getPageLayoutFilterBindings({
        flatPageLayoutFilterBindingMaps: {
          byUniversalIdentifier,
          bindingUniversalIdentifiersByFilterId,
        },
        filterIds: FILTER_IDS,
      }),
    ).toEqual([REQUESTED_BINDING, OTHER_REQUESTED_BINDING]);
  });

  it('returns the same bindings from a cache written before the filter index existed', () => {
    expect(
      getPageLayoutFilterBindings({
        flatPageLayoutFilterBindingMaps: { byUniversalIdentifier },
        filterIds: FILTER_IDS,
      }),
    ).toEqual([REQUESTED_BINDING, OTHER_REQUESTED_BINDING]);
  });

  it('returns nothing from a legacy cache when no filter is requested', () => {
    expect(
      getPageLayoutFilterBindings({
        flatPageLayoutFilterBindingMaps: { byUniversalIdentifier },
        filterIds: [],
      }),
    ).toEqual([]);
  });
});

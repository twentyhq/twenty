import { type FlatPageLayoutFilterMaps } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter-maps.type';
import { type FlatPageLayoutFilter } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter.type';
import { reconstructFlatPageLayoutFilters } from 'src/engine/metadata-modules/flat-page-layout-filter/utils/reconstruct-flat-page-layout-filters.util';

const PAGE_LAYOUT_ID = 'page-layout-id';

const buildFlatPageLayoutFilter = (
  overrides: Partial<FlatPageLayoutFilter> & { id: string },
): FlatPageLayoutFilter => ({
  universalIdentifier: `${overrides.id}-universal-identifier`,
  label: overrides.id,
  icon: null,
  position: 0,
  defaultValue: null,
  isActive: true,
  overrides: null,
  pageLayoutId: PAGE_LAYOUT_ID,
  pageLayoutUniversalIdentifier: 'page-layout-universal-identifier',
  fieldMetadataId: null,
  fieldMetadataUniversalIdentifier: null,
  targetObjectMetadataId: null,
  targetObjectMetadataUniversalIdentifier: null,
  type: 'DATE',
  workspaceId: 'workspace-id',
  applicationId: 'application-id',
  applicationUniversalIdentifier: 'application-universal-identifier',
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
  deletedAt: null,
  ...overrides,
});

const buildFlatPageLayoutFilterMaps = (
  flatPageLayoutFilters: FlatPageLayoutFilter[],
): FlatPageLayoutFilterMaps => ({
  byUniversalIdentifier: Object.fromEntries(
    flatPageLayoutFilters.map((flatPageLayoutFilter) => [
      flatPageLayoutFilter.universalIdentifier,
      flatPageLayoutFilter,
    ]),
  ),
  universalIdentifierById: Object.fromEntries(
    flatPageLayoutFilters.map((flatPageLayoutFilter) => [
      flatPageLayoutFilter.id,
      flatPageLayoutFilter.universalIdentifier,
    ]),
  ),
  universalIdentifiersByApplicationId: {},
});

describe('reconstructFlatPageLayoutFilters', () => {
  it('uses indexed filter IDs and ignores missing or unrelated entries', () => {
    const flatPageLayoutFilterMaps = buildFlatPageLayoutFilterMaps([
      buildFlatPageLayoutFilter({ id: 'kept' }),
      buildFlatPageLayoutFilter({ id: 'not-indexed' }),
      buildFlatPageLayoutFilter({ id: 'other', pageLayoutId: 'other-layout' }),
    ]);

    expect(
      reconstructFlatPageLayoutFilters({
        pageLayoutId: PAGE_LAYOUT_ID,
        filterIds: ['other', 'kept', 'missing'],
        flatPageLayoutFilterMaps,
      }).map((filter) => filter.id),
    ).toEqual(['kept']);
  });

  it('should return the filters of the page layout ordered by position then id', () => {
    const flatPageLayoutFilterMaps = buildFlatPageLayoutFilterMaps([
      buildFlatPageLayoutFilter({ id: 'c', position: 2 }),
      buildFlatPageLayoutFilter({ id: 'b', position: 1 }),
      buildFlatPageLayoutFilter({ id: 'a', position: 1 }),
    ]);

    expect(
      reconstructFlatPageLayoutFilters({
        pageLayoutId: PAGE_LAYOUT_ID,
        flatPageLayoutFilterMaps,
      }).map((flatPageLayoutFilter) => flatPageLayoutFilter.id),
    ).toEqual(['a', 'b', 'c']);
  });

  it('should leave out deleted filters and filters of other page layouts', () => {
    const flatPageLayoutFilterMaps = buildFlatPageLayoutFilterMaps([
      buildFlatPageLayoutFilter({ id: 'kept' }),
      buildFlatPageLayoutFilter({
        id: 'deleted',
        deletedAt: '2024-02-01T00:00:00.000Z',
      }),
      buildFlatPageLayoutFilter({
        id: 'other',
        pageLayoutId: 'other-page-layout-id',
      }),
    ]);

    expect(
      reconstructFlatPageLayoutFilters({
        pageLayoutId: PAGE_LAYOUT_ID,
        flatPageLayoutFilterMaps,
      }).map((flatPageLayoutFilter) => flatPageLayoutFilter.id),
    ).toEqual(['kept']);
  });

  it('should order filters by their overridden position', () => {
    const flatPageLayoutFilterMaps = buildFlatPageLayoutFilterMaps([
      buildFlatPageLayoutFilter({
        id: 'moved',
        position: 0,
        overrides: {
          'application-universal-identifier': { position: 2 },
        },
      }),
      buildFlatPageLayoutFilter({ id: 'kept', position: 1 }),
    ]);

    expect(
      reconstructFlatPageLayoutFilters({
        pageLayoutId: PAGE_LAYOUT_ID,
        flatPageLayoutFilterMaps,
      }).map((flatPageLayoutFilter) => flatPageLayoutFilter.id),
    ).toEqual(['kept', 'moved']);
  });
});

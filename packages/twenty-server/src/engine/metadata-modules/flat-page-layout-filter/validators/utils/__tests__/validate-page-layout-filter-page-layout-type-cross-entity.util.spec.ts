import { PageLayoutType, PageLayoutWidth } from 'twenty-shared/types';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { validatePageLayoutFilterPageLayoutTypeCrossEntity } from 'src/engine/metadata-modules/flat-page-layout-filter/validators/utils/validate-page-layout-filter-page-layout-type-cross-entity.util';
import { PageLayoutExceptionCode } from 'src/engine/metadata-modules/page-layout/exceptions/page-layout.exception';
import { type OrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { type MetadataUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/metadata-universal-flat-entity-maps.type';
import { type UniversalFlatPageLayoutFilter } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-filter.type';
import { type UniversalFlatPageLayout } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout.type';
import { addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/add-universal-flat-entity-to-universal-flat-entity-maps-through-mutation-or-throw.util';

const PAGE_LAYOUT_UNIVERSAL_IDENTIFIER = '00000000-0000-0000-0000-0000000000aa';
const NOW = '2024-01-01T00:00:00.000Z';

const buildUniversalFlatPageLayout = (
  type: PageLayoutType,
): UniversalFlatPageLayout => ({
  universalIdentifier: PAGE_LAYOUT_UNIVERSAL_IDENTIFIER,
  applicationUniversalIdentifier: 'application-universal-identifier',
  name: 'Layout',
  type,
  isSystemSideEffect: false,
  isFirstTabPinned: false,
  width: PageLayoutWidth.WIDE,
  isPrivate: false,
  createdByUserWorkspaceId: null,
  objectMetadataUniversalIdentifier: null,
  defaultTabToFocusOnMobileAndSidePanelUniversalIdentifier: null,
  tabUniversalIdentifiers: [],
  filterUniversalIdentifiers: [],
  navigationMenuItemUniversalIdentifiers: [],
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
});

const PAGE_LAYOUT_FILTER: UniversalFlatPageLayoutFilter = {
  universalIdentifier: '00000000-0000-0000-0000-000000000001',
  applicationUniversalIdentifier: 'application-universal-identifier',
  pageLayoutUniversalIdentifier: PAGE_LAYOUT_UNIVERSAL_IDENTIFIER,
  fieldMetadataUniversalIdentifier: null,
  targetObjectMetadataUniversalIdentifier: null,
  type: 'DATE',
  label: 'Company name',
  icon: null,
  position: 0,
  defaultValue: null,
  isActive: true,
  overrides: null,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
};

const buildPageLayoutMaps = (
  type: PageLayoutType,
): MetadataUniversalFlatEntityMaps<'pageLayout'> => {
  const flatPageLayoutMaps = createEmptyFlatEntityMaps();

  addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
    universalFlatEntity: buildUniversalFlatPageLayout(type),
    universalFlatEntityMapsToMutate: flatPageLayoutMaps,
  });

  return flatPageLayoutMaps;
};

const buildPageLayoutFilterMaps = (
  pageLayoutFilters: UniversalFlatPageLayoutFilter[],
): MetadataUniversalFlatEntityMaps<'pageLayoutFilter'> => {
  const flatPageLayoutFilterMaps = createEmptyFlatEntityMaps();

  for (const pageLayoutFilter of pageLayoutFilters) {
    addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
      universalFlatEntity: pageLayoutFilter,
      universalFlatEntityMapsToMutate: flatPageLayoutFilterMaps,
    });
  }

  return flatPageLayoutFilterMaps;
};

const buildActionsReport = ({
  pageLayoutType,
  isPageLayoutUpdated,
}: {
  pageLayoutType: PageLayoutType;
  isPageLayoutUpdated: boolean;
}): Pick<OrchestratorActionsReport, 'pageLayout'> => ({
  pageLayout: {
    create: [],
    update: isPageLayoutUpdated
      ? [
          {
            type: 'update',
            metadataName: 'pageLayout',
            universalIdentifier: PAGE_LAYOUT_UNIVERSAL_IDENTIFIER,
            update: { type: pageLayoutType },
          },
        ]
      : [],
    delete: [],
  },
});

const validate = ({
  pageLayoutType,
  pageLayoutFilters,
  isPageLayoutUpdated,
}: {
  pageLayoutType: PageLayoutType;
  pageLayoutFilters: UniversalFlatPageLayoutFilter[];
  isPageLayoutUpdated: boolean;
}) =>
  validatePageLayoutFilterPageLayoutTypeCrossEntity({
    optimisticUniversalFlatMaps: {
      flatPageLayoutMaps: buildPageLayoutMaps(pageLayoutType),
      flatPageLayoutFilterMaps: buildPageLayoutFilterMaps(pageLayoutFilters),
    },
    orchestratorActionsReport: buildActionsReport({
      pageLayoutType,
      isPageLayoutUpdated,
    }),
  });

describe('validatePageLayoutFilterPageLayoutTypeCrossEntity', () => {
  it('should reject an updated page layout with filters whose type does not support filters', () => {
    const { pageLayout } = validate({
      pageLayoutType: PageLayoutType.RECORD_PAGE,
      pageLayoutFilters: [PAGE_LAYOUT_FILTER],
      isPageLayoutUpdated: true,
    });

    expect(pageLayout).toHaveLength(1);
    expect(pageLayout[0].flatEntityMinimalInformation).toEqual({
      universalIdentifier: PAGE_LAYOUT_UNIVERSAL_IDENTIFIER,
    });
    expect(pageLayout[0].errors[0].code).toBe(
      PageLayoutExceptionCode.INVALID_PAGE_LAYOUT_DATA,
    );
    expect(pageLayout[0].errors[0].value).toBe(PageLayoutType.RECORD_PAGE);
  });

  it.each([PageLayoutType.DASHBOARD, PageLayoutType.STANDALONE_PAGE])(
    'should accept an updated %s page layout with filters',
    (pageLayoutType) => {
      expect(
        validate({
          pageLayoutType,
          pageLayoutFilters: [PAGE_LAYOUT_FILTER],
          isPageLayoutUpdated: true,
        }).pageLayout,
      ).toEqual([]);
    },
  );

  it('should accept an updated page layout without filters', () => {
    expect(
      validate({
        pageLayoutType: PageLayoutType.RECORD_PAGE,
        pageLayoutFilters: [],
        isPageLayoutUpdated: true,
      }).pageLayout,
    ).toEqual([]);
  });

  it('should ignore page layouts that are not updated', () => {
    expect(
      validate({
        pageLayoutType: PageLayoutType.RECORD_PAGE,
        pageLayoutFilters: [PAGE_LAYOUT_FILTER],
        isPageLayoutUpdated: false,
      }).pageLayout,
    ).toEqual([]);
  });
});

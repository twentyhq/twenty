import {
  PageLayoutType,
  PageLayoutWidth,
  ViewFilterOperand,
} from 'twenty-shared/types';
import { v4 } from 'uuid';

import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { PageLayoutFilterExceptionCode } from 'src/engine/metadata-modules/page-layout-filter/exceptions/page-layout-filter.exception';
import { PageLayoutExceptionCode } from 'src/engine/metadata-modules/page-layout/exceptions/page-layout.exception';
import { type UniversalFlatPageLayoutFilter } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-filter.type';
import { type UniversalFlatPageLayout } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout.type';
import { addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/add-universal-flat-entity-to-universal-flat-entity-maps-through-mutation-or-throw.util';
import { FlatPageLayoutFilterValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-page-layout-filter-validator.service';

const APPLICATION_UNIVERSAL_IDENTIFIER = v4();
const NOW = new Date().toISOString();

const DASHBOARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIER = v4();
const STANDALONE_PAGE_LAYOUT_UNIVERSAL_IDENTIFIER = v4();
const RECORD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIER = v4();

const buildUniversalFlatPageLayout = ({
  universalIdentifier,
  type,
}: {
  universalIdentifier: string;
  type: PageLayoutType;
}): UniversalFlatPageLayout => ({
  universalIdentifier,
  applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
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

const PAGE_LAYOUTS = [
  buildUniversalFlatPageLayout({
    universalIdentifier: DASHBOARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIER,
    type: PageLayoutType.DASHBOARD,
  }),
  buildUniversalFlatPageLayout({
    universalIdentifier: STANDALONE_PAGE_LAYOUT_UNIVERSAL_IDENTIFIER,
    type: PageLayoutType.STANDALONE_PAGE,
  }),
  buildUniversalFlatPageLayout({
    universalIdentifier: RECORD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIER,
    type: PageLayoutType.RECORD_PAGE,
  }),
];

const EXISTING_PAGE_LAYOUT_FILTER: UniversalFlatPageLayoutFilter = {
  universalIdentifier: v4(),
  applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
  pageLayoutUniversalIdentifier: DASHBOARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIER,
  fieldMetadataUniversalIdentifier: null,
  targetObjectMetadataUniversalIdentifier: null,
  type: 'DATE',
  label: 'Period',
  icon: null,
  position: 0,
  defaultValue: null,
  isActive: true,
  overrides: null,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
};

const buildCommonValidationArgs = () => {
  const optimisticFlatEntityMapsAndRelatedFlatEntityMaps =
    createEmptyAllFlatEntityMaps();

  for (const pageLayout of PAGE_LAYOUTS) {
    addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
      universalFlatEntity: pageLayout,
      universalFlatEntityMapsToMutate:
        optimisticFlatEntityMapsAndRelatedFlatEntityMaps.flatPageLayoutMaps,
    });
  }

  addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
    universalFlatEntity: EXISTING_PAGE_LAYOUT_FILTER,
    universalFlatEntityMapsToMutate:
      optimisticFlatEntityMapsAndRelatedFlatEntityMaps.flatPageLayoutFilterMaps,
  });

  return { optimisticFlatEntityMapsAndRelatedFlatEntityMaps };
};

const buildCreationValidationArgs = (
  pageLayoutFilter: Partial<UniversalFlatPageLayoutFilter>,
): Parameters<
  FlatPageLayoutFilterValidatorService['validateFlatPageLayoutFilterCreation']
>[0] => {
  const commonValidationArgs = buildCommonValidationArgs();

  return {
    ...commonValidationArgs,
    flatEntityToValidate: {
      ...EXISTING_PAGE_LAYOUT_FILTER,
      universalIdentifier: v4(),
      ...pageLayoutFilter,
    },
  };
};

type PageLayoutFilterUpdateArgs = Parameters<
  FlatPageLayoutFilterValidatorService['validateFlatPageLayoutFilterUpdate']
>[0];

const buildUpdateValidationArgs = (
  flatEntityUpdate: PageLayoutFilterUpdateArgs['flatEntityUpdate'],
): PageLayoutFilterUpdateArgs => ({
  ...buildCommonValidationArgs(),
  flatEntityUpdate,
  universalIdentifier: EXISTING_PAGE_LAYOUT_FILTER.universalIdentifier,
});

describe('FlatPageLayoutFilterValidatorService creation validation', () => {
  const validator = new FlatPageLayoutFilterValidatorService();

  it.each([
    DASHBOARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIER,
    STANDALONE_PAGE_LAYOUT_UNIVERSAL_IDENTIFIER,
  ])(
    'accepts a date filter without a source field on a supported layout (%s)',
    (pageLayoutUniversalIdentifier) => {
      const { errors } = validator.validateFlatPageLayoutFilterCreation(
        buildCreationValidationArgs({ pageLayoutUniversalIdentifier }),
      );

      expect(errors).toEqual([]);
    },
  );

  it('rejects a filter on a record page layout', () => {
    const { errors } = validator.validateFlatPageLayoutFilterCreation(
      buildCreationValidationArgs({
        pageLayoutUniversalIdentifier: RECORD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIER,
      }),
    );

    expect(errors).toHaveLength(1);
    expect(errors[0].code).toBe(
      PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
    );
    expect(errors[0].value).toBe(PageLayoutType.RECORD_PAGE);
  });

  it('rejects a filter on a page layout that does not exist', () => {
    const { errors } = validator.validateFlatPageLayoutFilterCreation(
      buildCreationValidationArgs({ pageLayoutUniversalIdentifier: v4() }),
    );

    expect(errors).toHaveLength(1);
    expect(errors[0].code).toBe(PageLayoutExceptionCode.PAGE_LAYOUT_NOT_FOUND);
  });

  it('rejects an empty label', () => {
    const { errors } = validator.validateFlatPageLayoutFilterCreation(
      buildCreationValidationArgs({ label: '' }),
    );

    expect(errors).toHaveLength(1);
    expect(errors[0].message).toBe('Page layout filter label is required');
  });

  it('rejects a source field on a date filter', () => {
    const { errors } = validator.validateFlatPageLayoutFilterCreation(
      buildCreationValidationArgs({ fieldMetadataUniversalIdentifier: v4() }),
    );

    expect(errors).toHaveLength(1);
    expect(errors[0].code).toBe(
      PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
    );
  });

  it('accepts a date range without a source field', () => {
    const { errors } = validator.validateFlatPageLayoutFilterCreation(
      buildCreationValidationArgs({
        defaultValue: {
          operand: ViewFilterOperand.IS_BETWEEN,
          value: '{"start":"2026-12-01","end":"2026-12-31"}',
        },
      }),
    );

    expect(errors).toEqual([]);
  });

  it('rejects a default operand that is incompatible with dates', () => {
    const { errors } = validator.validateFlatPageLayoutFilterCreation(
      buildCreationValidationArgs({
        defaultValue: {
          operand: ViewFilterOperand.CONTAINS,
          value: 'Acme',
        },
      }),
    );

    expect(errors).toHaveLength(1);
    expect(errors[0].code).toBe(
      PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
    );
  });

  it('rejects a default value that is not valid for its operand', () => {
    const { errors } = validator.validateFlatPageLayoutFilterCreation(
      buildCreationValidationArgs({
        defaultValue: {
          operand: ViewFilterOperand.IS_AFTER,
          value: 'not-a-date',
        },
      }),
    );

    expect(errors).toHaveLength(1);
    expect(errors[0].code).toBe(
      PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
    );
  });
});

describe('FlatPageLayoutFilterValidatorService deletion validation', () => {
  const validator = new FlatPageLayoutFilterValidatorService();

  it('accepts the deletion of an existing filter', () => {
    const { errors } = validator.validateFlatPageLayoutFilterDeletion({
      ...buildCreationValidationArgs({}),
      flatEntityToValidate: EXISTING_PAGE_LAYOUT_FILTER,
    });

    expect(errors).toEqual([]);
  });

  it('rejects the deletion of a filter that does not exist', () => {
    const { errors } = validator.validateFlatPageLayoutFilterDeletion(
      buildCreationValidationArgs({}),
    );

    expect(errors).toHaveLength(1);
    expect(errors[0].code).toBe(
      PageLayoutFilterExceptionCode.PAGE_LAYOUT_FILTER_NOT_FOUND,
    );
  });
});

describe('FlatPageLayoutFilterValidatorService update validation', () => {
  const validator = new FlatPageLayoutFilterValidatorService();

  it('accepts an update of the editable properties', () => {
    const { errors } = validator.validateFlatPageLayoutFilterUpdate(
      buildUpdateValidationArgs({
        label: 'Renamed',
        icon: 'IconFilter',
        position: 4,
        defaultValue: { operand: ViewFilterOperand.IS, value: '2026-12-01' },
      }),
    );

    expect(errors).toEqual([]);
  });

  it('rejects adding a source field to a date filter', () => {
    const { errors } = validator.validateFlatPageLayoutFilterUpdate(
      buildUpdateValidationArgs({ fieldMetadataUniversalIdentifier: v4() }),
    );

    expect(errors).toHaveLength(1);
    expect(errors[0].code).toBe(
      PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
    );
    expect(errors[0].message).toBe(
      'Only a select filter can have a source field',
    );
  });

  it('rejects a change of the page layout', () => {
    const { errors } = validator.validateFlatPageLayoutFilterUpdate(
      buildUpdateValidationArgs({
        pageLayoutUniversalIdentifier:
          STANDALONE_PAGE_LAYOUT_UNIVERSAL_IDENTIFIER,
      }),
    );

    expect(errors).toHaveLength(1);
    expect(errors[0].code).toBe(
      PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
    );
    expect(errors[0].message).toBe(
      'Page layout filter page layout cannot be changed after creation',
    );
  });

  it('rejects an empty label', () => {
    const { errors } = validator.validateFlatPageLayoutFilterUpdate(
      buildUpdateValidationArgs({ label: '' }),
    );

    expect(errors).toHaveLength(1);
    expect(errors[0].message).toBe('Page layout filter label is required');
  });

  it('rejects a default operand that is incompatible with dates', () => {
    const { errors } = validator.validateFlatPageLayoutFilterUpdate(
      buildUpdateValidationArgs({
        defaultValue: {
          operand: ViewFilterOperand.GREATER_THAN_OR_EQUAL,
          value: '10',
        },
      }),
    );

    expect(errors).toHaveLength(1);
    expect(errors[0].code).toBe(
      PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
    );
  });
});

import { FeatureFlagKey } from 'twenty-shared/types';
import { v4 } from 'uuid';

import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { PageLayoutFilterExceptionCode } from 'src/engine/metadata-modules/page-layout-filter/exceptions/page-layout-filter.exception';
import { type WorkspaceMigrationBuilderAdditionalCacheDataMaps } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-builder-additional-cache-data-maps.type';
import { type UniversalFlatPageLayoutFilter } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-filter.type';
import { addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/add-universal-flat-entity-to-universal-flat-entity-maps-through-mutation-or-throw.util';
import { type FlatEntityUpdateValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-update-validation-args.type';
import { FlatPageLayoutFilterValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-page-layout-filter-validator.service';

const APPLICATION_UNIVERSAL_IDENTIFIER = v4();
const NOW = new Date().toISOString();

const EXISTING_PAGE_LAYOUT_FILTER: UniversalFlatPageLayoutFilter = {
  universalIdentifier: v4(),
  applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
  pageLayoutUniversalIdentifier: v4(),
  fieldMetadataUniversalIdentifier: v4(),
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

const buildFeatureFlagsMap =
  (): WorkspaceMigrationBuilderAdditionalCacheDataMaps['featureFlagsMap'] =>
    Object.values(FeatureFlagKey).reduce(
      (featureFlagsMap, key) => ({ ...featureFlagsMap, [key]: false }),
      {} as WorkspaceMigrationBuilderAdditionalCacheDataMaps['featureFlagsMap'],
    );

const buildUpdateValidationArgs = (
  flatEntityUpdate: FlatEntityUpdateValidationArgs<'pageLayoutFilter'>['flatEntityUpdate'],
): FlatEntityUpdateValidationArgs<'pageLayoutFilter'> => {
  const optimisticFlatEntityMapsAndRelatedFlatEntityMaps =
    createEmptyAllFlatEntityMaps();

  addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
    universalFlatEntity: EXISTING_PAGE_LAYOUT_FILTER,
    universalFlatEntityMapsToMutate:
      optimisticFlatEntityMapsAndRelatedFlatEntityMaps.flatPageLayoutFilterMaps,
  });

  return {
    additionalCacheDataMaps: {
      featureFlagsMap: buildFeatureFlagsMap(),
      billingEntitlements: {},
    },
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
    finalFlatEntityMaps:
      optimisticFlatEntityMapsAndRelatedFlatEntityMaps.flatPageLayoutFilterMaps,
    workspaceId: v4(),
    buildOptions: {
      isSystemBuild: false,
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      workspaceCustomApplicationUniversalIdentifier:
        APPLICATION_UNIVERSAL_IDENTIFIER,
      flatApplicationMaps: { byId: {}, idByUniversalIdentifier: {} },
    },
    flatEntityUpdate,
    universalIdentifier: EXISTING_PAGE_LAYOUT_FILTER.universalIdentifier,
  };
};

describe('FlatPageLayoutFilterValidatorService update validation', () => {
  const validator = new FlatPageLayoutFilterValidatorService();

  it('accepts an update of the editable properties', () => {
    const { errors } = validator.validateFlatPageLayoutFilterUpdate(
      buildUpdateValidationArgs({
        label: 'Renamed',
        icon: 'IconFilter',
        position: 4,
      }),
    );

    expect(errors).toEqual([]);
  });

  it('rejects a change of the source field', () => {
    const { errors } = validator.validateFlatPageLayoutFilterUpdate(
      buildUpdateValidationArgs({ fieldMetadataUniversalIdentifier: v4() }),
    );

    expect(errors).toHaveLength(1);
    expect(errors[0].code).toBe(
      PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
    );
    expect(errors[0].message).toBe(
      'Page layout filter source field cannot be changed after creation',
    );
  });

  it('rejects a change of the page layout', () => {
    const { errors } = validator.validateFlatPageLayoutFilterUpdate(
      buildUpdateValidationArgs({ pageLayoutUniversalIdentifier: v4() }),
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
});

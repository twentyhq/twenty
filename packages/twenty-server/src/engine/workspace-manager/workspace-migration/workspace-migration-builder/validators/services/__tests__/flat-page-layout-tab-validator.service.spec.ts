import { FeatureFlagKey } from 'twenty-shared/types';
import { v4 } from 'uuid';

import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { TWENTY_STANDARD_APPLICATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-standard-applications';
import { type WorkspaceMigrationBuilderAdditionalCacheDataMaps } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-builder-additional-cache-data-maps.type';
import { type UniversalFlatPageLayoutTab } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-tab.type';
import { addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/add-universal-flat-entity-to-universal-flat-entity-maps-through-mutation-or-throw.util';
import { buildUniversalFlatPageLayoutTab } from 'src/engine/workspace-manager/workspace-migration/utils/__tests__/build-universal-flat-page-layout-tab.test-util';
import { type FlatEntityUpdateValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-update-validation-args.type';
import { FlatPageLayoutTabValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-page-layout-tab-validator.service';

const WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER = v4();

const standardTab: UniversalFlatPageLayoutTab = {
  ...buildUniversalFlatPageLayoutTab({
    universalIdentifier: v4(),
    pageLayoutUniversalIdentifier: v4(),
  }),
  applicationUniversalIdentifier:
    TWENTY_STANDARD_APPLICATION.universalIdentifier,
  widgetUniversalIdentifiers: [],
};

const buildFeatureFlagsMap =
  (): WorkspaceMigrationBuilderAdditionalCacheDataMaps['featureFlagsMap'] =>
    Object.values(FeatureFlagKey).reduce(
      (featureFlagsMap, key) => ({ ...featureFlagsMap, [key]: false }),
      {} as WorkspaceMigrationBuilderAdditionalCacheDataMaps['featureFlagsMap'],
    );

const validateWorkspaceUpdate = (
  flatEntityUpdate: FlatEntityUpdateValidationArgs<'pageLayoutTab'>['flatEntityUpdate'],
) => {
  const optimisticFlatEntityMapsAndRelatedFlatEntityMaps =
    createEmptyAllFlatEntityMaps();

  addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
    universalFlatEntity: standardTab,
    universalFlatEntityMapsToMutate:
      optimisticFlatEntityMapsAndRelatedFlatEntityMaps.flatPageLayoutTabMaps,
  });

  return new FlatPageLayoutTabValidatorService().validateFlatPageLayoutTabUpdate(
    {
      additionalCacheDataMaps: {
        featureFlagsMap: buildFeatureFlagsMap(),
        billingEntitlements: {},
      },
      optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
      finalFlatEntityMaps:
        optimisticFlatEntityMapsAndRelatedFlatEntityMaps.flatPageLayoutTabMaps,
      workspaceId: v4(),
      buildOptions: {
        isSystemBuild: false,
        applicationUniversalIdentifier:
          WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
        workspaceCustomApplicationUniversalIdentifier:
          WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER,
        flatApplicationMaps: { byId: {}, idByUniversalIdentifier: {} },
      },
      flatEntityUpdate,
      universalIdentifier: standardTab.universalIdentifier,
    },
  );
};

const errorCodes = (result: { errors: { code: string }[] }) =>
  result.errors.map(({ code }) => code);

describe('FlatPageLayoutTabValidatorService', () => {
  it('validates both a changed rule and the workspace override that hides it', () => {
    const result = validateWorkspaceUpdate({
      conditionalAvailability: {
        type: 'FIELD',
        record: 'currentRecord',
        fieldUniversalIdentifier: 'missing-owner-field',
      },
      overrides: {
        [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: {
          conditionalAvailability: {
            type: 'FIELD',
            record: 'currentRecord',
            fieldUniversalIdentifier: 'missing-override-field',
          },
        },
      },
    });

    expect(result.errors.map(({ value }) => value)).toEqual([
      'missing-owner-field',
      'missing-override-field',
    ]);
  });

  it('accepts a workspace override with a valid visibility rule on a standard tab', () => {
    const result = validateWorkspaceUpdate({
      overrides: {
        [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: {
          conditionalAvailability: {
            type: 'COMPARISON',
            operator: 'EQUAL',
            left: { type: 'VARIABLE', path: 'device' },
            right: { type: 'LITERAL', value: 'MOBILE' },
          },
        },
      },
    });

    expect(errorCodes(result)).toEqual([]);
  });

  it('refuses a workspace override with an unknown variable on a standard tab', () => {
    const result = validateWorkspaceUpdate({
      overrides: {
        [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: {
          conditionalAvailability: {
            type: 'COMPARISON',
            operator: 'EQUAL',
            left: { type: 'VARIABLE', path: 'unknownVariable' },
            right: { type: 'LITERAL', value: 'x' },
          },
        },
      },
    });

    expect(errorCodes(result)).toEqual(['INVALID_PAGE_LAYOUT_TAB_DATA']);
  });
});

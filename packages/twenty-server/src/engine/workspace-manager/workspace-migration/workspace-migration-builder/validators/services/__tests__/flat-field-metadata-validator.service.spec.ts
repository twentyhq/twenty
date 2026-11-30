import { FeatureFlagKey, FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { FlatFieldMetadataTypeValidatorService } from 'src/engine/metadata-modules/flat-field-metadata/services/flat-field-metadata-type-validator.service';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import {
  FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
  FORMULA_FLAT_OBJECT_METADATA_MAPS_MOCK,
} from 'src/engine/metadata-modules/formula-field/__mocks__/formula-field-flat-entity-maps.mock';
import { setFormulaFieldTrees } from 'src/engine/metadata-modules/formula-field/utils/set-formula-field-trees.util';
import { type WorkspaceMigrationBuilderAdditionalCacheDataMaps } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-builder-additional-cache-data-maps.type';
import { FlatFieldMetadataValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-field-metadata-validator.service';

const APPLICATION_UNIVERSAL_IDENTIFIER = v4();
const GADGET_COUNT_UNIVERSAL_IDENTIFIER = 'supplier-gadget-count-uid';

const storedGadgetCount =
  FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK.byUniversalIdentifier[
    GADGET_COUNT_UNIVERSAL_IDENTIFIER
  ];

if (!isDefined(storedGadgetCount)) {
  throw new Error('Missing gadgetCount mock');
}

// Saved as text by an earlier sync, then compiled again by the build under validation
const TEXT_ONLY_FLAT_FIELD_METADATA_MAPS: FlatEntityMaps<FlatFieldMetadata> = {
  ...FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
  byUniversalIdentifier: {
    ...FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK.byUniversalIdentifier,
    [GADGET_COUNT_UNIVERSAL_IDENTIFIER]: {
      ...storedGadgetCount,
      formula: { expression: 'count(gadgets)' },
    },
  },
};

const doubledCount = setFormulaFieldTrees({
  universalFlatFieldMetadata: getFlatFieldMetadataMock({
    universalIdentifier: 'supplier-doubled-count-uid',
    name: 'doubledCount',
    type: FieldMetadataType.NUMBER,
    objectMetadataId: 'supplier-object',
    objectMetadataUniversalIdentifier: 'supplier-object-uid',
    formula: { expression: 'gadgetCount * 2' },
  }),
  universalFlatObjectMetadataMaps: FORMULA_FLAT_OBJECT_METADATA_MAPS_MOCK,
  universalFlatFieldMetadataMaps: FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
});

const buildFeatureFlagsMap =
  (): WorkspaceMigrationBuilderAdditionalCacheDataMaps['featureFlagsMap'] =>
    Object.values(FeatureFlagKey).reduce(
      (featureFlagsMap, key) => ({
        ...featureFlagsMap,
        [key]: key === FeatureFlagKey.IS_FORMULA_FIELD_ENABLED,
      }),
      {} as WorkspaceMigrationBuilderAdditionalCacheDataMaps['featureFlagsMap'],
    );

const buildFlatFieldMetadataValidatorService = () =>
  new FlatFieldMetadataValidatorService({
    validateFlatFieldMetadataTypeSpecificities: () => [],
  } as unknown as FlatFieldMetadataTypeValidatorService);

const BUILD_ARGS = {
  optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
    ...createEmptyAllFlatEntityMaps(),
    flatFieldMetadataMaps: TEXT_ONLY_FLAT_FIELD_METADATA_MAPS,
    flatObjectMetadataMaps: FORMULA_FLAT_OBJECT_METADATA_MAPS_MOCK,
  },
  additionalCacheDataMaps: {
    featureFlagsMap: buildFeatureFlagsMap(),
    billingEntitlements: {},
  },
  workspaceId: v4(),
  buildOptions: {
    isSystemBuild: false,
    applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    workspaceCustomApplicationUniversalIdentifier:
      APPLICATION_UNIVERSAL_IDENTIFIER,
    flatApplicationMaps: { byId: {}, idByUniversalIdentifier: {} },
  },
};

const validateDoubledCountCreation = (
  finalFlatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>,
) =>
  buildFlatFieldMetadataValidatorService()
    .validateFlatFieldMetadataCreation({
      ...BUILD_ARGS,
      flatEntityToValidate: doubledCount,
      finalFlatEntityMaps: finalFlatFieldMetadataMaps,
      remainingFlatEntityMapsToValidate: { byUniversalIdentifier: {} },
    })
    .errors.map(({ message }) => message);

const STOCK_VALUE_UNIVERSAL_IDENTIFIER = 'supplier-stock-value-uid';

const stockValue =
  FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK.byUniversalIdentifier[
    STOCK_VALUE_UNIVERSAL_IDENTIFIER
  ];

if (!isDefined(stockValue)) {
  throw new Error('Missing stockValue mock');
}

const stockValueReadingGadgetCount = setFormulaFieldTrees({
  universalFlatFieldMetadata: {
    ...stockValue,
    formula: { expression: 'gadgetCount * 2 + count(gadgets)' },
  },
  universalFlatObjectMetadataMaps: FORMULA_FLAT_OBJECT_METADATA_MAPS_MOCK,
  universalFlatFieldMetadataMaps: FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
});

const validateStockValueUpdate = (
  finalFlatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>,
) =>
  buildFlatFieldMetadataValidatorService()
    .validateFlatFieldMetadataUpdate({
      ...BUILD_ARGS,
      universalIdentifier: STOCK_VALUE_UNIVERSAL_IDENTIFIER,
      flatEntityUpdate: { formula: stockValueReadingGadgetCount.formula },
      finalFlatEntityMaps: {
        ...finalFlatFieldMetadataMaps,
        byUniversalIdentifier: {
          ...finalFlatFieldMetadataMaps.byUniversalIdentifier,
          [STOCK_VALUE_UNIVERSAL_IDENTIFIER]: stockValueReadingGadgetCount,
        },
      },
    })
    .errors.map(({ message }) => message);

describe('FlatFieldMetadataValidatorService', () => {
  it('should let a new formula read a formula compiled again in the same build, before its update is validated', () => {
    expect(
      validateDoubledCountCreation(FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK),
    ).toEqual([]);
  });

  it('should refuse a new formula reading a formula that stays text', () => {
    expect(
      validateDoubledCountCreation(TEXT_ONLY_FLAT_FIELD_METADATA_MAPS),
    ).toEqual([expect.stringContaining('Invalid formula: Unknown field')]);
  });

  it('should let an updated formula read a formula compiled again in the same build, whatever the update order', () => {
    expect(
      validateStockValueUpdate(FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK),
    ).toEqual([]);
  });

  it('should refuse an updated formula reading a formula that stays text', () => {
    expect(
      validateStockValueUpdate(TEXT_ONLY_FLAT_FIELD_METADATA_MAPS),
    ).toEqual([expect.stringContaining('Invalid formula: Unknown field')]);
  });
});

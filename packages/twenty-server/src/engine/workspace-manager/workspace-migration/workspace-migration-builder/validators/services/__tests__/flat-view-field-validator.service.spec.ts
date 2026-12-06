import {
  type ConditionalEvaluationNode,
  buildDeviceConditionalEvaluationNode,
} from 'twenty-shared/conditional-evaluation';
import {
  FeatureFlagKey,
  FieldMetadataType,
  ViewType,
} from 'twenty-shared/types';
import { v4 } from 'uuid';

import { fromViewManifestToUniversalFlatView } from 'src/engine/core-modules/application/application-manifest/converters/from-view-manifest-to-universal-flat-view.util';
import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type WorkspaceMigrationBuilderAdditionalCacheDataMaps } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-builder-additional-cache-data-maps.type';
import { type AllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/all-universal-flat-entity-maps.type';
import { addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/add-universal-flat-entity-to-universal-flat-entity-maps-through-mutation-or-throw.util';
import { buildUniversalFlatViewField } from 'src/engine/workspace-manager/workspace-migration/utils/__tests__/build-universal-flat-view-field.test-util';
import { FlatViewFieldValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-view-field-validator.service';

const APPLICATION_UNIVERSAL_IDENTIFIER = v4();
const VIEW_UNIVERSAL_IDENTIFIER = v4();

const buildFeatureFlagsMap =
  (): WorkspaceMigrationBuilderAdditionalCacheDataMaps['featureFlagsMap'] =>
    Object.values(FeatureFlagKey).reduce(
      (featureFlagsMap, key) => ({ ...featureFlagsMap, [key]: false }),
      {} as WorkspaceMigrationBuilderAdditionalCacheDataMaps['featureFlagsMap'],
    );

const validateCreation = ({
  viewType,
  conditionalAvailability,
}: {
  viewType: ViewType;
  conditionalAvailability: ConditionalEvaluationNode;
}) => {
  const optimisticFlatEntityMapsAndRelatedFlatEntityMaps: AllUniversalFlatEntityMaps =
    createEmptyAllFlatEntityMaps();

  addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
    universalFlatEntity: getFlatObjectMetadataMock({
      universalIdentifier: 'person',
    }),
    universalFlatEntityMapsToMutate:
      optimisticFlatEntityMapsAndRelatedFlatEntityMaps.flatObjectMetadataMaps,
  });

  for (const [fieldUniversalIdentifier, objectUniversalIdentifier] of [
    ['personName', 'person'],
    ['companyName', 'company'],
  ]) {
    addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
      universalFlatEntity: getFlatFieldMetadataMock({
        universalIdentifier: fieldUniversalIdentifier,
        objectMetadataId: objectUniversalIdentifier,
        objectMetadataUniversalIdentifier: objectUniversalIdentifier,
        type: FieldMetadataType.TEXT,
      }),
      universalFlatEntityMapsToMutate:
        optimisticFlatEntityMapsAndRelatedFlatEntityMaps.flatFieldMetadataMaps,
    });
  }

  addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
    universalFlatEntity: {
      ...fromViewManifestToUniversalFlatView({
        viewManifest: {
          universalIdentifier: VIEW_UNIVERSAL_IDENTIFIER,
          name: 'Fields',
          objectUniversalIdentifier: 'person',
          type: viewType,
        },
        applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
        now: '2026-01-01T00:00:00.000Z',
      }),
      viewFieldUniversalIdentifiers: [],
      viewFilterUniversalIdentifiers: [],
      viewFilterGroupUniversalIdentifiers: [],
      viewGroupUniversalIdentifiers: [],
      viewSortUniversalIdentifiers: [],
      viewFieldGroupUniversalIdentifiers: [],
    },
    universalFlatEntityMapsToMutate:
      optimisticFlatEntityMapsAndRelatedFlatEntityMaps.flatViewMaps,
  });

  return new FlatViewFieldValidatorService().validateFlatViewFieldCreation({
    additionalCacheDataMaps: {
      featureFlagsMap: buildFeatureFlagsMap(),
      billingEntitlements: {},
    },
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
    remainingFlatEntityMapsToValidate:
      optimisticFlatEntityMapsAndRelatedFlatEntityMaps.flatViewFieldMaps,
    workspaceId: v4(),
    buildOptions: {
      isSystemBuild: false,
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      workspaceCustomApplicationUniversalIdentifier:
        APPLICATION_UNIVERSAL_IDENTIFIER,
      flatApplicationMaps: { byId: {}, idByUniversalIdentifier: {} },
    },
    flatEntityToValidate: {
      ...buildUniversalFlatViewField({ universalIdentifier: v4() }),
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      fieldMetadataUniversalIdentifier: 'personName',
      viewUniversalIdentifier: VIEW_UNIVERSAL_IDENTIFIER,
      conditionalAvailability,
    },
  });
};

const errorMessages = (result: { errors: { message: string }[] }) =>
  result.errors.map(({ message }) => message);

describe('FlatViewFieldValidatorService', () => {
  describe('conditionalAvailability', () => {
    it('accepts a rule on a field of the view object in a fields widget', () => {
      const result = validateCreation({
        viewType: ViewType.FIELDS_WIDGET,
        conditionalAvailability: {
          type: 'FIELD',
          record: 'currentRecord',
          fieldUniversalIdentifier: 'personName',
        },
      });

      expect(errorMessages(result)).toEqual([]);
    });

    it('refuses a rule on a field of another object', () => {
      const result = validateCreation({
        viewType: ViewType.FIELDS_WIDGET,
        conditionalAvailability: {
          type: 'FIELD',
          record: 'currentRecord',
          fieldUniversalIdentifier: 'companyName',
        },
      });

      expect(result.errors).toMatchObject([
        { code: 'INVALID_VIEW_DATA', value: 'companyName' },
      ]);
    });

    it('refuses a rule on a view field outside a fields widget', () => {
      const result = validateCreation({
        viewType: ViewType.TABLE,
        conditionalAvailability: buildDeviceConditionalEvaluationNode('MOBILE'),
      });

      expect(errorMessages(result)).toEqual([
        'Visibility restrictions are only supported on view fields of a fields widget',
      ]);
    });
  });
});

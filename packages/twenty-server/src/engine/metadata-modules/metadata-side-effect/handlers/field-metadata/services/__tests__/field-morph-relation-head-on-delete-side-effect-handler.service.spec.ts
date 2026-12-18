import { FieldMetadataType } from 'twenty-shared/types';

import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { FieldMorphRelationHeadOnDeleteSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/field-metadata/services/field-morph-relation-head-on-delete-side-effect-handler.service';

const APPLICATION = 'application';
const OTHER_APPLICATION = 'other-application';
const OBJECT = 'object';
const OTHER_OBJECT = 'other-object';
const MORPH_ID = 'morph-id';

const target = getFlatFieldMetadataMock({
  universalIdentifier: 'target',
  objectMetadataId: 'object-id',
  type: FieldMetadataType.MORPH_RELATION,
  morphId: MORPH_ID,
  objectMetadataUniversalIdentifier: OBJECT,
  applicationUniversalIdentifier: APPLICATION,
  relationTargetObjectMetadataUniversalIdentifier: 'target-object',
});

const buildFieldAtMorphId = (
  overrides: Partial<FlatFieldMetadata>,
): FlatFieldMetadata =>
  getFlatFieldMetadataMock({
    universalIdentifier: MORPH_ID,
    objectMetadataId: 'object-id',
    type: FieldMetadataType.MORPH_RELATION,
    morphId: MORPH_ID,
    objectMetadataUniversalIdentifier: OBJECT,
    applicationUniversalIdentifier: APPLICATION,
    ...overrides,
  });

const buildSideEffects = (fieldAtMorphId: FlatFieldMetadata) => {
  const relatedFlatEntityMaps = createEmptyAllFlatEntityMaps();

  relatedFlatEntityMaps.flatFieldMetadataMaps.byUniversalIdentifier[MORPH_ID] =
    fieldAtMorphId;

  return new FieldMorphRelationHeadOnDeleteSideEffectHandlerService().buildSideEffects(
    {
      flatEntity: target,
      allFlatEntityOperationRecordByMetadataName: {
        fieldMetadata: {
          flatEntityToCreate: {},
          flatEntityToUpdate: {},
          flatEntityToDelete: { [target.universalIdentifier]: target },
        },
      },
      relatedFlatEntityMaps,
      context: {
        buildOptions: {
          isSystemBuild: false,
          applicationUniversalIdentifier: APPLICATION,
        },
        workspaceCustomApplicationUniversalIdentifier:
          'workspace-custom-application',
      },
    },
  );
};

describe('FieldMorphRelationHeadOnDeleteSideEffectHandlerService', () => {
  it('deletes the head of the morph relation when its last target is deleted', () => {
    const head = buildFieldAtMorphId({});

    expect(buildSideEffects(head)).toEqual({
      status: 'success',
      operations: {
        fieldMetadata: { flatEntityToDelete: { [MORPH_ID]: head } },
        viewField: { flatEntityToDelete: {} },
      },
    });
  });

  it.each([
    {
      case: 'a field that is not a morph relation head',
      fieldAtMorphId: buildFieldAtMorphId({
        type: FieldMetadataType.TEXT,
        morphId: null,
      }),
    },
    {
      case: 'a head on another object',
      fieldAtMorphId: buildFieldAtMorphId({
        objectMetadataUniversalIdentifier: OTHER_OBJECT,
      }),
    },
    {
      case: 'a head owned by another application',
      fieldAtMorphId: buildFieldAtMorphId({
        applicationUniversalIdentifier: OTHER_APPLICATION,
      }),
    },
  ])('does not delete $case', ({ fieldAtMorphId }) => {
    expect(buildSideEffects(fieldAtMorphId)).toEqual({ status: 'noop' });
  });
});

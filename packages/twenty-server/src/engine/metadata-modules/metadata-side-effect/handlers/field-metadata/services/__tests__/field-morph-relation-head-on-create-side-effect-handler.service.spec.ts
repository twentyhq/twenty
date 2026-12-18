import { FieldMetadataType } from 'twenty-shared/types';

import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { FieldMorphRelationHeadOnCreateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/field-metadata/services/field-morph-relation-head-on-create-side-effect-handler.service';

const APPLICATION = 'application';
const OBJECT = 'object';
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

  return new FieldMorphRelationHeadOnCreateSideEffectHandlerService().buildSideEffects(
    {
      flatEntity: target,
      allFlatEntityOperationRecordByMetadataName: {
        fieldMetadata: {
          flatEntityToCreate: { [target.universalIdentifier]: target },
          flatEntityToUpdate: {},
          flatEntityToDelete: {},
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

describe('FieldMorphRelationHeadOnCreateSideEffectHandlerService', () => {
  it('joins the existing head of the morph relation', () => {
    expect(buildSideEffects(buildFieldAtMorphId({}))).toEqual({
      status: 'noop',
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
        objectMetadataUniversalIdentifier: 'other-object',
      }),
    },
    {
      case: 'a head owned by another application',
      fieldAtMorphId: buildFieldAtMorphId({
        applicationUniversalIdentifier: 'other-application',
      }),
    },
  ])('refuses a morph id pointing at $case', ({ fieldAtMorphId }) => {
    expect(buildSideEffects(fieldAtMorphId)).toMatchObject({
      status: 'fail',
      metadataName: 'fieldMetadata',
      flatEntityMinimalInformation: { universalIdentifier: 'target' },
    });
  });
});

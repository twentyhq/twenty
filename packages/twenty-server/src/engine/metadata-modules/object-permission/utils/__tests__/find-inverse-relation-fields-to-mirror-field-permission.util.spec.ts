import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { RelationType } from 'src/engine/metadata-modules/field-metadata/interfaces/relation-type.interface';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { findInverseRelationFieldsToMirrorFieldPermission } from 'src/engine/metadata-modules/object-permission/utils/find-inverse-relation-fields-to-mirror-field-permission.util';

const TARGET_OBJECT_ID = 'calendar-event-target-object-id';
const MORPH_ID = 'target-universal-identifier';

const buildMorphRelationField = ({
  id,
  universalIdentifier,
  inverseObjectMetadataId,
}: {
  id: string;
  universalIdentifier: string;
  inverseObjectMetadataId: string | null;
}) =>
  getFlatFieldMetadataMock({
    id,
    universalIdentifier,
    objectMetadataId: TARGET_OBJECT_ID,
    type: FieldMetadataType.MORPH_RELATION,
    morphId: MORPH_ID,
    settings: { relationType: RelationType.MANY_TO_ONE },
    relationTargetObjectMetadataId: inverseObjectMetadataId,
    relationTargetFieldMetadataId: isDefined(inverseObjectMetadataId)
      ? `${inverseObjectMetadataId}-calendar-event-targets`
      : null,
  });

const headField = buildMorphRelationField({
  id: 'target',
  universalIdentifier: MORPH_ID,
  inverseObjectMetadataId: null,
});
const personTargetField = buildMorphRelationField({
  id: 'target-person',
  universalIdentifier: 'target-person-universal-identifier',
  inverseObjectMetadataId: 'person',
});
const companyTargetField = buildMorphRelationField({
  id: 'target-company',
  universalIdentifier: 'target-company-universal-identifier',
  inverseObjectMetadataId: 'company',
});
const buildRelationField = (relationType: RelationType) =>
  getFlatFieldMetadataMock({
    id: `calendar-event-${relationType}`,
    universalIdentifier: `calendar-event-${relationType}-universal-identifier`,
    objectMetadataId: TARGET_OBJECT_ID,
    type: FieldMetadataType.RELATION,
    settings: { relationType },
    relationTargetObjectMetadataId: 'calendar-event',
    relationTargetFieldMetadataId: 'calendar-event-calendar-event-targets',
  });
const manyToOneField = buildRelationField(RelationType.MANY_TO_ONE);
const textField = getFlatFieldMetadataMock({
  id: 'note',
  universalIdentifier: 'note-universal-identifier',
  objectMetadataId: TARGET_OBJECT_ID,
  type: FieldMetadataType.TEXT,
});

const flatFieldMetadatas = [
  headField,
  personTargetField,
  companyTargetField,
  manyToOneField,
  textField,
];
const flatFieldMetadataMaps = flatFieldMetadatas.reduce<
  FlatEntityMaps<FlatFieldMetadata>
>(
  (flatEntityMaps, flatEntity) =>
    addFlatEntityToFlatEntityMapsOrThrow({ flatEntity, flatEntityMaps }),
  createEmptyFlatEntityMaps(),
);

const find = (flatFieldMetadata: FlatFieldMetadata) =>
  findInverseRelationFieldsToMirrorFieldPermission({
    flatFieldMetadata,
    flatObjectMetadata: {
      fieldIds: flatFieldMetadatas.map(({ id }) => id),
    },
    flatFieldMetadataMaps,
  });

describe('findInverseRelationFieldsToMirrorFieldPermission', () => {
  it('finds the inverse field of a relation', () => {
    expect(find(manyToOneField)).toEqual([
      {
        objectMetadataId: 'calendar-event',
        fieldMetadataId: 'calendar-event-calendar-event-targets',
      },
    ]);
  });

  it('finds the inverse field of a morph relation target', () => {
    expect(find(companyTargetField)).toEqual([
      {
        objectMetadataId: 'company',
        fieldMetadataId: 'company-calendar-event-targets',
      },
    ]);
  });

  it('finds the inverse field of every target of a morph relation head', () => {
    expect(find(headField)).toEqual([
      {
        objectMetadataId: 'person',
        fieldMetadataId: 'person-calendar-event-targets',
      },
      {
        objectMetadataId: 'company',
        fieldMetadataId: 'company-calendar-event-targets',
      },
    ]);
  });

  it('finds nothing for a field that is not a relation', () => {
    expect(find(textField)).toEqual([]);
  });
});

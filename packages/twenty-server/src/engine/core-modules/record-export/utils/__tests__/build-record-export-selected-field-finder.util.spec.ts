import { FieldMetadataType, RelationType } from 'twenty-shared/types';

import { buildRecordExportSelectedFieldFinder } from 'src/engine/core-modules/record-export/utils/build-record-export-selected-field-finder.util';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

const toFlatEntityMaps = <
  TFlatEntity extends FlatFieldMetadata | FlatObjectMetadata,
>(
  flatEntities: TFlatEntity[],
) =>
  flatEntities.reduce<FlatEntityMaps<TFlatEntity>>(
    (flatEntityMaps, flatEntity) =>
      addFlatEntityToFlatEntityMapsOrThrow({ flatEntity, flatEntityMaps }),
    createEmptyFlatEntityMaps(),
  );

describe('buildRecordExportSelectedFieldFinder', () => {
  const person = getFlatObjectMetadataMock({
    id: 'person-object',
    universalIdentifier: 'person-object',
    labelSingular: 'Person',
  });
  const head = getFlatFieldMetadataMock({
    id: 'target-head',
    universalIdentifier: 'target-head',
    objectMetadataId: 'note-target-object',
    name: 'target',
    label: 'Linked to',
    type: FieldMetadataType.MORPH_RELATION,
    morphId: 'target-head',
    settings: { relationType: RelationType.MANY_TO_ONE },
  });
  const personTarget = getFlatFieldMetadataMock({
    id: 'person-target',
    universalIdentifier: 'person-target',
    objectMetadataId: head.objectMetadataId,
    name: 'targetPerson',
    label: 'Target person',
    type: FieldMetadataType.MORPH_RELATION,
    morphId: head.morphId,
    relationTargetObjectMetadataId: person.id,
    settings: { relationType: RelationType.MANY_TO_ONE },
  });
  const noteTarget = getFlatObjectMetadataMock({
    id: head.objectMetadataId,
    universalIdentifier: head.objectMetadataId,
    fieldIds: [head.id, personTarget.id],
  });
  const findField = buildRecordExportSelectedFieldFinder({
    flatObjectMetadata: noteTarget,
    flatObjectMetadataMaps: toFlatEntityMaps([person, noteTarget]),
    flatFieldMetadataMaps: toFlatEntityMaps([head, personTarget]),
    translateField: (field) => field,
    labelAggregate: ({ aggregateOperation }) => aggregateOperation,
  });

  it("labels a morph target's join column with the morph field's label", () => {
    expect(findField('targetPersonId')).toEqual({
      kind: 'joinColumn',
      relationFieldLabel: 'Linked to',
      morphTargetLabelSingular: 'Person',
    });
  });

  it("labels a morph target's lookup with the morph field's label", () => {
    expect(findField('targetPerson')).toMatchObject({
      kind: 'manyToOneRelation',
      name: 'targetPerson',
      label: 'Linked to / Person',
    });
  });
});

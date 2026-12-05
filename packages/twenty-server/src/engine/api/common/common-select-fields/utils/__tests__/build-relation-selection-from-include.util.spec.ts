import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { FieldMetadataType, RelationType } from 'twenty-shared/types';

import { CommonSelectFieldsException } from 'src/engine/api/common/common-select-fields/common-select-fields.exception';
import { buildRelationSelectionFromInclude } from 'src/engine/api/common/common-select-fields/utils/build-relation-selection-from-include.util';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

const PERSON_ID = 'person-id';
const COMPANY_ID = 'company-id';
const NOTE_ID = 'note-id';
const TIMELINE_ACTIVITY_ID = 'timeline-activity-id';

const personName = getFlatFieldMetadataMock({
  id: 'person-name',
  universalIdentifier: 'person-name',
  name: 'name',
  objectMetadataId: PERSON_ID,
  type: FieldMetadataType.TEXT,
});
const personCompany = getFlatFieldMetadataMock({
  id: 'person-company',
  universalIdentifier: 'person-company',
  name: 'company',
  objectMetadataId: PERSON_ID,
  type: FieldMetadataType.RELATION,
  settings: { relationType: RelationType.MANY_TO_ONE },
  relationTargetObjectMetadataId: COMPANY_ID,
});
const companyName = getFlatFieldMetadataMock({
  id: 'company-name',
  universalIdentifier: 'company-name',
  name: 'name',
  objectMetadataId: COMPANY_ID,
  type: FieldMetadataType.TEXT,
});
const companySecret = getFlatFieldMetadataMock({
  id: 'company-secret',
  universalIdentifier: 'company-secret',
  name: 'secret',
  objectMetadataId: COMPANY_ID,
  type: FieldMetadataType.TEXT,
});
const companyPeople = getFlatFieldMetadataMock({
  id: 'company-people',
  universalIdentifier: 'company-people',
  name: 'people',
  objectMetadataId: COMPANY_ID,
  type: FieldMetadataType.RELATION,
  settings: { relationType: RelationType.ONE_TO_MANY },
  relationTargetObjectMetadataId: PERSON_ID,
});
const companyNotes = getFlatFieldMetadataMock({
  id: 'company-notes',
  universalIdentifier: 'company-notes',
  name: 'notes',
  objectMetadataId: COMPANY_ID,
  type: FieldMetadataType.RELATION,
  settings: { relationType: RelationType.ONE_TO_MANY },
  relationTargetObjectMetadataId: NOTE_ID,
});
const companyTimelineActivities = getFlatFieldMetadataMock({
  id: 'company-timeline-activities',
  universalIdentifier: 'company-timeline-activities',
  name: 'timelineActivities',
  objectMetadataId: COMPANY_ID,
  type: FieldMetadataType.RELATION,
  settings: { relationType: RelationType.ONE_TO_MANY },
  relationTargetObjectMetadataId: TIMELINE_ACTIVITY_ID,
});
const noteTitle = getFlatFieldMetadataMock({
  id: 'note-title',
  universalIdentifier: 'note-title',
  name: 'title',
  objectMetadataId: NOTE_ID,
  type: FieldMetadataType.TEXT,
});

const personObject = getFlatObjectMetadataMock({
  universalIdentifier: PERSON_ID,
  id: PERSON_ID,
  nameSingular: 'person',
  fieldIds: [personName.id, personCompany.id],
});
const companyObject = getFlatObjectMetadataMock({
  universalIdentifier: COMPANY_ID,
  id: COMPANY_ID,
  nameSingular: 'company',
  fieldIds: [
    companyName.id,
    companySecret.id,
    companyPeople.id,
    companyNotes.id,
    companyTimelineActivities.id,
  ],
});
const noteObject = getFlatObjectMetadataMock({
  universalIdentifier: NOTE_ID,
  id: NOTE_ID,
  nameSingular: 'note',
  fieldIds: [noteTitle.id],
});

const timelineActivityObject = getFlatObjectMetadataMock({
  universalIdentifier: STANDARD_OBJECTS.timelineActivity.universalIdentifier,
  id: TIMELINE_ACTIVITY_ID,
  nameSingular: 'timelineActivity',
  fieldIds: [],
});

const buildMaps = <TEntity extends FlatFieldMetadata | FlatObjectMetadata>(
  entities: TEntity[],
) =>
  entities.reduce<FlatEntityMaps<TEntity>>(
    (maps, flatEntity) =>
      addFlatEntityToFlatEntityMapsOrThrow({
        flatEntity,
        flatEntityMaps: maps,
      }),
    createEmptyFlatEntityMaps(),
  );

const flatFieldMetadataMaps = buildMaps([
  personName,
  personCompany,
  companyName,
  companySecret,
  companyPeople,
  companyNotes,
  companyTimelineActivities,
  noteTitle,
]);
const flatObjectMetadataMaps = buildMaps([
  personObject,
  companyObject,
  noteObject,
  timelineActivityObject,
]);

const ALL_OBJECT_IDS = [PERSON_ID, COMPANY_ID, NOTE_ID, TIMELINE_ACTIVITY_ID];

const compute = ({
  includeTree,
  unreadableObjectIds = [],
  unreadableFieldIds = [],
}: {
  includeTree: Parameters<
    typeof buildRelationSelectionFromInclude
  >[0]['includeTree'];
  unreadableObjectIds?: string[];
  unreadableFieldIds?: string[];
}) =>
  buildRelationSelectionFromInclude({
    includeTree,
    flatObjectMetadata: personObject,
    flatObjectMetadataMaps,
    flatFieldMetadataMaps,
    unreadableFieldMetadataIds: new Set(unreadableFieldIds),
    readableObjectMetadataIds: new Set(
      ALL_OBJECT_IDS.filter((id) => !unreadableObjectIds.includes(id)),
    ),
  });

describe('buildRelationSelectionFromInclude', () => {
  it('should return no fields for an empty include tree', () => {
    expect(compute({ includeTree: {} })).toEqual({});
  });

  it('should select only the requested nested relations', () => {
    expect(compute({ includeTree: { company: { people: {} } } })).toEqual({
      company: {
        fieldName: 'company',
        selectedFields: {
          fields: {
            name: true,
            secret: true,
            people: true,
            notes: true,
            timelineActivities: true,
          },
          aggregates: [],
          relations: {
            people: {
              fieldName: 'people',
              selectedFields: {
                fields: { name: true, companyId: true },
                aggregates: [],
                relations: {},
              },
            },
          },
        },
      },
    });
  });

  it('should omit fields the role cannot read on included relations', () => {
    expect(
      compute({
        includeTree: { company: {} },
        unreadableFieldIds: [companySecret.id],
      }),
    ).toEqual({
      company: {
        fieldName: 'company',
        selectedFields: {
          fields: {
            name: true,
            people: true,
            notes: true,
            timelineActivities: true,
          },
          aggregates: [],
          relations: {},
        },
      },
    });
  });

  it.each(['unknown', 'constructor', 'toString'])(
    'should throw on unknown relation "%s"',
    (relationFieldName) => {
      expect(() =>
        compute({ includeTree: { [relationFieldName]: {} } }),
      ).toThrow(CommonSelectFieldsException);
    },
  );

  it('should throw when the path targets a non-relation field', () => {
    expect(() => compute({ includeTree: { name: {} } })).toThrow(
      CommonSelectFieldsException,
    );
  });

  it('should throw when the relation field is not readable', () => {
    expect(() =>
      compute({
        includeTree: { company: { notes: {} } },
        unreadableFieldIds: [companyNotes.id],
      }),
    ).toThrow(CommonSelectFieldsException);
  });

  it('should throw when the nested relation target object is not readable', () => {
    expect(() =>
      compute({
        includeTree: { company: { notes: {} } },
        unreadableObjectIds: [NOTE_ID],
      }),
    ).toThrow(CommonSelectFieldsException);
  });

  it('should throw when the relation targets an object excluded from selection', () => {
    expect(() =>
      compute({ includeTree: { company: { timelineActivities: {} } } }),
    ).toThrow(CommonSelectFieldsException);
  });
});

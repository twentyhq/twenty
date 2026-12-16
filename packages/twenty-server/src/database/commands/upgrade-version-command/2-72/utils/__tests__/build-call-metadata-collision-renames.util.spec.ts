import { FieldMetadataType, RelationType } from 'twenty-shared/types';

import {
  buildCallFieldCollisionRenameUpdates,
  buildCallObjectCollisionRenameUpdates,
} from 'src/database/commands/upgrade-version-command/2-72/utils/build-call-metadata-collision-renames.util';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

const NOW = '2026-12-08T00:00:00.000Z';
const CALL_OBJECTS_TO_CREATE = [
  { nameSingular: 'call', namePlural: 'calls' },
  { nameSingular: 'callParticipant', namePlural: 'callParticipants' },
  { nameSingular: 'callTarget', namePlural: 'callTargets' },
];
const CALL_RECORDING_ID = '20202020-1111-4111-8111-111111111111';
const CALL_RECORDING_UNIVERSAL_IDENTIFIER =
  '20202020-1111-4111-8111-111111111112';
const PERSON_ID = '20202020-1111-4111-8111-111111111113';
const PERSON_UNIVERSAL_IDENTIFIER = '20202020-1111-4111-8111-111111111114';

const buildFlatEntityMaps = <
  TFlatEntity extends FlatObjectMetadata | FlatFieldMetadata,
>(
  flatEntities: TFlatEntity[],
) =>
  flatEntities.reduce<FlatEntityMaps<TFlatEntity>>(
    (flatEntityMaps, flatEntity) =>
      addFlatEntityToFlatEntityMapsOrThrow({ flatEntity, flatEntityMaps }),
    createEmptyFlatEntityMaps(),
  );

const buildObjectRenames = ({
  flatObjectMetadatas,
  flatFieldMetadatas = [],
  callFlatObjectMetadatasToCreate = CALL_OBJECTS_TO_CREATE,
}: {
  flatObjectMetadatas: FlatObjectMetadata[];
  flatFieldMetadatas?: FlatFieldMetadata[];
  callFlatObjectMetadatasToCreate?: typeof CALL_OBJECTS_TO_CREATE;
}) =>
  buildCallObjectCollisionRenameUpdates({
    flatObjectMetadataMaps: buildFlatEntityMaps(flatObjectMetadatas),
    flatFieldMetadataMaps: buildFlatEntityMaps(flatFieldMetadatas),
    flatIndexMaps: createEmptyFlatEntityMaps(),
    callFlatObjectMetadatasToCreate,
    now: NOW,
  });

const buildManyToOneSettings = (name: string) => ({
  relationType: RelationType.MANY_TO_ONE,
  joinColumnName: `${name}Id`,
});

const buildCallRecordingFlatFieldMetadata = (
  overrides: Pick<FlatFieldMetadata, 'universalIdentifier' | 'name' | 'type'> &
    Partial<FlatFieldMetadata>,
): FlatFieldMetadata =>
  getFlatFieldMetadataMock({
    objectMetadataId: CALL_RECORDING_ID,
    objectMetadataUniversalIdentifier: CALL_RECORDING_UNIVERSAL_IDENTIFIER,
    label: overrides.name,
    ...overrides,
  });

const standardCallRelationToCreate = buildCallRecordingFlatFieldMetadata({
  universalIdentifier: 'standard-call-relation',
  name: 'call',
  type: FieldMetadataType.RELATION,
  settings: buildManyToOneSettings('call'),
  universalSettings: buildManyToOneSettings('call'),
});

const standardCallTargetsRelationToCreate = getFlatFieldMetadataMock({
  universalIdentifier: 'standard-call-targets-relation',
  objectMetadataId: PERSON_ID,
  objectMetadataUniversalIdentifier: PERSON_UNIVERSAL_IDENTIFIER,
  name: 'callTargets',
  type: FieldMetadataType.RELATION,
  settings: { relationType: RelationType.ONE_TO_MANY },
  universalSettings: { relationType: RelationType.ONE_TO_MANY },
});

describe('buildCallObjectCollisionRenameUpdates', () => {
  it('renames a custom object holding the call names', () => {
    expect(
      buildObjectRenames({
        flatObjectMetadatas: [
          getFlatObjectMetadataMock({
            universalIdentifier: 'custom-call',
            nameSingular: 'call',
            namePlural: 'calls',
            labelSingular: 'Call',
            labelPlural: 'Calls',
          }),
          getFlatObjectMetadataMock({
            universalIdentifier: 'unrelated',
            nameSingular: 'callback',
            namePlural: 'callbacks',
          }),
        ],
      }),
    ).toEqual([
      expect.objectContaining({
        universalIdentifier: 'custom-call',
        nameSingular: 'callOld',
        namePlural: 'callsOld',
        labelSingular: 'Call (Old)',
        labelPlural: 'Calls (Old)',
        isLabelSyncedWithName: false,
        updatedAt: NOW,
      }),
    ]);
  });

  it('moves to the next suffix when the old name is taken', () => {
    expect(
      buildObjectRenames({
        flatObjectMetadatas: [
          getFlatObjectMetadataMock({
            universalIdentifier: 'custom-call-target',
            nameSingular: 'callTarget',
            namePlural: 'callTargets',
            labelSingular: 'Call target',
            labelPlural: 'Call targets',
          }),
          getFlatObjectMetadataMock({
            universalIdentifier: 'previous-call-target',
            nameSingular: 'callTargetOld',
            namePlural: 'previousCallTargets',
          }),
        ],
      }),
    ).toEqual([
      expect.objectContaining({
        universalIdentifier: 'custom-call-target',
        nameSingular: 'callTargetOld2',
        namePlural: 'callTargetsOld2',
        labelSingular: 'Call target (Old) 2',
        labelPlural: 'Call targets (Old) 2',
      }),
    ]);
  });

  it('renames only the name that collides', () => {
    expect(
      buildObjectRenames({
        flatObjectMetadatas: [
          getFlatObjectMetadataMock({
            universalIdentifier: 'plural-only',
            nameSingular: 'phoneCall',
            namePlural: 'calls',
          }),
          getFlatObjectMetadataMock({
            universalIdentifier: 'singular-only',
            nameSingular: 'callParticipants',
            namePlural: 'callParticipantsList',
          }),
        ],
      }),
    ).toEqual([
      expect.objectContaining({
        universalIdentifier: 'plural-only',
        nameSingular: 'phoneCall',
        namePlural: 'callsOld',
      }),
      expect.objectContaining({
        universalIdentifier: 'singular-only',
        nameSingular: 'callParticipantsOld',
        namePlural: 'callParticipantsList',
      }),
    ]);
  });

  it('skips a suffix whose system relation name is already a field of the relation host', () => {
    const attachmentFlatObjectMetadata = getFlatObjectMetadataMock({
      id: '20202020-1111-4111-8111-111111111121',
      universalIdentifier: '20202020-1111-4111-8111-111111111122',
      nameSingular: 'attachment',
      namePlural: 'attachments',
      fieldIds: [
        '20202020-2222-4222-8222-222222222221',
        '20202020-2222-4222-8222-222222222222',
      ],
    });
    const collidingFlatObjectMetadata = getFlatObjectMetadataMock({
      id: '20202020-1111-4111-8111-111111111123',
      universalIdentifier: '20202020-1111-4111-8111-111111111124',
      nameSingular: 'call',
      namePlural: 'calls',
      fieldIds: ['20202020-2222-4222-8222-222222222223'],
    });
    const systemMorphRelationFlatFieldMetadata = getFlatFieldMetadataMock({
      id: '20202020-2222-4222-8222-222222222221',
      universalIdentifier: '20202020-2222-4222-8222-222222222221',
      name: 'targetCall',
      type: FieldMetadataType.MORPH_RELATION,
      isSystemSideEffect: true,
      morphId: '20202020-4444-4444-8444-444444444444',
      objectMetadataId: attachmentFlatObjectMetadata.id,
      objectMetadataUniversalIdentifier:
        attachmentFlatObjectMetadata.universalIdentifier,
      relationTargetObjectMetadataId: collidingFlatObjectMetadata.id,
      relationTargetFieldMetadataId: '20202020-2222-4222-8222-222222222223',
      settings: buildManyToOneSettings('targetCall'),
      universalSettings: buildManyToOneSettings('targetCall'),
    });
    const takenFlatFieldMetadata = getFlatFieldMetadataMock({
      id: '20202020-2222-4222-8222-222222222222',
      universalIdentifier: '20202020-2222-4222-8222-222222222222',
      name: 'targetCallOld',
      type: FieldMetadataType.TEXT,
      objectMetadataId: attachmentFlatObjectMetadata.id,
      objectMetadataUniversalIdentifier:
        attachmentFlatObjectMetadata.universalIdentifier,
    });
    const reverseRelationFlatFieldMetadata = getFlatFieldMetadataMock({
      id: '20202020-2222-4222-8222-222222222223',
      universalIdentifier: '20202020-2222-4222-8222-222222222223',
      name: 'attachments',
      type: FieldMetadataType.RELATION,
      objectMetadataId: collidingFlatObjectMetadata.id,
      objectMetadataUniversalIdentifier:
        collidingFlatObjectMetadata.universalIdentifier,
      relationTargetObjectMetadataId: attachmentFlatObjectMetadata.id,
      relationTargetFieldMetadataId: systemMorphRelationFlatFieldMetadata.id,
      settings: { relationType: RelationType.ONE_TO_MANY },
      universalSettings: { relationType: RelationType.ONE_TO_MANY },
    });

    expect(
      buildObjectRenames({
        flatObjectMetadatas: [
          attachmentFlatObjectMetadata,
          collidingFlatObjectMetadata,
        ],
        flatFieldMetadatas: [
          systemMorphRelationFlatFieldMetadata,
          takenFlatFieldMetadata,
          reverseRelationFlatFieldMetadata,
        ],
      }),
    ).toEqual([
      expect.objectContaining({
        universalIdentifier: collidingFlatObjectMetadata.universalIdentifier,
        nameSingular: 'callOld2',
        namePlural: 'callsOld2',
      }),
    ]);
  });

  it('renames nothing once the call objects exist', () => {
    expect(
      buildObjectRenames({
        flatObjectMetadatas: [
          getFlatObjectMetadataMock({
            universalIdentifier: 'standard-call',
            nameSingular: 'call',
            namePlural: 'calls',
          }),
        ],
        callFlatObjectMetadatasToCreate: [],
      }),
    ).toEqual([]);
  });
});

describe('buildCallFieldCollisionRenameUpdates', () => {
  it('renames a relation holding the call name and moves its join column', () => {
    const [renamedFlatFieldMetadata, ...otherUpdates] =
      buildCallFieldCollisionRenameUpdates({
        flatFieldMetadataMaps: buildFlatEntityMaps([
          buildCallRecordingFlatFieldMetadata({
            universalIdentifier: 'custom-call-relation',
            name: 'call',
            label: 'Call',
            type: FieldMetadataType.RELATION,
            settings: buildManyToOneSettings('call'),
            universalSettings: buildManyToOneSettings('call'),
          }),
        ]),
        callFlatFieldMetadatasToCreate: [standardCallRelationToCreate],
        now: NOW,
      });

    expect(otherUpdates).toEqual([]);
    expect(renamedFlatFieldMetadata).toMatchObject({
      universalIdentifier: 'custom-call-relation',
      name: 'callOld',
      label: 'Call (Old)',
      isLabelSyncedWithName: false,
      universalSettings: buildManyToOneSettings('callOld'),
      updatedAt: NOW,
    });
  });

  it('renames a field holding the join column name of a call relation', () => {
    expect(
      buildCallFieldCollisionRenameUpdates({
        flatFieldMetadataMaps: buildFlatEntityMaps([
          buildCallRecordingFlatFieldMetadata({
            universalIdentifier: 'custom-call-id',
            name: 'callId',
            type: FieldMetadataType.TEXT,
          }),
        ]),
        callFlatFieldMetadatasToCreate: [standardCallRelationToCreate],
        now: NOW,
      }),
    ).toEqual([
      expect.objectContaining({
        universalIdentifier: 'custom-call-id',
        name: 'callIdOld',
      }),
    ]);
  });

  it('skips a suffix whose join column another field already uses', () => {
    expect(
      buildCallFieldCollisionRenameUpdates({
        flatFieldMetadataMaps: buildFlatEntityMaps([
          buildCallRecordingFlatFieldMetadata({
            universalIdentifier: 'custom-call-relation',
            name: 'call',
            label: 'Call',
            type: FieldMetadataType.RELATION,
            settings: buildManyToOneSettings('call'),
            universalSettings: buildManyToOneSettings('call'),
          }),
          buildCallRecordingFlatFieldMetadata({
            universalIdentifier: 'custom-call-old-id',
            name: 'callOldId',
            type: FieldMetadataType.TEXT,
          }),
        ]),
        callFlatFieldMetadatasToCreate: [standardCallRelationToCreate],
        now: NOW,
      }),
    ).toEqual([
      expect.objectContaining({
        universalIdentifier: 'custom-call-relation',
        name: 'callOld2',
        label: 'Call (Old) 2',
        universalSettings: buildManyToOneSettings('callOld2'),
      }),
    ]);
  });

  it('only renames fields of the object receiving the call relation', () => {
    expect(
      buildCallFieldCollisionRenameUpdates({
        flatFieldMetadataMaps: buildFlatEntityMaps([
          getFlatFieldMetadataMock({
            universalIdentifier: 'person-call-targets',
            objectMetadataId: PERSON_ID,
            objectMetadataUniversalIdentifier: PERSON_UNIVERSAL_IDENTIFIER,
            name: 'callTargets',
            type: FieldMetadataType.TEXT,
          }),
          buildCallRecordingFlatFieldMetadata({
            universalIdentifier: 'call-recording-call-targets',
            name: 'callTargets',
            type: FieldMetadataType.TEXT,
          }),
        ]),
        callFlatFieldMetadatasToCreate: [standardCallTargetsRelationToCreate],
        now: NOW,
      }),
    ).toEqual([
      expect.objectContaining({
        universalIdentifier: 'person-call-targets',
        name: 'callTargetsOld',
      }),
    ]);
  });

  it('renames nothing once the call relations exist', () => {
    expect(
      buildCallFieldCollisionRenameUpdates({
        flatFieldMetadataMaps: buildFlatEntityMaps([
          standardCallRelationToCreate,
        ]),
        callFlatFieldMetadatasToCreate: [],
        now: NOW,
      }),
    ).toEqual([]);
  });
});

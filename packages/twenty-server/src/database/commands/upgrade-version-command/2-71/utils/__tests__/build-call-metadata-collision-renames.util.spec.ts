import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { FieldMetadataType, RelationType } from 'twenty-shared/types';

import {
  buildCallFieldCollisionRenameUpdates,
  buildCallObjectCollisionRenameUpdates,
} from 'src/database/commands/upgrade-version-command/2-71/utils/build-call-metadata-collision-renames.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';

const NOW = '2026-12-07T00:00:00.000Z';

describe('call metadata collision renames', () => {
  it('renames a custom object occupying the call name', () => {
    const collidingObject = getFlatObjectMetadataMock({
      universalIdentifier: 'custom-object',
      nameSingular: 'call',
      namePlural: 'calls',
      labelSingular: 'Call',
      labelPlural: 'Calls',
    });

    expect(
      buildCallObjectCollisionRenameUpdates({
        flatObjectMetadataMaps: {
          byUniversalIdentifier: { 'custom-object': collidingObject },
        },
        now: NOW,
      }),
    ).toEqual([
      expect.objectContaining({
        universalIdentifier: 'custom-object',
        nameSingular: 'callOld',
        namePlural: 'callsOld',
        labelSingular: 'Call (Old)',
        labelPlural: 'Calls (Old)',
        isLabelSyncedWithName: false,
        updatedAt: NOW,
      }),
    ]);
  });

  it('skips old names that are already taken', () => {
    const collidingObject = getFlatObjectMetadataMock({
      universalIdentifier: 'custom-object',
      nameSingular: 'callTarget',
      namePlural: 'callTargets',
      labelSingular: 'Call target',
      labelPlural: 'Call targets',
    });
    const previousObject = getFlatObjectMetadataMock({
      universalIdentifier: 'previous-object',
      nameSingular: 'callTargetOld',
      namePlural: 'callTargetsOld',
      labelSingular: 'Previous',
      labelPlural: 'Previous',
    });

    expect(
      buildCallObjectCollisionRenameUpdates({
        flatObjectMetadataMaps: {
          byUniversalIdentifier: {
            'custom-object': collidingObject,
            'previous-object': previousObject,
          },
        },
        now: NOW,
      }),
    ).toEqual([
      expect.objectContaining({
        universalIdentifier: 'custom-object',
        nameSingular: 'callTargetOld2',
        namePlural: 'callTargetsOld2',
      }),
    ]);
  });

  it('does not rename the standard call objects or unrelated objects', () => {
    const standardCall = getFlatObjectMetadataMock({
      universalIdentifier: STANDARD_OBJECTS.call.universalIdentifier,
      nameSingular: 'call',
      namePlural: 'calls',
    });
    const unrelatedObject = getFlatObjectMetadataMock({
      universalIdentifier: 'unrelated-object',
      nameSingular: 'callback',
      namePlural: 'callbacks',
    });

    expect(
      buildCallObjectCollisionRenameUpdates({
        flatObjectMetadataMaps: {
          byUniversalIdentifier: {
            standard: standardCall,
            'unrelated-object': unrelatedObject,
          },
        },
        now: NOW,
      }),
    ).toEqual([]);
  });

  it('renames only a conflicting field on the same parent object', () => {
    const collidingField = getFlatFieldMetadataMock({
      universalIdentifier: 'custom-field',
      objectMetadataUniversalIdentifier:
        STANDARD_OBJECTS.person.universalIdentifier,
      name: 'callParticipants',
      label: 'Call log',
      objectMetadataId: 'object-metadata-id',
      type: FieldMetadataType.TEXT,
    });
    const sameNameOnAnotherObject = getFlatFieldMetadataMock({
      universalIdentifier: 'other-object-field',
      objectMetadataUniversalIdentifier:
        STANDARD_OBJECTS.company.universalIdentifier,
      name: 'callParticipants',
      label: 'Unrelated',
      objectMetadataId: 'object-metadata-id',
      type: FieldMetadataType.TEXT,
    });

    expect(
      buildCallFieldCollisionRenameUpdates({
        flatFieldMetadataMaps: {
          byUniversalIdentifier: {
            'custom-field': collidingField,
            'other-object-field': sameNameOnAnotherObject,
          },
        },
        now: NOW,
      }),
    ).toEqual([
      expect.objectContaining({
        universalIdentifier: 'custom-field',
        name: 'callParticipantsOld',
        label: 'Call log (Old)',
        isLabelSyncedWithName: false,
        updatedAt: NOW,
      }),
    ]);
  });

  it('renames a custom call field on call recordings', () => {
    const collidingField = getFlatFieldMetadataMock({
      universalIdentifier: 'custom-field',
      objectMetadataUniversalIdentifier:
        STANDARD_OBJECTS.callRecording.universalIdentifier,
      name: 'call',
      label: 'Call',
      objectMetadataId: 'object-metadata-id',
      type: FieldMetadataType.TEXT,
    });

    expect(
      buildCallFieldCollisionRenameUpdates({
        flatFieldMetadataMaps: {
          byUniversalIdentifier: { 'custom-field': collidingField },
        },
        now: NOW,
      }),
    ).toEqual([
      expect.objectContaining({ name: 'callOld', label: 'Call (Old)' }),
    ]);
  });

  it('renames a custom field occupying the call join column on call recordings', () => {
    const collidingField = getFlatFieldMetadataMock({
      universalIdentifier: 'custom-field',
      objectMetadataUniversalIdentifier:
        STANDARD_OBJECTS.callRecording.universalIdentifier,
      name: 'callId',
      label: 'Call ID',
      objectMetadataId: 'object-metadata-id',
      type: FieldMetadataType.TEXT,
    });
    const sameNameOnAnotherObject = getFlatFieldMetadataMock({
      universalIdentifier: 'other-object-field',
      objectMetadataUniversalIdentifier:
        STANDARD_OBJECTS.person.universalIdentifier,
      name: 'callId',
      label: 'Call ID',
      objectMetadataId: 'object-metadata-id',
      type: FieldMetadataType.TEXT,
    });

    expect(
      buildCallFieldCollisionRenameUpdates({
        flatFieldMetadataMaps: {
          byUniversalIdentifier: {
            'custom-field': collidingField,
            'other-object-field': sameNameOnAnotherObject,
          },
        },
        now: NOW,
      }),
    ).toEqual([
      expect.objectContaining({
        universalIdentifier: 'custom-field',
        name: 'callIdOld',
        label: 'Call ID (Old)',
      }),
    ]);
  });

  it('skips an old name whose join column is taken when renaming a relation', () => {
    const collidingRelation = getFlatFieldMetadataMock({
      universalIdentifier: 'custom-relation',
      objectMetadataUniversalIdentifier:
        STANDARD_OBJECTS.callRecording.universalIdentifier,
      name: 'call',
      label: 'Call',
      objectMetadataId: 'object-metadata-id',
      type: FieldMetadataType.RELATION,
      settings: { relationType: RelationType.MANY_TO_ONE },
    });
    const fieldOnTheOldJoinColumn = getFlatFieldMetadataMock({
      universalIdentifier: 'custom-text-field',
      objectMetadataUniversalIdentifier:
        STANDARD_OBJECTS.callRecording.universalIdentifier,
      name: 'callOldId',
      objectMetadataId: 'object-metadata-id',
      type: FieldMetadataType.TEXT,
    });

    expect(
      buildCallFieldCollisionRenameUpdates({
        flatFieldMetadataMaps: {
          byUniversalIdentifier: {
            'custom-relation': collidingRelation,
            'custom-text-field': fieldOnTheOldJoinColumn,
          },
        },
        now: NOW,
      }),
    ).toEqual([
      expect.objectContaining({
        universalIdentifier: 'custom-relation',
        name: 'callOld2',
      }),
    ]);
  });

  it('does not rename the standard call fields themselves', () => {
    const standardField = getFlatFieldMetadataMock({
      universalIdentifier:
        STANDARD_OBJECTS.person.fields.callTargets.universalIdentifier,
      objectMetadataUniversalIdentifier:
        STANDARD_OBJECTS.person.universalIdentifier,
      name: 'callTargets',
      objectMetadataId: 'object-metadata-id',
      type: FieldMetadataType.TEXT,
    });

    expect(
      buildCallFieldCollisionRenameUpdates({
        flatFieldMetadataMaps: {
          byUniversalIdentifier: { standard: standardField },
        },
        now: NOW,
      }),
    ).toEqual([]);
  });
});

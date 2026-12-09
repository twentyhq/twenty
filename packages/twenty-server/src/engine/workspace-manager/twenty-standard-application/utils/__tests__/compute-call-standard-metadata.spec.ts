import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { FieldMetadataType, RelationOnDeleteAction } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { computeTwentyStandardApplicationAllFlatEntityMaps } from 'src/engine/workspace-manager/twenty-standard-application/utils/twenty-standard-application-all-flat-entity-maps.constant';

const WORKSPACE_ID = '20202020-1111-4111-8111-111111111111';
const TWENTY_STANDARD_APPLICATION_ID = '20202020-2222-4222-8222-222222222222';
const NOW = '2024-01-01T00:00:00.000Z';

describe('Call standard metadata build', () => {
  const { allFlatEntityMaps } =
    computeTwentyStandardApplicationAllFlatEntityMaps({
      now: NOW,
      workspaceId: WORKSPACE_ID,
      twentyStandardApplicationId: TWENTY_STANDARD_APPLICATION_ID,
    });

  const getField = (universalIdentifier: string) =>
    allFlatEntityMaps.flatFieldMetadataMaps.byUniversalIdentifier[
      universalIdentifier
    ];

  const getOptionValues = (fieldUniversalIdentifier: string) =>
    Object.values(
      allFlatEntityMaps.flatFieldMetadataOptionMaps.byUniversalIdentifier,
    )
      .filter(isDefined)
      .filter(
        (option) =>
          option.fieldMetadataUniversalIdentifier === fieldUniversalIdentifier,
      )
      .sort((optionA, optionB) => optionA.position - optionB.position)
      .map((option) => option.value);

  it.each(['call', 'callParticipant', 'callTarget'] as const)(
    'builds %s as a system object without first-class views',
    (objectName) => {
      expect(
        allFlatEntityMaps.flatObjectMetadataMaps.byUniversalIdentifier[
          STANDARD_OBJECTS[objectName].universalIdentifier
        ],
      ).toMatchObject({
        isSystem: true,
        isAuditLogged: false,
        isUICreatable: false,
      });
      expect(Object.keys(STANDARD_OBJECTS[objectName].views)).toHaveLength(0);
    },
  );

  it('stores the call timestamps instead of a duration', () => {
    for (const fieldName of ['startedAt', 'answeredAt', 'endedAt'] as const) {
      expect(
        getField(STANDARD_OBJECTS.call.fields[fieldName].universalIdentifier),
      ).toMatchObject({
        type: FieldMetadataType.DATE_TIME,
        isNullable: true,
        isUIEditable: false,
      });
    }

    expect(Object.keys(STANDARD_OBJECTS.call.fields)).not.toContain('duration');
  });

  it('keeps provider facts read-only and the outcome editable', () => {
    expect(
      getField(STANDARD_OBJECTS.call.fields.direction.universalIdentifier),
    ).toMatchObject({ type: FieldMetadataType.SELECT, isUIEditable: false });
    expect(
      getField(STANDARD_OBJECTS.call.fields.status.universalIdentifier),
    ).toMatchObject({ type: FieldMetadataType.SELECT, isUIEditable: false });
    expect(
      getField(STANDARD_OBJECTS.call.fields.outcome.universalIdentifier),
    ).toMatchObject({ type: FieldMetadataType.SELECT, isUIEditable: true });
  });

  it('requires a direction and a status and leaves the outcome optional', () => {
    expect(
      getField(STANDARD_OBJECTS.call.fields.direction.universalIdentifier),
    ).toMatchObject({ isNullable: false, defaultValue: "'INBOUND'" });
    expect(
      getField(STANDARD_OBJECTS.call.fields.status.universalIdentifier),
    ).toMatchObject({ isNullable: false, defaultValue: "'RINGING'" });
    expect(
      getField(STANDARD_OBJECTS.call.fields.outcome.universalIdentifier),
    ).toMatchObject({ isNullable: true, defaultValue: null });
  });

  it('declares the select options of the call fields', () => {
    expect(
      getOptionValues(
        STANDARD_OBJECTS.call.fields.direction.universalIdentifier,
      ),
    ).toEqual(['INBOUND', 'OUTBOUND']);
    expect(
      getOptionValues(STANDARD_OBJECTS.call.fields.status.universalIdentifier),
    ).toEqual([
      'RINGING',
      'IN_PROGRESS',
      'ANSWERED',
      'NO_ANSWER',
      'BUSY',
      'VOICEMAIL',
      'FAILED',
    ]);
    expect(
      getOptionValues(
        STANDARD_OBJECTS.callParticipant.fields.role.universalIdentifier,
      ),
    ).toEqual(['FROM', 'TO']);
  });

  it('indexes the provider call id for webhook lookups', () => {
    const indexMetadata =
      allFlatEntityMaps.flatIndexMaps.byUniversalIdentifier[
        STANDARD_OBJECTS.call.indexes.externalIdIndex.universalIdentifier
      ];

    expect(indexMetadata).toMatchObject({ isUnique: false });
    expect(indexMetadata?.flatIndexFieldMetadatas).toHaveLength(1);
  });

  it('lists every call participant, including the ones linked to no person', () => {
    expect(
      getField(
        STANDARD_OBJECTS.call.fields.callParticipants.universalIdentifier,
      )?.universalSettings,
    ).not.toHaveProperty('junctionTargetFieldUniversalIdentifier');
    expect(
      allFlatEntityMaps.flatObjectMetadataMaps.byUniversalIdentifier[
        STANDARD_OBJECTS.callParticipant.universalIdentifier
      ],
    ).toMatchObject({
      labelIdentifierFieldMetadataUniversalIdentifier:
        STANDARD_OBJECTS.callParticipant.fields.displayName.universalIdentifier,
    });
  });

  it('configures call targets for the generic junction relation path', () => {
    expect(
      getField(STANDARD_OBJECTS.call.fields.callTargets.universalIdentifier),
    ).toMatchObject({
      universalSettings: {
        junctionTargetFieldUniversalIdentifier:
          STANDARD_OBJECTS.callTarget.fields.targetPerson.universalIdentifier,
      },
    });
  });

  it('uses one morph group for all call target types', () => {
    const targetFields = [
      STANDARD_OBJECTS.callTarget.fields.targetPerson,
      STANDARD_OBJECTS.callTarget.fields.targetCompany,
      STANDARD_OBJECTS.callTarget.fields.targetOpportunity,
    ].map(({ universalIdentifier }) => getField(universalIdentifier));

    expect(new Set(targetFields.map((field) => field?.morphId))).toEqual(
      new Set([STANDARD_OBJECTS.callTarget.morphIds.targetMorphId.morphId]),
    );
  });

  it('allows only one live call target row per target', () => {
    for (const indexName of [
      'callPersonUniqueIndex',
      'callCompanyUniqueIndex',
      'callOpportunityUniqueIndex',
    ] as const) {
      expect(
        allFlatEntityMaps.flatIndexMaps.byUniversalIdentifier[
          STANDARD_OBJECTS.callTarget.indexes[indexName].universalIdentifier
        ],
      ).toMatchObject({
        isUnique: true,
        indexWhereClause: '"deletedAt" IS NULL',
      });
    }
  });

  it('removes participants and targets with their call', () => {
    for (const field of [
      STANDARD_OBJECTS.callParticipant.fields.call,
      STANDARD_OBJECTS.callTarget.fields.call,
    ]) {
      expect(getField(field.universalIdentifier)).toMatchObject({
        universalSettings: { onDelete: RelationOnDeleteAction.CASCADE },
      });
    }
  });

  it('keeps a participant when its person or member is deleted', () => {
    for (const field of [
      STANDARD_OBJECTS.callParticipant.fields.person,
      STANDARD_OBJECTS.callParticipant.fields.workspaceMember,
    ]) {
      expect(getField(field.universalIdentifier)).toMatchObject({
        isNullable: true,
        universalSettings: { onDelete: RelationOnDeleteAction.SET_NULL },
      });
    }
  });

  it('links a call recording to its call without requiring one', () => {
    const callField = getField(
      STANDARD_OBJECTS.callRecording.fields.call.universalIdentifier,
    );

    expect(callField).toMatchObject({
      isNullable: true,
      relationTargetObjectMetadataUniversalIdentifier:
        STANDARD_OBJECTS.call.universalIdentifier,
      relationTargetFieldMetadataUniversalIdentifier:
        STANDARD_OBJECTS.call.fields.callRecordings.universalIdentifier,
      universalSettings: {
        onDelete: RelationOnDeleteAction.SET_NULL,
        joinColumnName: 'callId',
      },
    });
  });
});

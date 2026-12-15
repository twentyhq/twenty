import { FieldMetadataType } from 'twenty-shared/types';

import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { createEmptyOrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/constant/empty-orchestrator-actions-report.constant';
import { type OrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { aggregateRelationFieldPairs } from 'src/engine/workspace-manager/workspace-migration/utils/aggregate-relation-field-pairs.util';
import { type UniversalCreateFieldAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/field/types/workspace-migration-field-action.type';

describe('aggregateRelationFieldPairs', () => {
  it('should bundle relation field pairs into a single action holding both fields', () => {
    const attachmentObjectId = 'attachment-object';
    const taskObjectId = 'task-object';
    const targetTaskFieldId = 'target-task-field';
    const attachmentsFieldId = 'attachments-field';

    const input: OrchestratorActionsReport = {
      ...createEmptyOrchestratorActionsReport(),
      fieldMetadata: {
        create: [
          {
            type: 'create',
            metadataName: 'fieldMetadata',
            flatEntities: [
              getFlatFieldMetadataMock({
                universalIdentifier: targetTaskFieldId,
                objectMetadataId: 'attachment-object-metadata-id',
                objectMetadataUniversalIdentifier: attachmentObjectId,
                type: FieldMetadataType.RELATION,
                name: 'targetTask',
                relationTargetFieldMetadataUniversalIdentifier:
                  attachmentsFieldId,
                relationTargetObjectMetadataUniversalIdentifier: taskObjectId,
              }),
            ],
            createdEntityIdByUniversalIdentifier: {
              [targetTaskFieldId]: 'target-task-generated-id',
            },
          } satisfies UniversalCreateFieldAction,
          {
            type: 'create',
            metadataName: 'fieldMetadata',
            flatEntities: [
              getFlatFieldMetadataMock({
                universalIdentifier: attachmentsFieldId,
                objectMetadataId: 'task-object-metadata-id',
                objectMetadataUniversalIdentifier: taskObjectId,
                type: FieldMetadataType.RELATION,
                name: 'attachments',
                relationTargetFieldMetadataUniversalIdentifier:
                  targetTaskFieldId,
                relationTargetObjectMetadataUniversalIdentifier:
                  attachmentObjectId,
              }),
            ],
            createdEntityIdByUniversalIdentifier: {
              [attachmentsFieldId]: 'attachments-generated-id',
            },
          } satisfies UniversalCreateFieldAction,
        ],
        update: [],
        delete: [],
      },
    };

    const result = aggregateRelationFieldPairs({
      orchestratorActionsReport: input,
    });

    expect(result.fieldMetadata.create).toMatchObject([
      {
        flatEntities: [
          { universalIdentifier: targetTaskFieldId },
          { universalIdentifier: attachmentsFieldId },
        ],
        createdEntityIdByUniversalIdentifier: {
          [targetTaskFieldId]: 'target-task-generated-id',
          [attachmentsFieldId]: 'attachments-generated-id',
        },
      },
    ]);
  });

  it('should keep standalone fields (no relation target) as separate actions', () => {
    const fieldUniversalId = 'standalone-field';
    const objectUniversalId = 'some-object';

    const input: OrchestratorActionsReport = {
      ...createEmptyOrchestratorActionsReport(),
      fieldMetadata: {
        create: [
          {
            type: 'create',
            metadataName: 'fieldMetadata',
            flatEntities: [
              getFlatFieldMetadataMock({
                universalIdentifier: fieldUniversalId,
                objectMetadataId: 'some-object-metadata-id',
                objectMetadataUniversalIdentifier: objectUniversalId,
                type: FieldMetadataType.TEXT,
                name: 'standaloneField',
              }),
            ],
            createdEntityIdByUniversalIdentifier: {
              [fieldUniversalId]: 'standalone-field-id',
            },
          } satisfies UniversalCreateFieldAction,
        ],
        update: [],
        delete: [],
      },
    };

    const result = aggregateRelationFieldPairs({
      orchestratorActionsReport: input,
    });

    expect(result.fieldMetadata.create).toMatchObject([
      {
        flatEntities: [{ universalIdentifier: fieldUniversalId }],
      },
    ]);
  });

  it('should handle relation field with target not being created (existing field)', () => {
    const relationFieldId = 'new-relation-field';
    const existingTargetFieldId = 'existing-target-field';
    const objectUniversalId = 'some-object';

    const input: OrchestratorActionsReport = {
      ...createEmptyOrchestratorActionsReport(),
      fieldMetadata: {
        create: [
          {
            type: 'create',
            metadataName: 'fieldMetadata',
            flatEntities: [
              getFlatFieldMetadataMock({
                universalIdentifier: relationFieldId,
                objectMetadataId: 'some-object-metadata-id',
                objectMetadataUniversalIdentifier: objectUniversalId,
                type: FieldMetadataType.RELATION,
                name: 'relationToExisting',
                relationTargetFieldMetadataUniversalIdentifier:
                  existingTargetFieldId,
                relationTargetObjectMetadataUniversalIdentifier: 'other-object',
              }),
            ],
            createdEntityIdByUniversalIdentifier: {
              [relationFieldId]: 'new-relation-field-id',
            },
          } satisfies UniversalCreateFieldAction,
        ],
        update: [],
        delete: [],
      },
    };

    const result = aggregateRelationFieldPairs({
      orchestratorActionsReport: input,
    });

    expect(result.fieldMetadata.create).toMatchObject([
      {
        flatEntities: [{ universalIdentifier: relationFieldId }],
      },
    ]);
  });

  it('should handle multiple independent relation pairs', () => {
    const pair1FieldA = 'pair1-field-a';
    const pair1FieldB = 'pair1-field-b';
    const pair2FieldA = 'pair2-field-a';
    const pair2FieldB = 'pair2-field-b';

    const input: OrchestratorActionsReport = {
      ...createEmptyOrchestratorActionsReport(),
      fieldMetadata: {
        create: [
          {
            type: 'create',
            metadataName: 'fieldMetadata',
            flatEntities: [
              getFlatFieldMetadataMock({
                universalIdentifier: pair1FieldA,
                objectMetadataId: 'object-1-metadata-id',
                objectMetadataUniversalIdentifier: 'object-1',
                type: FieldMetadataType.RELATION,
                name: 'pair1FieldA',
                relationTargetFieldMetadataUniversalIdentifier: pair1FieldB,
                relationTargetObjectMetadataUniversalIdentifier: 'object-2',
              }),
            ],
            createdEntityIdByUniversalIdentifier: { [pair1FieldA]: 'id-1a' },
          } satisfies UniversalCreateFieldAction,
          {
            type: 'create',
            metadataName: 'fieldMetadata',
            flatEntities: [
              getFlatFieldMetadataMock({
                universalIdentifier: pair1FieldB,
                objectMetadataId: 'object-2-metadata-id',
                objectMetadataUniversalIdentifier: 'object-2',
                type: FieldMetadataType.RELATION,
                name: 'pair1FieldB',
                relationTargetFieldMetadataUniversalIdentifier: pair1FieldA,
                relationTargetObjectMetadataUniversalIdentifier: 'object-1',
              }),
            ],
            createdEntityIdByUniversalIdentifier: { [pair1FieldB]: 'id-1b' },
          } satisfies UniversalCreateFieldAction,
          {
            type: 'create',
            metadataName: 'fieldMetadata',
            flatEntities: [
              getFlatFieldMetadataMock({
                universalIdentifier: pair2FieldA,
                objectMetadataId: 'object-3-metadata-id',
                objectMetadataUniversalIdentifier: 'object-3',
                type: FieldMetadataType.RELATION,
                name: 'pair2FieldA',
                relationTargetFieldMetadataUniversalIdentifier: pair2FieldB,
                relationTargetObjectMetadataUniversalIdentifier: 'object-4',
              }),
            ],
            createdEntityIdByUniversalIdentifier: { [pair2FieldA]: 'id-2a' },
          } satisfies UniversalCreateFieldAction,
          {
            type: 'create',
            metadataName: 'fieldMetadata',
            flatEntities: [
              getFlatFieldMetadataMock({
                universalIdentifier: pair2FieldB,
                objectMetadataId: 'object-4-metadata-id',
                objectMetadataUniversalIdentifier: 'object-4',
                type: FieldMetadataType.RELATION,
                name: 'pair2FieldB',
                relationTargetFieldMetadataUniversalIdentifier: pair2FieldA,
                relationTargetObjectMetadataUniversalIdentifier: 'object-3',
              }),
            ],
            createdEntityIdByUniversalIdentifier: { [pair2FieldB]: 'id-2b' },
          } satisfies UniversalCreateFieldAction,
        ],
        update: [],
        delete: [],
      },
    };

    const result = aggregateRelationFieldPairs({
      orchestratorActionsReport: input,
    });

    expect(result.fieldMetadata.create).toMatchObject([
      {
        flatEntities: [
          { universalIdentifier: pair1FieldA },
          { universalIdentifier: pair1FieldB },
        ],
        createdEntityIdByUniversalIdentifier: {
          [pair1FieldA]: 'id-1a',
          [pair1FieldB]: 'id-1b',
        },
      },
      {
        flatEntities: [
          { universalIdentifier: pair2FieldA },
          { universalIdentifier: pair2FieldB },
        ],
        createdEntityIdByUniversalIdentifier: {
          [pair2FieldA]: 'id-2a',
          [pair2FieldB]: 'id-2b',
        },
      },
    ]);
  });
});

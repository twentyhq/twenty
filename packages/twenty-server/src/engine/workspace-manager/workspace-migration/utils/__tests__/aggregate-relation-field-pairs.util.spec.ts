import { FieldMetadataType } from 'twenty-shared/types';

import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { createEmptyOrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/constant/empty-orchestrator-actions-report.constant';
import { type OrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { aggregateRelationFieldPairs } from 'src/engine/workspace-manager/workspace-migration/utils/aggregate-relation-field-pairs.util';
import { type UniversalCreateFieldAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/field/types/workspace-migration-field-action.type';

describe('aggregateRelationFieldPairs', () => {
  it('should keep the field on the other side of a relation right after its pair', () => {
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
        flatEntities: [{ universalIdentifier: targetTaskFieldId }],
      },
      {
        flatEntities: [{ universalIdentifier: attachmentsFieldId }],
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
    expect(result.fieldMetadata.create).toHaveLength(1);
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
    expect(result.fieldMetadata.create).toHaveLength(1);
  });

  it('should regroup the two sides of each relation when they are built apart', () => {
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
          } satisfies UniversalCreateFieldAction,
        ],
        update: [],
        delete: [],
      },
    };

    const result = aggregateRelationFieldPairs({
      orchestratorActionsReport: input,
    });

    expect(
      result.fieldMetadata.create.flatMap((createFieldAction) =>
        createFieldAction.flatEntities.map(
          ({ universalIdentifier }) => universalIdentifier,
        ),
      ),
    ).toEqual([pair1FieldA, pair1FieldB, pair2FieldA, pair2FieldB]);
  });

  it('should split a create carrying several fields and keep each relation pair side by side', () => {
    const buildRelationField = ({
      universalIdentifier,
      relationTargetFieldMetadataUniversalIdentifier,
    }: {
      universalIdentifier: string;
      relationTargetFieldMetadataUniversalIdentifier?: string;
    }) =>
      getFlatFieldMetadataMock({
        universalIdentifier,
        objectMetadataId: 'object-metadata-id',
        type: FieldMetadataType.RELATION,
        name: universalIdentifier,
        relationTargetFieldMetadataUniversalIdentifier:
          relationTargetFieldMetadataUniversalIdentifier ?? null,
      });

    const input: OrchestratorActionsReport = {
      ...createEmptyOrchestratorActionsReport(),
      fieldMetadata: {
        create: [
          {
            type: 'create',
            metadataName: 'fieldMetadata',
            flatEntities: [
              buildRelationField({
                universalIdentifier: 'field-a',
                relationTargetFieldMetadataUniversalIdentifier: 'field-b',
              }),
              buildRelationField({ universalIdentifier: 'standalone' }),
              buildRelationField({
                universalIdentifier: 'field-b',
                relationTargetFieldMetadataUniversalIdentifier: 'field-a',
              }),
            ],
            idByUniversalIdentifier: { 'field-b': 'field-b-id' },
          } satisfies UniversalCreateFieldAction,
        ],
        update: [],
        delete: [],
      },
    };

    const result = aggregateRelationFieldPairs({
      orchestratorActionsReport: input,
    });

    expect(
      result.fieldMetadata.create.map((createFieldAction) =>
        createFieldAction.flatEntities.map(
          ({ universalIdentifier }) => universalIdentifier,
        ),
      ),
    ).toEqual([['field-a'], ['field-b'], ['standalone']]);
    expect(result.fieldMetadata.create[1].idByUniversalIdentifier).toEqual({
      'field-b': 'field-b-id',
    });
  });
});

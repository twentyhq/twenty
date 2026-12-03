import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { createEmptyOrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/constant/empty-orchestrator-actions-report.constant';
import { type OrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { aggregateRelationFieldPairs } from 'src/engine/workspace-manager/workspace-migration/utils/aggregate-relation-field-pairs.util';
import { type UniversalCreateFieldAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/field/types/workspace-migration-field-action.type';

const buildUniversalFlatFieldMetadata = ({
  universalIdentifier,
  relationTargetFieldMetadataUniversalIdentifier,
}: {
  universalIdentifier: string;
  relationTargetFieldMetadataUniversalIdentifier?: string;
}) =>
  getFlatFieldMetadataMock({
    universalIdentifier,
    objectMetadataId: 'object-metadata-id',
    type: isDefined(relationTargetFieldMetadataUniversalIdentifier)
      ? FieldMetadataType.RELATION
      : FieldMetadataType.TEXT,
    name: universalIdentifier,
    relationTargetFieldMetadataUniversalIdentifier:
      relationTargetFieldMetadataUniversalIdentifier ?? null,
  });

const buildCreateFieldAction = (
  universalFlatFieldMetadatas: ReturnType<
    typeof buildUniversalFlatFieldMetadata
  >[],
): UniversalCreateFieldAction => ({
  type: 'create',
  metadataName: 'fieldMetadata',
  flatEntities: universalFlatFieldMetadatas,
  idByUniversalIdentifier: Object.fromEntries(
    universalFlatFieldMetadatas.map(({ universalIdentifier }) => [
      universalIdentifier,
      `${universalIdentifier}-id`,
    ]),
  ),
});

const aggregate = (createFieldActions: UniversalCreateFieldAction[]) =>
  aggregateRelationFieldPairs({
    orchestratorActionsReport: {
      ...createEmptyOrchestratorActionsReport(),
      fieldMetadata: { create: createFieldActions, update: [], delete: [] },
    } satisfies OrchestratorActionsReport,
  }).fieldMetadata.create;

const getUniversalIdentifiers = (
  createFieldActions: UniversalCreateFieldAction[],
) =>
  createFieldActions.map((createFieldAction) =>
    createFieldAction.flatEntities.map(
      ({ universalIdentifier }) => universalIdentifier,
    ),
  );

describe('aggregateRelationFieldPairs', () => {
  it('should create both sides of a relation in one action, keeping their ids', () => {
    const result = aggregate([
      buildCreateFieldAction([
        buildUniversalFlatFieldMetadata({
          universalIdentifier: 'target-task',
          relationTargetFieldMetadataUniversalIdentifier: 'attachments',
        }),
      ]),
      buildCreateFieldAction([
        buildUniversalFlatFieldMetadata({
          universalIdentifier: 'attachments',
          relationTargetFieldMetadataUniversalIdentifier: 'target-task',
        }),
      ]),
    ]);

    expect(getUniversalIdentifiers(result)).toEqual([
      ['target-task', 'attachments'],
    ]);
    expect(result[0].idByUniversalIdentifier).toEqual({
      'target-task': 'target-task-id',
      attachments: 'attachments-id',
    });
  });

  it('should keep a field without a relation target in its own action', () => {
    const result = aggregate([
      buildCreateFieldAction([
        buildUniversalFlatFieldMetadata({ universalIdentifier: 'standalone' }),
      ]),
    ]);

    expect(getUniversalIdentifiers(result)).toEqual([['standalone']]);
  });

  it('should keep a relation field alone when its target is not created in the migration', () => {
    const result = aggregate([
      buildCreateFieldAction([
        buildUniversalFlatFieldMetadata({
          universalIdentifier: 'new-relation',
          relationTargetFieldMetadataUniversalIdentifier: 'existing-field',
        }),
      ]),
    ]);

    expect(getUniversalIdentifiers(result)).toEqual([['new-relation']]);
  });

  it('should pair each relation with its own target, whether the fields come apart or together', () => {
    const result = aggregate([
      buildCreateFieldAction([
        buildUniversalFlatFieldMetadata({
          universalIdentifier: 'pair-1-a',
          relationTargetFieldMetadataUniversalIdentifier: 'pair-1-b',
        }),
        buildUniversalFlatFieldMetadata({
          universalIdentifier: 'pair-2-a',
          relationTargetFieldMetadataUniversalIdentifier: 'pair-2-b',
        }),
      ]),
      buildCreateFieldAction([
        buildUniversalFlatFieldMetadata({
          universalIdentifier: 'pair-2-b',
          relationTargetFieldMetadataUniversalIdentifier: 'pair-2-a',
        }),
      ]),
      buildCreateFieldAction([
        buildUniversalFlatFieldMetadata({
          universalIdentifier: 'pair-1-b',
          relationTargetFieldMetadataUniversalIdentifier: 'pair-1-a',
        }),
      ]),
    ]);

    expect(getUniversalIdentifiers(result)).toEqual([
      ['pair-1-a', 'pair-1-b'],
      ['pair-2-a', 'pair-2-b'],
    ]);
  });
});

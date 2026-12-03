import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';
import { groupWorkspaceMigrationActionsIntoBatches } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/group-workspace-migration-actions-into-batches.util';

const buildAction = (
  type: 'create' | 'delete',
  metadataName: string,
  universalIdentifier: string,
) =>
  ({
    type,
    metadataName,
    universalIdentifier,
    flatEntity: { universalIdentifier },
  }) as unknown as AllUniversalWorkspaceMigrationAction;

const toLabels = (batches: AllUniversalWorkspaceMigrationAction[][]) =>
  batches.map((batch) =>
    batch.map(
      (action) =>
        `${action.type}:${action.metadataName}:${(action as { universalIdentifier: string }).universalIdentifier}`,
    ),
  );

const isBatchableCreate = (action: AllUniversalWorkspaceMigrationAction) =>
  action.type === 'create' && action.metadataName !== 'objectMetadata';

describe('groupWorkspaceMigrationActionsIntoBatches', () => {
  it('should batch consecutive batchable actions of one metadata name and keep the action order', () => {
    const batches = groupWorkspaceMigrationActionsIntoBatches({
      actions: [
        buildAction('create', 'view', 'view-1'),
        buildAction('create', 'view', 'view-2'),
        buildAction('create', 'viewField', 'view-field-1'),
        buildAction('create', 'viewField', 'view-field-2'),
        buildAction('create', 'view', 'view-3'),
      ],
      isBatchable: isBatchableCreate,
      maxBatchSize: 500,
    });

    expect(toLabels(batches)).toEqual([
      ['create:view:view-1', 'create:view:view-2'],
      ['create:viewField:view-field-1', 'create:viewField:view-field-2'],
      ['create:view:view-3'],
    ]);
  });

  it('should keep non batchable actions on their own', () => {
    const batches = groupWorkspaceMigrationActionsIntoBatches({
      actions: [
        buildAction('create', 'objectMetadata', 'object-1'),
        buildAction('create', 'objectMetadata', 'object-2'),
        buildAction('delete', 'view', 'view-1'),
        buildAction('delete', 'view', 'view-2'),
      ],
      isBatchable: isBatchableCreate,
      maxBatchSize: 500,
    });

    expect(toLabels(batches)).toEqual([
      ['create:objectMetadata:object-1'],
      ['create:objectMetadata:object-2'],
      ['delete:view:view-1'],
      ['delete:view:view-2'],
    ]);
  });

  it('should start a new batch when the max batch size is reached', () => {
    const batches = groupWorkspaceMigrationActionsIntoBatches({
      actions: Array.from({ length: 5 }, (_, index) =>
        buildAction('create', 'viewField', `view-field-${index}`),
      ),
      isBatchable: isBatchableCreate,
      maxBatchSize: 2,
    });

    expect(batches.map((batch) => batch.length)).toEqual([2, 2, 1]);
  });

  it('should not batch anything when no action is batchable', () => {
    const batches = groupWorkspaceMigrationActionsIntoBatches({
      actions: [
        buildAction('create', 'view', 'view-1'),
        buildAction('create', 'view', 'view-2'),
      ],
      isBatchable: () => false,
      maxBatchSize: 500,
    });

    expect(batches.map((batch) => batch.length)).toEqual([1, 1]);
  });
});

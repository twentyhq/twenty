import { type AllUniversalWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';
import { type RunnableWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-create-many-workspace-migration-action.type';
import { groupCreateActionsIntoCreateManyActions } from 'src/engine/workspace-manager/workspace-migration/utils/group-create-actions-into-create-many-actions.util';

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

const toLabel = (action: RunnableWorkspaceMigrationAction): string =>
  action.type === 'createMany'
    ? `createMany:${action.metadataName}[${action.actions.map(toLabel).join(',')}]`
    : `${action.type}:${action.metadataName}:${(action as { universalIdentifier: string }).universalIdentifier}`;

const isBatchableCreateAction = (
  action: AllUniversalWorkspaceMigrationAction<'create'>,
) => action.metadataName !== 'objectMetadata';

describe('groupCreateActionsIntoCreateManyActions', () => {
  it('should group consecutive batchable creates of one metadata name and keep the action order', () => {
    const groupedActions = groupCreateActionsIntoCreateManyActions({
      actions: [
        buildAction('create', 'view', 'view-1'),
        buildAction('create', 'view', 'view-2'),
        buildAction('create', 'viewField', 'view-field-1'),
        buildAction('create', 'viewField', 'view-field-2'),
        buildAction('create', 'view', 'view-3'),
      ],
      isBatchableCreateAction,
    });

    expect(groupedActions.map(toLabel)).toEqual([
      'createMany:view[create:view:view-1,create:view:view-2]',
      'createMany:viewField[create:viewField:view-field-1,create:viewField:view-field-2]',
      'create:view:view-3',
    ]);
  });

  it('should leave non batchable creates and other action types as they are', () => {
    const groupedActions = groupCreateActionsIntoCreateManyActions({
      actions: [
        buildAction('create', 'objectMetadata', 'object-1'),
        buildAction('create', 'objectMetadata', 'object-2'),
        buildAction('delete', 'view', 'view-1'),
        buildAction('delete', 'view', 'view-2'),
        buildAction('create', 'view', 'view-3'),
        buildAction('delete', 'view', 'view-4'),
        buildAction('create', 'view', 'view-5'),
      ],
      isBatchableCreateAction,
    });

    expect(groupedActions.map(toLabel)).toEqual([
      'create:objectMetadata:object-1',
      'create:objectMetadata:object-2',
      'delete:view:view-1',
      'delete:view:view-2',
      'create:view:view-3',
      'delete:view:view-4',
      'create:view:view-5',
    ]);
  });
});

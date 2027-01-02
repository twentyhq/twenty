import { ALL_METADATA_NAME } from 'twenty-shared/metadata';

import { WORKSPACE_MIGRATION_ACTION_TYPE } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/constants/workspace-migration-action-type.constant';
import { buildActionHandlerKey } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';
import { WorkspaceSchemaMigrationRunnerActionHandlersModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/workspace-schema-migration-runner-action-handlers.module';
import { WORKSPACE_MIGRATION_ACTION_HANDLER_METADATA_KEY } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/constants/workspace-migration-action-handler-metadata-key.constant';

describe('WorkspaceSchemaMigrationRunnerActionHandlersModule', () => {
  it('provides exactly one handler per metadata and action type', () => {
    const providers: object[] = Reflect.getMetadata(
      'providers',
      WorkspaceSchemaMigrationRunnerActionHandlersModule,
    );
    const handlerKeys = providers
      .map((provider) =>
        Reflect.getMetadata(
          WORKSPACE_MIGRATION_ACTION_HANDLER_METADATA_KEY,
          provider,
        ),
      )
      .filter((key) => key !== undefined);

    const expectedKeys = Object.values(ALL_METADATA_NAME).flatMap(
      (metadataName) =>
        Object.values(WORKSPACE_MIGRATION_ACTION_TYPE).map((actionType) =>
          buildActionHandlerKey(actionType, metadataName),
        ),
    );

    expect(handlerKeys.sort()).toEqual(expectedKeys.sort());
  });
});

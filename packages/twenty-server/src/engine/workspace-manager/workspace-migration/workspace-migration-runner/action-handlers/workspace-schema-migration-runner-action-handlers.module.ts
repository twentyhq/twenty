import { Module } from '@nestjs/common';

import { ALL_METADATA_NAME } from 'twenty-shared/metadata';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { DeleteWorkflowVersionActionHandlerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/workflow-version/services/delete-workflow-version-action-handler.service';
import { DeleteWorkflowActionHandlerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/workflow/services/delete-workflow-action-handler.service';
import { UpdateWorkflowActionHandlerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/workflow/services/update-workflow-action-handler.service';
import { MetricsModule } from 'src/engine/core-modules/metrics/metrics.module';
import { WorkspaceSchemaManagerModule } from 'src/engine/twenty-orm/workspace-schema-manager/workspace-schema-manager.module';
import { CreateFieldActionHandlerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/field/services/create-field-action-handler.service';
import { DeleteFieldActionHandlerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/field/services/delete-field-action-handler.service';
import { UpdateFieldActionHandlerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/field/services/update-field-action-handler.service';
import { CreateFrontComponentActionHandlerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/front-component/services/create-front-component-action-handler.service';
import { CreateIndexActionHandlerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/index/services/create-index-action-handler.service';
import { DeleteIndexActionHandlerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/index/services/delete-index-action-handler.service';
import { UpdateIndexActionHandlerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/index/services/update-index-action-handler.service';
import { DeleteLogicFunctionActionHandlerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/logic-function/services/delete-logic-function-action-handler.service';
import { UpdateLogicFunctionActionHandlerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/logic-function/services/update-logic-function-action-handler.service';
import { CreateObjectActionHandlerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/object/services/create-object-action-handler.service';
import { DeleteObjectActionHandlerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/object/services/delete-object-action-handler.service';
import { UpdateObjectActionHandlerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/object/services/update-object-action-handler.service';
import { UpdatePageLayoutFilterBindingActionHandlerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/page-layout-filter-binding/services/update-page-layout-filter-binding-action-handler.service';
import { CreatePageLayoutWidgetActionHandlerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/page-layout-widget/services/create-page-layout-widget-action-handler.service';
import { CreateRoleApplicationActionHandlerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/role-application/services/create-role-application-action-handler.service';
import { CreateRoleTargetActionHandlerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/role-target/services/create-role-target-action-handler.service';
import { CreateApplicationVariableActionHandlerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/application-variable/services/create-application-variable-action-handler.service';
import { FieldMetadataOptionEnumSchemaService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/services/field-metadata-option-enum-schema.service';

import { BuildIndexDeferredOperationHandlerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/deferred-operation-handlers/services/build-index-deferred-operation-handler.service';
import { BuildRecordPermissionIndexesDeferredOperationHandlerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/deferred-operation-handlers/services/build-record-permission-indexes-deferred-operation-handler.service';
import { DeleteLogicFunctionResourcesDeferredOperationHandlerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/deferred-operation-handlers/services/delete-logic-function-resources-deferred-operation-handler.service';
import { DeleteWorkflowRunsDeferredOperationHandlerWorkspaceService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/deferred-operation-handlers/services/delete-workflow-runs-deferred-operation-handler.workspace-service';
import { RebuildObjectDeferredOperationHandlerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/deferred-operation-handlers/services/rebuild-object-deferred-operation-handler.service';
import { ValidateForeignKeyDeferredOperationHandlerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/deferred-operation-handlers/services/validate-foreign-key-deferred-operation-handler.service';
import { SecretEncryptionModule } from 'src/engine/core-modules/secret-encryption/secret-encryption.module';
import { WorkflowDeletionModule } from 'src/modules/workflow/workflow-deletion/workflow-deletion.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WORKSPACE_MIGRATION_ACTION_TYPE } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/constants/workspace-migration-action-type.constant';
import { buildActionHandlerKey } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';
import { WORKSPACE_MIGRATION_ACTION_HANDLER_METADATA_KEY } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/constants/workspace-migration-action-handler-metadata-key.constant';

const CUSTOM_ACTION_HANDLERS = [
  CreateApplicationVariableActionHandlerService,
  CreateFieldActionHandlerService,
  DeleteFieldActionHandlerService,
  UpdateFieldActionHandlerService,
  CreateFrontComponentActionHandlerService,
  CreateIndexActionHandlerService,
  DeleteIndexActionHandlerService,
  UpdateIndexActionHandlerService,
  DeleteLogicFunctionActionHandlerService,
  UpdateLogicFunctionActionHandlerService,
  CreateObjectActionHandlerService,
  DeleteObjectActionHandlerService,
  UpdateObjectActionHandlerService,
  UpdatePageLayoutFilterBindingActionHandlerService,
  CreatePageLayoutWidgetActionHandlerService,
  CreateRoleApplicationActionHandlerService,
  CreateRoleTargetActionHandlerService,
  DeleteWorkflowActionHandlerService,
  UpdateWorkflowActionHandlerService,
  DeleteWorkflowVersionActionHandlerService,
];

const CUSTOM_ACTION_HANDLER_KEYS = new Set(
  CUSTOM_ACTION_HANDLERS.map((actionHandler) =>
    Reflect.getMetadata(
      WORKSPACE_MIGRATION_ACTION_HANDLER_METADATA_KEY,
      actionHandler,
    ),
  ),
);

const GENERIC_ACTION_HANDLERS = Object.values(ALL_METADATA_NAME).flatMap(
  (metadataName) =>
    Object.values(WORKSPACE_MIGRATION_ACTION_TYPE)
      .filter(
        (actionType) =>
          !CUSTOM_ACTION_HANDLER_KEYS.has(
            buildActionHandlerKey(actionType, metadataName),
          ),
      )
      .map((actionType) =>
        WorkspaceMigrationRunnerActionHandler(actionType, metadataName),
      ),
);

@Module({
  imports: [
    WorkspaceSchemaManagerModule,
    MetricsModule,
    SecretEncryptionModule,
    WorkflowDeletionModule,
    WorkspaceCacheModule,
  ],
  providers: [
    FieldMetadataOptionEnumSchemaService,
    ...CUSTOM_ACTION_HANDLERS,
    ...GENERIC_ACTION_HANDLERS,
    BuildIndexDeferredOperationHandlerService,
    BuildRecordPermissionIndexesDeferredOperationHandlerService,
    ValidateForeignKeyDeferredOperationHandlerService,
    RebuildObjectDeferredOperationHandlerService,
    DeleteLogicFunctionResourcesDeferredOperationHandlerService,
    DeleteWorkflowRunsDeferredOperationHandlerWorkspaceService,
  ],
  exports: [UpdateLogicFunctionActionHandlerService],
})
export class WorkspaceSchemaMigrationRunnerActionHandlersModule {}

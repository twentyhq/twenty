import { Injectable } from '@nestjs/common';

import { FileFolder } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import {
  FrontComponentException,
  FrontComponentExceptionCode,
} from 'src/engine/metadata-modules/front-component/front-component.exception';
import { getUniversalFlatEntityEmptyForeignKeyAggregators } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/reset-universal-flat-entity-foreign-key-aggregators.util';
import { fromUniversalWidgetAvailabilityToFrontComponentWidgetAvailability } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/front-component/services/utils/from-universal-widget-availability-to-front-component-widget-availability.util';
import {
  FlatCreateFrontComponentAction,
  UniversalCreateFrontComponentAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/front-component/types/workspace-migration-front-component-action.type';
import {
  WorkspaceMigrationActionRunnerArgs,
  WorkspaceMigrationActionRunnerContext,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class CreateFrontComponentActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'create',
  'frontComponent',
) {
  constructor(private readonly fileStorageService: FileStorageService) {
    super();
  }

  override async transpileUniversalActionToFlatAction({
    action,
    allFlatEntityMaps,
    flatApplication,
    workspaceId,
  }: WorkspaceMigrationActionRunnerArgs<UniversalCreateFrontComponentAction>): Promise<FlatCreateFrontComponentAction> {
    const [universalFlatEntity] = action.flatEntities;

    const emptyUniversalForeignKeyAggregators =
      getUniversalFlatEntityEmptyForeignKeyAggregators({
        metadataName: 'frontComponent',
      });

    return {
      ...action,
      flatEntities: [
        {
          ...universalFlatEntity,
          widgetAvailability:
            fromUniversalWidgetAvailabilityToFrontComponentWidgetAvailability({
              universalWidgetAvailability:
                universalFlatEntity.universalWidgetAvailability,
              flatObjectMetadataMaps: allFlatEntityMaps.flatObjectMetadataMaps,
            }),
          applicationId: flatApplication.id,
          id:
            action.createdEntityIdByUniversalIdentifier?.[
              universalFlatEntity.universalIdentifier
            ] ?? v4(),
          workspaceId,
          ...emptyUniversalForeignKeyAggregators,
        },
      ],
    };
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatCreateFrontComponentAction>,
  ): Promise<void> {
    const { flatAction, queryRunner, workspaceId, flatApplication } = context;
    const [frontComponent] = flatAction.flatEntities;

    const applicationUniversalIdentifier = flatApplication.universalIdentifier;

    if (isDefined(frontComponent.builtComponentChecksum)) {
      await this.verifySourceAndBuiltFilesExist({
        workspaceId,
        applicationUniversalIdentifier,
        builtComponentPath: frontComponent.builtComponentPath,
      });
    }

    await this.insertFlatEntitiesInRepository({
      queryRunner,
      flatEntities: [frontComponent],
    });
  }

  private async verifySourceAndBuiltFilesExist({
    workspaceId,
    applicationUniversalIdentifier,
    builtComponentPath,
  }: {
    workspaceId: string;
    applicationUniversalIdentifier: string;
    builtComponentPath: string;
  }): Promise<void> {
    const builtExists = await this.fileStorageService.checkFileExists({
      workspaceId,
      applicationUniversalIdentifier,
      fileFolder: FileFolder.BuiltFrontComponent,
      resourcePath: builtComponentPath,
    });

    if (!builtExists) {
      throw new FrontComponentException(
        `Front component built file missing before create (built: ${builtExists})`,
        FrontComponentExceptionCode.FRONT_COMPONENT_CREATE_FAILED,
      );
    }
  }

  async executeForWorkspaceSchema(
    _context: WorkspaceMigrationActionRunnerContext<FlatCreateFrontComponentAction>,
  ): Promise<void> {
    return;
  }
}

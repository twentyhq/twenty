import { Injectable } from '@nestjs/common';

import { FileFolder } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type AllFlatWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';
import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import {
  FrontComponentException,
  FrontComponentExceptionCode,
} from 'src/engine/metadata-modules/front-component/front-component.exception';
import { WorkspaceMigrationActionRunnerContext } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class CreateFrontComponentActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'create',
  'frontComponent',
) {
  constructor(private readonly fileStorageService: FileStorageService) {
    super();
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<
      AllFlatWorkspaceMigrationAction<'create', 'frontComponent'>
    >,
  ): Promise<void> {
    const { flatAction, workspaceId, flatApplication } = context;
    const [frontComponent] = flatAction.flatEntities;

    const applicationUniversalIdentifier = flatApplication.universalIdentifier;

    if (isDefined(frontComponent.builtComponentChecksum)) {
      await this.verifySourceAndBuiltFilesExist({
        workspaceId,
        applicationUniversalIdentifier,
        builtComponentPath: frontComponent.builtComponentPath,
      });
    }

    await super.executeForMetadata(context);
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
}

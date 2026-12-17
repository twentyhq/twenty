import { Injectable } from '@nestjs/common';

import { ALL_METADATA_NAME } from 'twenty-shared/metadata';

import { UniversalUpdateInboxChannelAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/inbox-channel/types/workspace-migration-inbox-channel-action.type';
import { WorkspaceEntityMigrationBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/services/workspace-entity-migration-builder.service';
import { FlatEntityCreationValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-creation-validation-args.type';
import { FlatEntityUpdateValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-update-validation-args.type';
import { UniversalFlatEntityValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-args.type';
import { UniversalFlatEntityValidationReturnType } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-result.type';
import { FlatInboxChannelValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-inbox-channel-validator.service';

@Injectable()
export class WorkspaceMigrationInboxChannelActionsBuilderService extends WorkspaceEntityMigrationBuilderService<
  typeof ALL_METADATA_NAME.agentChatChannel
> {
  constructor(
    private readonly flatInboxChannelValidatorService: FlatInboxChannelValidatorService,
  ) {
    super(ALL_METADATA_NAME.agentChatChannel);
  }

  protected validateFlatEntityCreation(
    args: FlatEntityCreationValidationArgs<
      typeof ALL_METADATA_NAME.agentChatChannel
    >,
  ): UniversalFlatEntityValidationReturnType<
    typeof ALL_METADATA_NAME.agentChatChannel,
    'create'
  > {
    const validationResult =
      this.flatInboxChannelValidatorService.validateFlatInboxChannelCreation(
        args,
      );

    if (validationResult.errors.length > 0) {
      return {
        status: 'fail',
        ...validationResult,
      };
    }

    return {
      status: 'success',
      action: {
        type: 'create',
        metadataName: 'agentChatChannel',
        flatEntities: [args.flatEntityToValidate],
      },
    };
  }

  protected validateFlatEntityDeletion(
    args: UniversalFlatEntityValidationArgs<
      typeof ALL_METADATA_NAME.agentChatChannel
    >,
  ): UniversalFlatEntityValidationReturnType<
    typeof ALL_METADATA_NAME.agentChatChannel,
    'delete'
  > {
    const validationResult =
      this.flatInboxChannelValidatorService.validateFlatInboxChannelDeletion(
        args,
      );

    if (validationResult.errors.length > 0) {
      return {
        status: 'fail',
        ...validationResult,
      };
    }

    return {
      status: 'success',
      action: {
        type: 'delete',
        metadataName: 'agentChatChannel',
        universalIdentifier: args.flatEntityToValidate.universalIdentifier,
      },
    };
  }

  protected validateFlatEntityUpdate(
    args: FlatEntityUpdateValidationArgs<
      typeof ALL_METADATA_NAME.agentChatChannel
    >,
  ): UniversalFlatEntityValidationReturnType<
    typeof ALL_METADATA_NAME.agentChatChannel,
    'update'
  > {
    const validationResult =
      this.flatInboxChannelValidatorService.validateFlatInboxChannelUpdate(
        args,
      );

    if (validationResult.errors.length > 0) {
      return {
        status: 'fail',
        ...validationResult,
      };
    }

    const { universalIdentifier, flatEntityUpdate } = args;

    const updateInboxChannelAction: UniversalUpdateInboxChannelAction = {
      type: 'update',
      metadataName: 'agentChatChannel',
      universalIdentifier,
      update: flatEntityUpdate,
    };

    return {
      status: 'success',
      action: updateInboxChannelAction,
    };
  }
}

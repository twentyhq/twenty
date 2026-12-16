import { Injectable } from '@nestjs/common';

import { msg, t } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { ALL_METADATA_NAME } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { AiExceptionCode } from 'src/engine/metadata-modules/ai/ai.exception';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { type MetadataUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/metadata-universal-flat-entity-maps.type';
import { type FailedFlatEntityValidation } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { getEmptyFlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/utils/get-flat-entity-validation-error.util';
import { validateInboxChannelNameUniqueness } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-inbox-channel-name-uniqueness.util';
import { type FlatEntityCreationValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-creation-validation-args.type';
import { type FlatEntityUpdateValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-update-validation-args.type';
import { type UniversalFlatEntityValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-args.type';

@Injectable()
export class FlatInboxChannelValidatorService {
  public validateFlatInboxChannelCreation({
    flatEntityToValidate: flatInboxChannel,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatAgentChatChannelMaps,
    },
  }: FlatEntityCreationValidationArgs<
    typeof ALL_METADATA_NAME.agentChatChannel
  >): FailedFlatEntityValidation<'agentChatChannel', 'create'> {
    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier: flatInboxChannel.universalIdentifier,
        name: flatInboxChannel.name,
      },
      metadataName: 'agentChatChannel',
      type: 'create',
    });

    validationResult.errors.push(
      ...this.validateChannelName({
        name: flatInboxChannel.name,
        universalIdentifier: flatInboxChannel.universalIdentifier,
        flatAgentChatChannelMaps,
      }),
    );

    return validationResult;
  }

  public validateFlatInboxChannelUpdate({
    universalIdentifier,
    flatEntityUpdate,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatAgentChatChannelMaps,
    },
  }: FlatEntityUpdateValidationArgs<
    typeof ALL_METADATA_NAME.agentChatChannel
  >): FailedFlatEntityValidation<'agentChatChannel', 'update'> {
    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: { universalIdentifier },
      metadataName: 'agentChatChannel',
      type: 'update',
    });

    const existingChannel = findFlatEntityByUniversalIdentifier({
      universalIdentifier,
      flatEntityMaps: flatAgentChatChannelMaps,
    });

    if (!isDefined(existingChannel)) {
      validationResult.errors.push({
        code: AiExceptionCode.CHAT_CHANNEL_NOT_FOUND,
        message: t`Channel not found`,
        userFriendlyMessage: msg`Channel not found.`,
      });

      return validationResult;
    }

    if (isDefined(flatEntityUpdate.name)) {
      validationResult.errors.push(
        ...this.validateChannelName({
          name: flatEntityUpdate.name,
          universalIdentifier,
          flatAgentChatChannelMaps,
        }),
      );
    }

    return validationResult;
  }

  public validateFlatInboxChannelDeletion({
    flatEntityToValidate,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatAgentChatChannelMaps,
    },
  }: UniversalFlatEntityValidationArgs<
    typeof ALL_METADATA_NAME.agentChatChannel
  >): FailedFlatEntityValidation<'agentChatChannel', 'delete'> {
    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier: flatEntityToValidate.universalIdentifier,
        name: flatEntityToValidate.name,
      },
      metadataName: 'agentChatChannel',
      type: 'delete',
    });

    const existingChannel = findFlatEntityByUniversalIdentifier({
      universalIdentifier: flatEntityToValidate.universalIdentifier,
      flatEntityMaps: flatAgentChatChannelMaps,
    });

    if (!isDefined(existingChannel)) {
      validationResult.errors.push({
        code: AiExceptionCode.CHAT_CHANNEL_NOT_FOUND,
        message: t`Channel not found`,
        userFriendlyMessage: msg`Channel not found.`,
      });
    }

    return validationResult;
  }

  private validateChannelName({
    name,
    universalIdentifier,
    flatAgentChatChannelMaps,
  }: {
    name: string;
    universalIdentifier: string;
    flatAgentChatChannelMaps: MetadataUniversalFlatEntityMaps<'agentChatChannel'>;
  }) {
    if (!isNonEmptyString(name.trim())) {
      return [
        {
          code: AiExceptionCode.INVALID_CHAT_CHANNEL_NAME,
          message: t`Channel name is required`,
          userFriendlyMessage: msg`A channel needs a name.`,
        },
      ];
    }

    return validateInboxChannelNameUniqueness({
      name,
      existingFlatInboxChannels: Object.values(
        flatAgentChatChannelMaps.byUniversalIdentifier,
      )
        .filter(isDefined)
        .filter(
          (existingChannel) =>
            existingChannel.universalIdentifier !== universalIdentifier,
        ),
    });
  }
}

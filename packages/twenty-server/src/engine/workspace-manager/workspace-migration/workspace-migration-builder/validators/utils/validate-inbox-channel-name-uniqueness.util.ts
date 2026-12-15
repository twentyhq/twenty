import { msg, t } from '@lingui/core/macro';

import { AiExceptionCode } from 'src/engine/metadata-modules/ai/ai.exception';
import { type UniversalFlatInboxChannel } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-inbox-channel.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

export const validateInboxChannelNameUniqueness = ({
  name,
  existingFlatInboxChannels,
}: {
  name: string;
  existingFlatInboxChannels: UniversalFlatInboxChannel[];
}): FlatEntityValidationError<AiExceptionCode>[] => {
  const errors: FlatEntityValidationError<AiExceptionCode>[] = [];

  if (existingFlatInboxChannels.some((channel) => channel.name === name)) {
    errors.push({
      code: AiExceptionCode.INVALID_CHAT_CHANNEL_NAME,
      message: t`A channel named "${name}" already exists`,
      userFriendlyMessage: msg`A channel with this name already exists.`,
    });
  }

  return errors;
};

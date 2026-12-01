import { msg, t } from '@lingui/core/macro';
import {
  AI_CHAT_ASSISTANT_AVATAR_COLORS,
  AI_CHAT_ASSISTANT_AVATAR_SHAPES,
  AI_CHAT_ASSISTANT_AVATAR_FACES,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { AiExceptionCode } from 'src/engine/metadata-modules/ai/ai.exception';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

export const validateAgentAvatar = ({
  avatarColor,
  avatarShape,
  avatarFace,
}: {
  avatarColor?: string | null;
  avatarShape?: string | null;
  avatarFace?: string | null;
}): FlatEntityValidationError<AiExceptionCode>[] => {
  const errors: FlatEntityValidationError<AiExceptionCode>[] = [];

  if (
    isDefined(avatarColor) &&
    !AI_CHAT_ASSISTANT_AVATAR_COLORS.some((color) => color === avatarColor)
  ) {
    const allowedColors = AI_CHAT_ASSISTANT_AVATAR_COLORS.join(', ');

    errors.push({
      code: AiExceptionCode.INVALID_AGENT_INPUT,
      message: t`Avatar color must be one of: ${allowedColors}`,
      userFriendlyMessage: msg`Invalid avatar color`,
    });
  }

  if (
    isDefined(avatarShape) &&
    !AI_CHAT_ASSISTANT_AVATAR_SHAPES.some((shape) => shape === avatarShape)
  ) {
    const allowedShapes = AI_CHAT_ASSISTANT_AVATAR_SHAPES.join(', ');

    errors.push({
      code: AiExceptionCode.INVALID_AGENT_INPUT,
      message: t`Avatar shape must be one of: ${allowedShapes}`,
      userFriendlyMessage: msg`Invalid avatar shape`,
    });
  }

  if (
    isDefined(avatarFace) &&
    !AI_CHAT_ASSISTANT_AVATAR_FACES.some((face) => face === avatarFace)
  ) {
    const allowedFaces = AI_CHAT_ASSISTANT_AVATAR_FACES.join(', ');

    errors.push({
      code: AiExceptionCode.INVALID_AGENT_INPUT,
      message: t`Avatar face must be one of: ${allowedFaces}`,
      userFriendlyMessage: msg`Invalid avatar face`,
    });
  }

  return errors;
};

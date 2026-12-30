import { msg, t } from '@lingui/core/macro';
import { agentHumanReviewSchema } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { AiExceptionCode } from 'src/engine/metadata-modules/ai/ai.exception';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

export const validateAgentHumanReview = (
  humanReview: unknown,
): FlatEntityValidationError<AiExceptionCode>[] => {
  if (
    !isDefined(humanReview) ||
    agentHumanReviewSchema.safeParse(humanReview).success
  ) {
    return [];
  }

  return [
    {
      code: AiExceptionCode.INVALID_AGENT_INPUT,
      message: t`Human review must name a workspace member or an inbox channel as reviewer`,
      userFriendlyMessage: msg`Invalid reviewer`,
    },
  ];
};

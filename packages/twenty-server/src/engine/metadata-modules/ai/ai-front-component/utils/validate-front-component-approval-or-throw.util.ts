import { msg } from '@lingui/core/macro';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';

import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { PUBLISH_FRONT_COMPONENT_TOOL } from 'src/engine/metadata-modules/ai/ai-front-component/constants/publish-front-component-tool.constant';
import { type FrontComponentDraft } from 'src/engine/metadata-modules/ai/ai-front-component/types/front-component-draft.type';
import { type FrontComponentApproval } from 'src/engine/metadata-modules/ai/ai-front-component/types/front-component-approval.type';

export const validateFrontComponentApprovalOrThrow = ({
  approval,
  draft,
  checksum,
}: {
  approval: FrontComponentApproval;
  draft: Pick<
    FrontComponentDraft,
    'threadId' | 'mcpApplicationId' | 'isSuperseded' | 'checksum'
  >;
  checksum: string;
}) => {
  const isApproved =
    approval.type === 'mcpReview'
      ? draft.mcpApplicationId !== undefined && !isDefined(draft.threadId)
      : approval.approvedToolName === PUBLISH_FRONT_COMPONENT_TOOL.name &&
        isDefined(approval.threadId) &&
        approval.threadId === draft.threadId;

  if (!isApproved) {
    throw new ApplicationException(
      doNotTranslate(
        'Saving a component requires approval in its original preview.',
      ),
      ApplicationExceptionCode.FORBIDDEN,
      {
        userFriendlyMessage: msg`Saving a component requires approval in its original preview.`,
      },
    );
  }

  if (draft.isSuperseded || draft.checksum !== checksum) {
    throw new ApplicationException(
      doNotTranslate('This preview changed. Approve the latest revision.'),
      ApplicationExceptionCode.INVALID_INPUT,
      {
        userFriendlyMessage: msg`This preview changed. Approve the latest revision.`,
      },
    );
  }
};

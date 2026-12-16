import { msg } from '@lingui/core/macro';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';

import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { type FrontComponentDraftAccess } from 'src/engine/metadata-modules/ai/ai-front-component/types/front-component-draft-access.type';
import { type FrontComponentDraft } from 'src/engine/metadata-modules/ai/ai-front-component/types/front-component-draft.type';

export const getAccessibleFrontComponentDraftOrThrow = ({
  draft,
  userWorkspaceId,
  access,
}: {
  draft: FrontComponentDraft | undefined;
  userWorkspaceId: string;
  access: FrontComponentDraftAccess;
}): FrontComponentDraft => {
  if (
    !isDefined(draft) ||
    draft.expiresAt <= Date.now() ||
    draft.userWorkspaceId !== userWorkspaceId ||
    (access.action !== 'preview' &&
      draft.mcpApplicationId !== access.origin.mcpApplicationId)
  ) {
    throw new ApplicationException(
      doNotTranslate('Component draft not found or expired.'),
      ApplicationExceptionCode.FRONT_COMPONENT_NOT_FOUND,
      { userFriendlyMessage: msg`Component draft not found or expired.` },
    );
  }

  if (
    access.action === 'revise' &&
    (draft.isSuperseded ||
      draft.isPublicationStarted ||
      draft.threadId !== access.origin.threadId)
  ) {
    throw new ApplicationException(
      doNotTranslate(
        'This draft was superseded, saved or belongs to another chat. Start a new draft.',
      ),
      ApplicationExceptionCode.INVALID_INPUT,
      {
        userFriendlyMessage: msg`This draft was superseded, saved or belongs to another chat. Start a new draft.`,
      },
    );
  }

  if (
    access.action === 'publish' &&
    draft.threadId !== access.origin.threadId
  ) {
    throw new ApplicationException(
      doNotTranslate('Approve this draft in its original chat.'),
      ApplicationExceptionCode.FORBIDDEN,
      {
        userFriendlyMessage: msg`Approve this draft in its original chat.`,
      },
    );
  }

  return draft;
};

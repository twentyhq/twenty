import { msg } from '@lingui/core/macro';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';

import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type FrontComponentDraftOrigin } from 'src/engine/metadata-modules/ai/ai-front-component/types/front-component-draft-origin.type';

export const getFrontComponentDraftOriginOrThrow = ({
  isMcpClientCall,
  authContext,
  threadId,
}: Pick<ToolContext, 'isMcpClientCall' | 'threadId'> & {
  authContext?: {
    type: WorkspaceAuthContext['type'];
    application?: { id: string };
  };
}): FrontComponentDraftOrigin => {
  if (isMcpClientCall && authContext?.type === 'user') {
    return { mcpApplicationId: authContext.application?.id ?? null };
  }

  if (!isMcpClientCall && isDefined(threadId)) {
    return { threadId };
  }

  throw new ApplicationException(
    doNotTranslate('A signed-in chat or MCP session is required.'),
    ApplicationExceptionCode.FORBIDDEN,
    { userFriendlyMessage: msg`A signed-in chat or MCP session is required.` },
  );
};

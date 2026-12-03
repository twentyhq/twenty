import { isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { TEAMS_GLOBAL_SERVICE_URL } from 'src/features/chat/logic-functions/constants/teams-global-service-url';
import { findTeamsTenantServiceUrl } from 'src/features/chat/logic-functions/data/find-teams-tenant-service-url';
import { type TeamsPostChannelMessageInput } from 'src/features/chat/logic-functions/types/teams-post-channel-message-input.type';
import { type TeamsPostChannelMessageResult } from 'src/features/chat/logic-functions/types/teams-post-channel-message-result.type';
import { findTeamsTenantIdsHeldByWorkspace } from 'src/features/chat/logic-functions/utils/find-teams-tenant-ids-held-by-workspace';
import { getTeamsChannelPostErrorMessage } from 'src/features/chat/logic-functions/utils/get-teams-channel-post-error-message';
import { isTeamsChatEnabled } from 'src/features/chat/logic-functions/utils/is-teams-chat-enabled';
import { parseTeamsChannelReference } from 'src/features/chat/logic-functions/utils/parse-teams-channel-reference';
import { resolveTeamsChannelTenantId } from 'src/features/chat/logic-functions/utils/resolve-teams-channel-tenant-id';
import { sendTeamsChannelMessage } from 'src/features/chat/logic-functions/utils/send-teams-channel-message';

export const teamsPostChannelMessageHandler = async (
  parameters: TeamsPostChannelMessageInput,
  context: Pick<LogicFunctionExecutionContext, 'workspaceId'>,
): Promise<TeamsPostChannelMessageResult> => {
  if (!isTeamsChatEnabled()) {
    return {
      success: false,
      error: 'Enable chat in the Teams app settings before sending messages.',
    };
  }

  const channelLink = parameters.channelLink?.trim();
  const { messageText } = parameters;

  if (!isNonEmptyString(channelLink) || !isNonEmptyString(messageText)) {
    return {
      success: false,
      error: 'channelLink and messageText are required.',
    };
  }

  const channelReference = parseTeamsChannelReference(channelLink);

  if (!isDefined(channelReference)) {
    return {
      success: false,
      error:
        'This is not a Teams channel link. In Teams, open the channel\'s "More options" menu, choose "Get link to channel", and paste that link.',
    };
  }

  const textFormat =
    parameters.messageFormat === 'plain' ? 'plain' : 'extendedmarkdown';

  try {
    const tenantIdResolution = resolveTeamsChannelTenantId({
      channelTenantId: channelReference.tenantId,
      heldTenantIds: await findTeamsTenantIdsHeldByWorkspace({
        workspaceId: context.workspaceId,
      }),
    });

    if (!tenantIdResolution.success) {
      return tenantIdResolution;
    }

    const { tenantId } = tenantIdResolution;

    const serviceUrl =
      (await findTeamsTenantServiceUrl({
        client: new CoreApiClient({ runAs: 'application' }),
        tenantId,
      })) ?? TEAMS_GLOBAL_SERVICE_URL;

    const { id, activityId } = await sendTeamsChannelMessage({
      serviceUrl,
      tenantId,
      channelId: channelReference.channelId,
      text: messageText,
      textFormat,
    });

    return {
      success: true,
      messageId: activityId ?? id,
      conversationId: id,
    };
  } catch (error) {
    return { success: false, error: getTeamsChannelPostErrorMessage(error) };
  }
};

import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { TEAMS_ASSISTANT_CHAT_OFF_TEXT } from 'src/features/chat/logic-functions/constants/teams-assistant-chat-off-text';
import { TEAMS_ASSISTANT_HELP_TEXT } from 'src/features/chat/logic-functions/constants/teams-assistant-help-text';
import { TEAMS_ASSISTANT_NOTICE_TTL_MS } from 'src/features/chat/logic-functions/constants/teams-assistant-notice-ttl-ms';
import { TEAMS_ASSISTANT_WELCOME_TTL_MS } from 'src/features/chat/logic-functions/constants/teams-assistant-welcome-ttl-ms';
import { type TeamsActivitiesDispatchPayload } from 'src/features/chat/logic-functions/types/teams-activities-dispatch-payload.type';
import { type TeamsActivitiesEnqueueResult } from 'src/features/chat/logic-functions/types/teams-activities-enqueue-result.type';
import { buildTeamsAssistantHelpSuggestedActions } from 'src/features/chat/logic-functions/utils/build-teams-assistant-help-suggested-actions';
import { captureTeamsPersonalConversationReference } from 'src/features/chat/logic-functions/utils/capture-teams-personal-conversation-reference';
import { enqueueTeamsAssistantRequestRecord } from 'src/features/chat/logic-functions/utils/enqueue-teams-assistant-request-record';
import { getTeamsConversationType } from 'src/features/chat/logic-functions/utils/get-teams-conversation-type';
import { isTeamsChatEnabled } from 'src/features/chat/logic-functions/utils/is-teams-chat-enabled';
import { isTeamsHelpRequest } from 'src/features/chat/logic-functions/utils/is-teams-help-request';
import { isTeamsInstallActivity } from 'src/features/chat/logic-functions/utils/is-teams-install-activity';
import { parseTeamsAssistantRequest } from 'src/features/chat/logic-functions/utils/parse-teams-assistant-request';
import { replyWithTeamsAssistantHelp } from 'src/features/chat/logic-functions/utils/reply-with-teams-assistant-help';
import { sendTeamsAssistantNotice } from 'src/features/chat/logic-functions/utils/send-teams-assistant-notice';

const CHAT_DISABLED_SKIP_REASON = 'Chat is disabled';

export const enqueueTeamsAssistantRequest = async (
  payload: TeamsActivitiesDispatchPayload,
): Promise<TeamsActivitiesEnqueueResult> => {
  // Store the 1:1 reference for every personal activity, before the chat-off
  // gate and the help/empty early returns, so a member stays reachable however
  // they interact. Capture is passive storage, not an outward reply.
  await captureTeamsPersonalConversationReference({
    client: new CoreApiClient(),
    teamsTenantId: payload.tenantId,
    teamsUserAadObjectId: payload.activity.from?.aadObjectId,
    conversationType: getTeamsConversationType(payload.activity),
    serviceUrl: payload.serviceUrl,
    conversationId: payload.activity.conversation?.id ?? '',
  }).catch((error: unknown) =>
    console.warn(
      '[teams] could not capture the personal chat reference',
      error,
    ),
  );

  if (!isTeamsChatEnabled()) {
    await sendTeamsAssistantNotice({
      payload,
      kind: 'chat-off',
      text: TEAMS_ASSISTANT_CHAT_OFF_TEXT,
      ttlMs: TEAMS_ASSISTANT_NOTICE_TTL_MS,
    });

    return { ok: true, skipped: CHAT_DISABLED_SKIP_REASON };
  }

  if (isTeamsInstallActivity(payload.activity)) {
    const isWelcomeSent = await sendTeamsAssistantNotice({
      payload,
      kind: 'welcome',
      text: TEAMS_ASSISTANT_HELP_TEXT,
      ttlMs: TEAMS_ASSISTANT_WELCOME_TTL_MS,
      suggestedActions: buildTeamsAssistantHelpSuggestedActions(
        getTeamsConversationType(payload.activity),
      ),
    });

    return isWelcomeSent
      ? { ok: true }
      : { ok: true, skipped: 'Welcome was not sent' };
  }

  const parsed = parseTeamsAssistantRequest(payload);

  if (parsed.request === null) {
    return isDefined(parsed.emptyRequest)
      ? await replyWithTeamsAssistantHelp(parsed.emptyRequest)
      : { ok: true, skipped: parsed.skipReason };
  }

  if (isTeamsHelpRequest(parsed.request.requestText)) {
    return await replyWithTeamsAssistantHelp(parsed.request);
  }

  return await enqueueTeamsAssistantRequestRecord(parsed.request);
};

import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { TEAMS_ASSISTANT_CHAT_OFF_TEXT } from 'src/features/chat/logic-functions/constants/teams-assistant-chat-off-text';
import { TEAMS_ASSISTANT_NOTICE_TTL_MS } from 'src/features/chat/logic-functions/constants/teams-assistant-notice-ttl-ms';
import { type TeamsActivitiesDispatchPayload } from 'src/features/chat/logic-functions/types/teams-activities-dispatch-payload.type';
import { type TeamsActivitiesEnqueueResult } from 'src/features/chat/logic-functions/types/teams-activities-enqueue-result.type';
import { captureTeamsPersonalConversationReference } from 'src/features/chat/logic-functions/utils/capture-teams-personal-conversation-reference';
import { enqueueTeamsAssistantRequestRecord } from 'src/features/chat/logic-functions/utils/enqueue-teams-assistant-request-record';
import { isTeamsChatEnabled } from 'src/features/chat/logic-functions/utils/is-teams-chat-enabled';
import { isTeamsHelpRequest } from 'src/features/chat/logic-functions/utils/is-teams-help-request';
import { isTeamsInstallActivity } from 'src/features/chat/logic-functions/utils/is-teams-install-activity';
import { parseTeamsAssistantRequest } from 'src/features/chat/logic-functions/utils/parse-teams-assistant-request';
import { replyWithTeamsAssistantHelp } from 'src/features/chat/logic-functions/utils/reply-with-teams-assistant-help';
import { sendTeamsAssistantNotice } from 'src/features/chat/logic-functions/utils/send-teams-assistant-notice';
import { sendTeamsAssistantWelcome } from 'src/features/chat/logic-functions/utils/send-teams-assistant-welcome';

const CHAT_DISABLED_SKIP_REASON = 'Chat is disabled';

export const enqueueTeamsAssistantRequest = async (
  payload: TeamsActivitiesDispatchPayload,
): Promise<TeamsActivitiesEnqueueResult> => {
  // Runs before the gates: install and help activities never reach the worker
  await captureTeamsPersonalConversationReference({
    client: new CoreApiClient(),
    teamsTenantId: payload.tenantId,
    teamsUserAadObjectId: payload.activity.from?.aadObjectId,
    conversationType: payload.activity.conversation?.conversationType,
    serviceUrl: payload.serviceUrl,
    conversationId: payload.activity.conversation?.id ?? '',
  }).catch((error: unknown) =>
    console.warn(
      '[teams] could not capture the personal chat reference',
      error,
    ),
  );

  // The welcome carries the setup steps, so it is sent even while chat is off
  if (isTeamsInstallActivity(payload.activity)) {
    return (await sendTeamsAssistantWelcome(payload))
      ? { ok: true }
      : { ok: true, skipped: 'Welcome was not sent' };
  }

  if (!isTeamsChatEnabled()) {
    await sendTeamsAssistantNotice({
      payload,
      kind: 'chat-off',
      text: TEAMS_ASSISTANT_CHAT_OFF_TEXT,
      ttlMs: TEAMS_ASSISTANT_NOTICE_TTL_MS,
    });

    return { ok: true, skipped: CHAT_DISABLED_SKIP_REASON };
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

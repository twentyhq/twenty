import { isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { TEAMS_ASSISTANT_REQUEST_STATUS } from 'src/features/chat/logic-functions/constants/teams-assistant-request-status';
import { TEAMS_ASSISTANT_UNMATCHED_REQUEST_NAME } from 'src/features/chat/logic-functions/constants/teams-assistant-unmatched-request-name';
import { TEAMS_ASSISTANT_UNMATCHED_SENDER_TEXT } from 'src/features/chat/logic-functions/constants/teams-assistant-unmatched-sender-text';
import { claimTeamsAssistantRequest } from 'src/features/chat/logic-functions/data/claim-teams-assistant-request';
import { findTeamsAssistantHistory } from 'src/features/chat/logic-functions/data/find-teams-assistant-history';
import { updateTeamsAssistantRequest } from 'src/features/chat/logic-functions/data/update-teams-assistant-request';
import { type TeamsAssistantAnswerResult } from 'src/features/chat/logic-functions/types/teams-assistant-answer-result.type';
import { type TeamsAssistantRequestRecord } from 'src/features/chat/logic-functions/types/teams-assistant-request-record.type';
import { buildTeamsAssistantAnswerText } from 'src/features/chat/logic-functions/utils/build-teams-assistant-answer-text';
import { buildTeamsAssistantRequestName } from 'src/features/chat/logic-functions/utils/build-teams-assistant-request-name';
import { captureTeamsPersonalConversationReference } from 'src/features/chat/logic-functions/utils/capture-teams-personal-conversation-reference';
import { fetchWorkspaceBaseUrl } from 'src/features/chat/logic-functions/utils/fetch-workspace-base-url';
import { getTeamsAssistantFailureText } from 'src/features/chat/logic-functions/utils/get-teams-assistant-failure-text';
import { getTeamsConnectorAccessTokenOrThrow } from 'src/features/chat/logic-functions/utils/get-teams-connector-access-token-or-throw';
import { resolveTeamsSenderWorkspaceMemberId } from 'src/features/chat/logic-functions/utils/resolve-teams-sender-workspace-member-id';
import { runTeamsAssistantAgentOrThrow } from 'src/features/chat/logic-functions/utils/run-teams-assistant-agent-or-throw';
import { startTeamsAssistantStatus } from 'src/features/chat/logic-functions/utils/start-teams-assistant-status';
import { toErrorMessage } from 'src/utils/to-error-message';

export const answerTeamsAssistantRequest = async ({
  request,
  agentDeadlineAtMs,
}: {
  request: TeamsAssistantRequestRecord;
  agentDeadlineAtMs: number;
}): Promise<TeamsAssistantAnswerResult> => {
  const {
    teamsServiceUrl,
    teamsConversationId,
    teamsConversationType,
    teamsUserId,
    teamsUserAadObjectId,
    teamsTenantId,
    requestText,
  } = request;

  if (
    !isNonEmptyString(teamsServiceUrl) ||
    !isNonEmptyString(teamsConversationId) ||
    !isNonEmptyString(teamsConversationType) ||
    !isNonEmptyString(teamsUserId) ||
    !isNonEmptyString(teamsTenantId) ||
    !isNonEmptyString(requestText)
  ) {
    return { status: 'skipped', reason: 'Request record is missing fields' };
  }

  const client = new CoreApiClient();

  if (!(await claimTeamsAssistantRequest({ client, id: request.id }))) {
    return { status: 'skipped', reason: 'Request is already being processed' };
  }

  const status = await startTeamsAssistantStatus({
    serviceUrl: teamsServiceUrl,
    conversationId: teamsConversationId,
    conversationType: teamsConversationType,
  });

  try {
    const workspaceMemberId = await resolveTeamsSenderWorkspaceMemberId({
      client,
      serviceUrl: teamsServiceUrl,
      conversationId: teamsConversationId,
      teamsUserId,
      teamsUserAadObjectId,
      teamsTenantId,
      accessToken: await getTeamsConnectorAccessTokenOrThrow(),
    });

    if (!isDefined(workspaceMemberId)) {
      await status.finish(TEAMS_ASSISTANT_UNMATCHED_SENDER_TEXT);
      await updateTeamsAssistantRequest({
        client,
        id: request.id,
        status: TEAMS_ASSISTANT_REQUEST_STATUS.DONE,
        responseText: TEAMS_ASSISTANT_UNMATCHED_SENDER_TEXT,
        name: TEAMS_ASSISTANT_UNMATCHED_REQUEST_NAME,
      }).catch(() => undefined);

      return { status: 'declined', reason: 'Sender is not a workspace member' };
    }

    await updateTeamsAssistantRequest({
      client,
      id: request.id,
      workspaceMemberId,
      requestText,
      name: buildTeamsAssistantRequestName(requestText),
    });

    await captureTeamsPersonalConversationReference({
      client,
      teamsTenantId,
      teamsUserAadObjectId,
      conversationType: teamsConversationType,
      serviceUrl: teamsServiceUrl,
      conversationId: teamsConversationId,
    }).catch((error: unknown) =>
      console.warn(
        `[teams] could not capture the personal chat of ${teamsConversationId}`,
        error,
      ),
    );

    const [history, workspaceBaseUrl] = await Promise.all([
      findTeamsAssistantHistory({
        client,
        teamsConversationId,
        workspaceMemberId,
      }).catch((error: unknown) => {
        console.warn(
          `[teams] could not load the history of ${teamsConversationId}`,
          error,
        );

        return [];
      }),
      fetchWorkspaceBaseUrl(),
    ]);

    const responseText = await runTeamsAssistantAgentOrThrow({
      requestText,
      history,
      workspaceMemberId,
      workspaceBaseUrl,
      deadlineAtMs: agentDeadlineAtMs,
    });

    await status.finish(
      buildTeamsAssistantAnswerText({
        responseText,
        requestId: request.id,
        workspaceBaseUrl,
      }),
    );
    await updateTeamsAssistantRequest({
      client,
      id: request.id,
      status: TEAMS_ASSISTANT_REQUEST_STATUS.DONE,
      responseText,
    }).catch(() => undefined);

    return { status: 'answered' };
  } catch (error) {
    const errorMessage = toErrorMessage(error);

    await status
      .finish(getTeamsAssistantFailureText(error))
      .catch(() => undefined);
    await updateTeamsAssistantRequest({
      client,
      id: request.id,
      status: TEAMS_ASSISTANT_REQUEST_STATUS.FAILED,
      errorMessage,
    }).catch(() => undefined);

    return { status: 'failed', reason: errorMessage };
  }
};

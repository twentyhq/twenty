import { randomUUID } from 'node:crypto';

import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { buildProposeToolCallPendingOutput } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/propose-tool-call.pausing-tool';
import { resolveEmailToolCallProposal } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/utils/resolve-email-tool-call-proposal.util';
import { type InboxThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread.service';
import { type InboxService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox.service';
import { InboxMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/inbox-message-role.enum';
import { type AgentConversationWriterService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-conversation-writer.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);

export const proposeEmailInMemberChat = async ({
  workspaceMemberId,
  emailArguments,
}: {
  workspaceMemberId: string;
  emailArguments: Record<string, unknown>;
}): Promise<{ threadId: string; toolCallId: string }> => {
  const threadId = randomUUID();
  const assistantMessageId = randomUUID();
  const toolCallId = `propose-${randomUUID()}`;
  const proposalInput = {
    toolName: 'send_email',
    arguments: emailArguments,
    summary: 'Email the customer',
  };
  const proposalResolution = resolveEmailToolCallProposal(proposalInput);

  if ('error' in proposalResolution) {
    throw new Error(proposalResolution.error);
  }

  await getAppProviderByClassName<InboxThreadService>(
    'InboxThreadService',
  ).createThread({
    workspaceId: SEED_APPLE_WORKSPACE_ID,
    workspaceMemberId,
    id: threadId,
    title: 'Email to approve',
  });

  const { turnId } = await getAppProviderByClassName<InboxService>(
    'InboxService',
  ).addMessage({
    workspaceId: SEED_APPLE_WORKSPACE_ID,
    threadId,
    workspaceMemberId,
    uiMessage: {
      role: InboxMessageRole.USER,
      parts: [{ type: 'text', text: 'Email the customer' }],
    },
  });

  await global.testDataSource.query(
    `UPDATE "${SCHEMA}"."agentTurn" SET "createdByWorkspaceMemberId" = $2 WHERE id = $1`,
    [turnId, workspaceMemberId],
  );

  await getAppProviderByClassName<AgentConversationWriterService>(
    'AgentConversationWriterService',
  ).upsertAssistantMessage({
    agentId: null,
    id: assistantMessageId,
    threadId,
    turnId,
    workspaceId: SEED_APPLE_WORKSPACE_ID,
    parts: [
      {
        type: 'tool-propose_tool_call',
        toolCallId,
        state: 'output-available',
        input: proposalInput,
        output: buildProposeToolCallPendingOutput(proposalResolution.proposal),
      },
    ],
  });

  await global.testDataSource.query(
    `UPDATE "${SCHEMA}"."inboxThread" SET "pendingQuestionMessageId" = $2 WHERE id = $1`,
    [threadId, assistantMessageId],
  );

  return { threadId, toolCallId };
};

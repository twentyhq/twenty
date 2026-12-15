import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { PAUSING_TOOLS } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/constants/pausing-tools.constant';
import { type PausingToolCall } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/types/pausing-tool-call.type';
import { buildToolCallStatusCondition } from 'src/engine/metadata-modules/ai/ai-history/utils/build-tool-call-status-condition.util';
import { readToolCallStatus } from 'src/engine/metadata-modules/ai/ai-history/utils/read-tool-call-status.util';
import { type AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { type AgentMessagePartWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-message-part.workspace-entity';

type OpenToolCallStatus = 'pending' | 'queued' | 'running';

const buildClosedToolOutput = ({
  pausingToolCall,
  status,
}: {
  pausingToolCall: PausingToolCall;
  status: OpenToolCallStatus;
}): Record<string, unknown> | undefined => {
  if (status === 'pending') {
    return pausingToolCall.toSkippedToolResult();
  }

  if (status === 'queued') {
    return pausingToolCall.queue?.toCancelledQueuedToolResult();
  }

  return pausingToolCall.toInterruptedToolResult?.();
};

// a pending call is skipped, and one still running had its outcome lost, so it closes as interrupted
export const closeOpenToolParts = async ({
  messagePartRepository,
  messageId,
  workspaceId,
}: {
  messagePartRepository: Pick<
    AgentHistoryRepository<AgentMessagePartWorkspaceEntity>,
    'find' | 'update'
  >;
  messageId: string;
  workspaceId: string;
}): Promise<void> => {
  const parts = await messagePartRepository.find(workspaceId, {
    where: { messageId },
    select: ['id', 'toolName', 'toolInput', 'toolOutput'],
  });

  for (const part of parts) {
    const pausingTool = isDefined(part.toolName)
      ? PAUSING_TOOLS.get(part.toolName)
      : undefined;

    if (!isDefined(pausingTool)) {
      continue;
    }

    const status = readToolCallStatus(part.toolOutput);

    if (
      !isPlainObject(part.toolOutput) ||
      (status !== 'pending' && status !== 'queued' && status !== 'running')
    ) {
      continue;
    }

    const pausingToolCall = pausingTool.parseCall(
      part.toolInput,
      part.toolOutput,
    );
    const closedToolOutput = isDefined(pausingToolCall)
      ? buildClosedToolOutput({ pausingToolCall, status })
      : undefined;

    if (!isDefined(closedToolOutput)) {
      continue;
    }

    // written only while the call is as it was read, so an answer recorded meanwhile is kept, and
    // the rest of the output, such as the workflow step that posted the call, stays readable
    await messagePartRepository.update(
      workspaceId,
      { id: part.id, toolOutput: buildToolCallStatusCondition(status) },
      { toolOutput: { ...part.toolOutput, ...closedToolOutput } },
    );
  }
};

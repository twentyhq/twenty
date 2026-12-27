import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { toDisplayCredits } from 'src/engine/core-modules/usage/utils/to-display-credits.util';
import { type AgentRunDTO } from 'src/engine/metadata-modules/ai/ai-agent-runs/dtos/agent-run.dto';
import { InboxMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/inbox-message-role.enum';
import { type AgentTurnWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-turn.workspace-entity';

type AgentRunMessagePart = {
  orderIndex: number;
  type: string;
  textContent: string | null;
  toolName: string | null;
};

type AgentRunMessage = {
  role: string;
  agentId: string | null;
  createdAt: string | Date;
  parts?: AgentRunMessagePart[] | null;
};

export type AgentRunSourceTurn = Pick<
  AgentTurnWorkspaceEntity,
  | 'id'
  | 'threadId'
  | 'status'
  | 'error'
  | 'createdAt'
  | 'startedAt'
  | 'endedAt'
  | 'modelId'
  | 'inputTokens'
  | 'outputTokens'
  | 'inputCredits'
  | 'outputCredits'
  | 'createdBy'
> & {
  thread?: { title: string | null } | null;
  messages?: AgentRunMessage[] | null;
};

const sortParts = (parts: AgentRunMessagePart[] | null | undefined) =>
  [...(parts ?? [])].sort((left, right) => left.orderIndex - right.orderIndex);

const joinText = (messages: AgentRunMessage[]): string | null => {
  const text = messages
    .flatMap((message) => sortParts(message.parts))
    .filter(
      (part) => part.type === 'text' && isNonEmptyString(part.textContent),
    )
    .map((part) => part.textContent)
    .join('\n\n')
    .trim();

  return isNonEmptyString(text) ? text : null;
};

const toDate = (value: string | null): Date | null =>
  isDefined(value) ? new Date(value) : null;

// usage is empty on turns recorded before it was counted
const sumCounted = (values: (number | string | null)[]): number | null => {
  const countedValues = values.filter(isDefined);

  return countedValues.length > 0
    ? countedValues.reduce<number>((sum, value) => sum + Number(value), 0)
    : null;
};

// A run that paused has one turn per stretch of work: the first, then one per continuation
export const mapAgentTurnsToAgentRun = (
  turns: [AgentRunSourceTurn, ...AgentRunSourceTurn[]],
): Omit<AgentRunDTO, 'canReadThread'> => {
  const [firstTurn] = turns;
  const lastTurn = turns[turns.length - 1];
  // the ORM returns timestamps as dates although the entity types them as strings
  const messages = turns
    .flatMap((turn) => turn.messages ?? [])
    .sort(
      (left, right) =>
        new Date(left.createdAt).getTime() -
        new Date(right.createdAt).getTime(),
    );
  // replies a caller hands over are input too; only messages the agent wrote carry its id
  const inboxMessages = messages.filter(
    (message) =>
      message.role === InboxMessageRole.ASSISTANT && isDefined(message.agentId),
  );
  const inputMessages = messages.filter(
    (message) => !isDefined(message.agentId),
  );
  const lastInboxMessage = inboxMessages[inboxMessages.length - 1];
  const modelIds = turns.map((turn) => turn.modelId).filter(isNonEmptyString);
  const internalCredits = sumCounted(
    turns.flatMap((turn) => [turn.inputCredits, turn.outputCredits]),
  );

  return {
    id: firstTurn.id,
    threadId: firstTurn.threadId,
    threadTitle: firstTurn.thread?.title ?? null,
    status: lastTurn.status,
    errorMessage: lastTurn.error?.message ?? null,
    createdAt: new Date(firstTurn.createdAt),
    startedAt: toDate(firstTurn.startedAt),
    endedAt: toDate(lastTurn.endedAt),
    modelId: modelIds[modelIds.length - 1] ?? null,
    inputTokens: sumCounted(turns.map((turn) => turn.inputTokens)),
    outputTokens: sumCounted(turns.map((turn) => turn.outputTokens)),
    credits: isDefined(internalCredits)
      ? toDisplayCredits(internalCredits)
      : null,
    creatorSource: firstTurn.createdBy.source,
    creatorName: firstTurn.createdBy.name,
    input: joinText(inputMessages),
    reply: isDefined(lastInboxMessage) ? joinText([lastInboxMessage]) : null,
    toolNames: [
      ...new Set(
        inboxMessages
          .flatMap((message) => sortParts(message.parts))
          .map((part) => part.toolName)
          .filter(isNonEmptyString),
      ),
    ],
  };
};

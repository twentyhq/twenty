import { isArray, isNull, isString } from '@sniptt/guards';
import { type ObjectLiteral } from 'typeorm';

import { throwInboxThreadNotFound } from 'src/engine/metadata-modules/ai/ai-chat/utils/throw-inbox-thread-not-found.util';
import { type AgentHistoryObjectName } from 'src/engine/metadata-modules/ai/ai-history/types/agent-history-object-name.type';

export const validateAgentHistoryConversationRecordsOrThrow = ({
  name,
  values,
  threadId,
  writtenMessageIds,
}: {
  name: AgentHistoryObjectName;
  values: ObjectLiteral | ObjectLiteral[];
  threadId: string | null;
  writtenMessageIds: ReadonlySet<string>;
}): void => {
  const records = isArray(values) ? values : [values];

  const normalizedThreadId = threadId?.toLowerCase() ?? null;

  for (const record of records) {
    if (name === 'inboxMessagePart') {
      if (
        !isString(record.messageId) ||
        !writtenMessageIds.has(record.messageId.toLowerCase())
      ) {
        return throwInboxThreadNotFound();
      }
      continue;
    }

    const recordThreadId = name === 'inboxThread' ? record.id : record.threadId;

    const normalizedRecordThreadId = isString(recordThreadId)
      ? recordThreadId.toLowerCase()
      : recordThreadId;

    const isUnscopedRecord = isNull(threadId) && name !== 'agentTurn';

    if (normalizedRecordThreadId !== normalizedThreadId || isUnscopedRecord) {
      return throwInboxThreadNotFound();
    }
  }
};

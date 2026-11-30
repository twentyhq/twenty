import { AGENT_CHAT_CHANNEL_THREAD_PREDICATES } from 'src/engine/metadata-modules/ai/ai-chat/constants/agent-chat-channel-thread-predicates.constant';

export const buildAgentChatDirectMessageUnreadCountsQuery = ({
  readableDirectMessagesQuery,
  participantTable,
  messageTable,
}: {
  readableDirectMessagesQuery: string;
  participantTable: string;
  messageTable: string;
}) =>
  `SELECT thread.id AS "threadId", COUNT(*)::int AS "unreadMessageCount"
   FROM (${readableDirectMessagesQuery}) thread
   JOIN ${participantTable} participant
     ON participant."threadId" = thread.id AND participant."workspaceMemberId" = :unreadWorkspaceMemberId
   JOIN ${messageTable} message
     ON message."threadId" = thread.id
     AND message."deletedAt" IS NULL
     AND message.role <> :systemMessageRole
     AND message."senderWorkspaceMemberId" IS DISTINCT FROM :unreadWorkspaceMemberId
     AND message."createdAt" > COALESCE(
       participant."lastReadAt",
       (SELECT max(own_message."createdAt") FROM ${messageTable} own_message
        WHERE own_message."threadId" = thread.id
          AND own_message."deletedAt" IS NULL
          AND own_message."senderWorkspaceMemberId" = :unreadWorkspaceMemberId),
       '-infinity'::timestamptz
     )
   WHERE ${AGENT_CHAT_CHANNEL_THREAD_PREDICATES.IS_UNREAD}
   GROUP BY thread.id`;

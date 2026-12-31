type BackfillChatMembersTables = {
  thread: string;
  participant: string;
};

// Participants do not say why they exist, so only rows that prove more than a view count:
// - the chat mentioned the member or is assigned to them
// - the 2.72 move to access rules inserted the row for a share, which it
//   archived with its own transaction time
// - the row predates that move in a chat outside channels, where the move
//   deleted the rows of members the chat was not shared with
export const buildBackfillChatMembersQuery = ({
  thread,
  participant,
}: BackfillChatMembersTables): string => `
  WITH moved_at AS (
    SELECT DISTINCT "createdAt" FROM ${participant}
    WHERE "archivedAt" = "createdAt" AND NOT "isSubscribed"
  ), missing_member AS (
    SELECT participant."threadId",
      array_agg(participant."workspaceMemberId"::text ORDER BY participant."createdAt", participant.id) AS ids
    FROM ${participant} participant
    JOIN ${thread} thread ON thread.id = participant."threadId"
    WHERE participant."deletedAt" IS NULL
      AND participant."workspaceMemberId" IS NOT NULL
      AND participant."workspaceMemberId" IS DISTINCT FROM thread."workspaceMemberId"
      AND participant."workspaceMemberId" IS DISTINCT FROM thread."directMessageFirstWorkspaceMemberId"
      AND participant."workspaceMemberId" IS DISTINCT FROM thread."directMessageSecondWorkspaceMemberId"
      AND NOT participant."workspaceMemberId"::text = ANY(COALESCE(thread."writerWorkspaceMemberIds", '{}'))
      AND (
        participant."lastMentionedAt" IS NOT NULL
        OR participant."workspaceMemberId" = thread."assigneeId"
        OR participant."createdAt" IN (SELECT "createdAt" FROM moved_at)
        OR (thread."channelId" IS NULL AND participant."createdAt" < $1::timestamptz)
      )
    GROUP BY participant."threadId"
  )
  UPDATE ${thread} thread
  SET "writerWorkspaceMemberIds" = COALESCE(thread."writerWorkspaceMemberIds", '{}') || missing_member.ids
  FROM missing_member
  WHERE thread.id = missing_member."threadId"`;

const APPLE_WORKSPACE_SCHEMA_NAME = 'workspace_1wgvd1injqtife6y4rvfbu3h5';

export type ApplicationInboxMessage = {
  threadId: string;
  text: string;
  recipientWorkspaceMemberIds: string[];
};

export const findApplicationInboxMessages = async (
  applicationId: string,
): Promise<ApplicationInboxMessage[]> =>
  globalThis.testDataSource.query(
    `SELECT message."threadId",
       part."textContent" AS "text",
       ARRAY(
         SELECT participant."workspaceMemberId"
         FROM "${APPLE_WORKSPACE_SCHEMA_NAME}"."inboxThreadParticipant" participant
         WHERE participant."threadId" = message."threadId"
       ) AS "recipientWorkspaceMemberIds"
     FROM "${APPLE_WORKSPACE_SCHEMA_NAME}"."inboxMessage" message
     JOIN "${APPLE_WORKSPACE_SCHEMA_NAME}"."inboxMessagePart" part ON part."messageId" = message.id
     WHERE message."senderApplicationId" = $1 AND part."textContent" IS NOT NULL
     ORDER BY message."createdAt"`,
    [applicationId],
  );

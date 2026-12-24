const APPLE_WORKSPACE_SCHEMA_NAME = 'workspace_1wgvd1injqtife6y4rvfbu3h5';

export type ApplicationInboxApprovalCard = {
  threadId: string;
  toolCallId: string;
  toolOutput: { result: Record<string, unknown> };
};

export const findApplicationInboxApprovalCards = async (
  applicationId: string,
): Promise<ApplicationInboxApprovalCard[]> =>
  globalThis.testDataSource.query(
    `SELECT message."threadId", part."toolCallId", part."toolOutput"
     FROM "${APPLE_WORKSPACE_SCHEMA_NAME}"."inboxMessage" message
     JOIN "${APPLE_WORKSPACE_SCHEMA_NAME}"."inboxMessagePart" part ON part."messageId" = message.id
     WHERE message."senderApplicationId" = $1 AND part."toolName" = 'propose_tool_call'
     ORDER BY message."createdAt"`,
    [applicationId],
  );

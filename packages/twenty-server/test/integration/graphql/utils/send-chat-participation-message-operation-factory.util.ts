import { randomUUID } from 'node:crypto';

import gql from 'graphql-tag';
import { TEST_AI_MODEL_ID } from 'test/integration/constants/test-ai-model-ids.constants';

import { type AiChatFileAttachment } from 'src/engine/metadata-modules/ai/ai-chat/types/ai-chat-file-attachment.type';

export const sendChatParticipationMessageOperationFactory = ({
  threadId,
  messageId = randomUUID(),
  text = 'Can you help with this task?',
  modelId = TEST_AI_MODEL_ID,
  shouldAssistantReply = true,
  isAssistantParticipant,
  isAssistantMentioned = false,
  mentionedWorkspaceMemberIds = [],
  recipientWorkspaceMemberIds = [],
  channelId,
  attachments,
  quotedMessageId,
}: {
  threadId: string;
  messageId?: string;
  text?: string;
  modelId?: string;
  shouldAssistantReply?: boolean;
  isAssistantParticipant?: boolean;
  isAssistantMentioned?: boolean | null;
  mentionedWorkspaceMemberIds?: string[];
  recipientWorkspaceMemberIds?: string[];
  channelId?: string | null;
  attachments?: AiChatFileAttachment[];
  quotedMessageId?: string;
}) => ({
  query: gql`
    mutation SendParticipationMessage(
      $threadId: UUID!
      $messageId: UUID!
      $text: String!
      $modelId: String
      $shouldAssistantReply: Boolean
      $isAssistantParticipant: Boolean
      $isAssistantMentioned: Boolean
      $mentionedWorkspaceMemberIds: [UUID!]
      $recipientWorkspaceMemberIds: [UUID!]
      $channelId: UUID
      $attachments: [FileAttachmentInput!]
      $quotedMessageId: UUID
    ) {
      sendChatMessage(
        threadId: $threadId
        messageId: $messageId
        text: $text
        modelId: $modelId
        shouldAssistantReply: $shouldAssistantReply
        isAssistantParticipant: $isAssistantParticipant
        isAssistantMentioned: $isAssistantMentioned
        mentionedWorkspaceMemberIds: $mentionedWorkspaceMemberIds
        recipientWorkspaceMemberIds: $recipientWorkspaceMemberIds
        channelId: $channelId
        fileAttachments: $attachments
        quotedMessageId: $quotedMessageId
      ) {
        messageId
        queued
        streamId
        mentionedParticipantWorkspaceMemberIds
        recipientParticipantWorkspaceMemberIds
      }
    }
  `,
  variables: {
    threadId,
    messageId,
    text,
    modelId,
    shouldAssistantReply,
    isAssistantParticipant,
    isAssistantMentioned,
    mentionedWorkspaceMemberIds,
    recipientWorkspaceMemberIds,
    channelId,
    attachments,
    quotedMessageId,
  },
});

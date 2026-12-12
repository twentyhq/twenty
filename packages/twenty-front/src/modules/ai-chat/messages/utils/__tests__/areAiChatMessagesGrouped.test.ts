import {
  ASK_QUESTION_TOOL_NAME,
  type ExtendedUIMessage,
  type ExtendedUIMessagePart,
} from 'twenty-shared/ai';

import { areAiChatMessagesGrouped } from '@/ai-chat/messages/utils/areAiChatMessagesGrouped';

type GroupableMessage = Pick<ExtendedUIMessage, 'role' | 'metadata' | 'parts'>;

const ANSWERED_QUESTION_PART: ExtendedUIMessagePart = {
  type: `tool-${ASK_QUESTION_TOOL_NAME}`,
  toolCallId: 'question-call',
  state: 'output-available',
  input: {},
  output: { result: { status: 'answered' } },
};

const buildMessage = ({
  role = 'user',
  senderWorkspaceMemberId = 'member',
  createdAt = '2026-11-20T10:00:00.000Z',
}: {
  role?: ExtendedUIMessage['role'];
  senderWorkspaceMemberId?: string;
  createdAt?: string;
}): GroupableMessage => ({
  role,
  parts: [],
  metadata: { senderWorkspaceMemberId, createdAt },
});

const buildReply = ({
  metadata,
  hasPaused = false,
}: {
  metadata: ExtendedUIMessage['metadata'];
  hasPaused?: boolean;
}): GroupableMessage => ({
  role: 'assistant',
  parts: hasPaused ? [ANSWERED_QUESTION_PART] : [],
  metadata,
});

describe('areAiChatMessagesGrouped', () => {
  it.each([
    {
      description: 'groups messages a member sends in a row',
      message: buildMessage({ createdAt: '2026-11-20T10:04:00.000Z' }),
      expected: true,
    },
    {
      description: 'splits messages from different members',
      message: buildMessage({ senderWorkspaceMemberId: 'other-member' }),
      expected: false,
    },
    {
      description: 'keeps grouping messages sent hours apart',
      message: buildMessage({ createdAt: '2026-11-20T13:00:00.000Z' }),
      expected: true,
    },
    {
      description: 'splits an assistant reply from a member message',
      message: buildMessage({ role: 'assistant' }),
      expected: false,
    },
  ])('$description', ({ message, expected }) => {
    expect(
      areAiChatMessagesGrouped({ previousMessage: buildMessage({}), message }),
    ).toBe(expected);
  });

  it.each<{
    description: string;
    previousMessage: GroupableMessage;
    message: GroupableMessage;
    expected: boolean;
  }>([
    {
      description: 'continues a reply that paused for the member',
      previousMessage: buildReply({
        metadata: { agentId: 'agent' },
        hasPaused: true,
      }),
      message: buildReply({ metadata: { agentId: 'agent' } }),
      expected: true,
    },
    {
      description: 'splits two posts in a row when the first did not pause',
      previousMessage: buildReply({
        metadata: { senderApplicationId: 'application' },
      }),
      message: buildReply({
        metadata: { senderApplicationId: 'application' },
      }),
      expected: false,
    },
    {
      description: 'splits a reply from another agent after a pause',
      previousMessage: buildReply({
        metadata: { agentId: 'agent' },
        hasPaused: true,
      }),
      message: buildReply({ metadata: { agentId: 'other-agent' } }),
      expected: false,
    },
    {
      description:
        'splits a post without sender from a paused built-in assistant reply',
      previousMessage: buildReply({
        metadata: { isBuiltInAssistant: true },
        hasPaused: true,
      }),
      message: buildReply({ metadata: {} }),
      expected: false,
    },
  ])('$description', ({ previousMessage, message, expected }) => {
    expect(areAiChatMessagesGrouped({ previousMessage, message })).toBe(
      expected,
    );
  });
});

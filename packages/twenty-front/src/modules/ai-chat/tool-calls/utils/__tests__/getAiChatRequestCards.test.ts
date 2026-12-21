import { type ToolUIPart } from 'ai';
import { ASK_QUESTION_TOOL_NAME } from 'twenty-shared/ai';

import { type AiChatMessageToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatMessageToolCallRequest';
import { getAiChatRequestCards } from '@/ai-chat/tool-calls/utils/getAiChatRequestCards';

type RequestIds = {
  toolCallId: string;
  messageId?: string;
};

const QUESTION = {
  header: 'Plan',
  question: 'Which plan?',
  options: [{ label: 'Pro' }, { label: 'Team' }],
};

const answeredPart = ({
  toolCallId,
  toolName,
}: {
  toolCallId: string;
  toolName: string;
}): ToolUIPart => ({
  type: `tool-${toolName}`,
  toolCallId,
  state: 'output-available',
  input: {},
  output: { success: true, result: { status: 'answered' } },
});

const pendingQuestion = ({
  toolCallId,
  messageId = 'message-1',
}: RequestIds): AiChatMessageToolCallRequest => ({
  status: 'pending',
  messageId,
  toolCallId,
  pendingToolCall: { toolCallId, kind: 'question', question: QUESTION },
});

const answeredQuestion = ({
  toolCallId,
  messageId = 'message-1',
}: RequestIds): AiChatMessageToolCallRequest => ({
  status: 'answered',
  messageId,
  toolCallId,
  toolPart: answeredPart({ toolCallId, toolName: ASK_QUESTION_TOOL_NAME }),
});

const pendingApproval = ({
  toolCallId,
  messageId = 'message-1',
}: RequestIds): AiChatMessageToolCallRequest => ({
  status: 'pending',
  messageId,
  toolCallId,
  pendingToolCall: {
    toolCallId,
    kind: 'toolCallApproval',
    isPostedByWorkflow: false,
    proposal: {
      toolName: 'send_email',
      toolLabel: 'Send email',
      summary: 'Follow up with Ana',
      arguments: { to: 'ana@example.com' },
      template: 'email',
    },
  },
});

const answeredApproval = ({
  toolCallId,
  messageId = 'message-1',
}: RequestIds): AiChatMessageToolCallRequest => ({
  status: 'answered',
  messageId,
  toolCallId,
  toolPart: answeredPart({ toolCallId, toolName: 'propose_tool_call' }),
});

const summarize = (requests: AiChatMessageToolCallRequest[]) =>
  getAiChatRequestCards(requests).map((card) => ({
    toolCallId: card.toolCallId,
    status: card.status,
    requestIds: card.requests.map(({ toolCallId }) => toolCallId),
  }));

describe('getAiChatRequestCards', () => {
  it('gives every approval its own card', () => {
    expect(
      summarize([
        pendingApproval({ toolCallId: 'call-1' }),
        answeredApproval({ toolCallId: 'call-2' }),
      ]),
    ).toEqual([
      { toolCallId: 'call-1', status: 'pending', requestIds: ['call-1'] },
      { toolCallId: 'call-2', status: 'answered', requestIds: ['call-2'] },
    ]);
  });

  it('groups consecutive questions of one message on the first one', () => {
    expect(
      summarize([
        pendingQuestion({ toolCallId: 'question-1' }),
        pendingQuestion({ toolCallId: 'question-2' }),
      ]),
    ).toEqual([
      {
        toolCallId: 'question-1',
        status: 'pending',
        requestIds: ['question-1', 'question-2'],
      },
    ]);
  });

  it('keeps answered questions in the group of the pending ones', () => {
    expect(
      summarize([
        answeredQuestion({ toolCallId: 'question-1' }),
        pendingQuestion({ toolCallId: 'question-2' }),
        answeredQuestion({ toolCallId: 'question-3' }),
      ]),
    ).toEqual([
      {
        toolCallId: 'question-1',
        status: 'pending',
        requestIds: ['question-1', 'question-2', 'question-3'],
      },
    ]);
  });

  it('marks a group answered once all of its questions are answered', () => {
    expect(
      summarize([
        answeredQuestion({ toolCallId: 'question-1' }),
        answeredQuestion({ toolCallId: 'question-2' }),
      ]),
    ).toEqual([
      {
        toolCallId: 'question-1',
        status: 'answered',
        requestIds: ['question-1', 'question-2'],
      },
    ]);
  });

  it('keeps questions from separate messages in separate cards', () => {
    expect(
      summarize([
        pendingQuestion({ toolCallId: 'question-1', messageId: 'message-1' }),
        pendingQuestion({ toolCallId: 'question-2', messageId: 'message-2' }),
      ]),
    ).toEqual([
      {
        toolCallId: 'question-1',
        status: 'pending',
        requestIds: ['question-1'],
      },
      {
        toolCallId: 'question-2',
        status: 'pending',
        requestIds: ['question-2'],
      },
    ]);
  });

  it('splits questions of one message around an approval', () => {
    expect(
      summarize([
        pendingQuestion({ toolCallId: 'question-1' }),
        pendingApproval({ toolCallId: 'call-1' }),
        pendingQuestion({ toolCallId: 'question-2' }),
      ]),
    ).toEqual([
      {
        toolCallId: 'question-1',
        status: 'pending',
        requestIds: ['question-1'],
      },
      { toolCallId: 'call-1', status: 'pending', requestIds: ['call-1'] },
      {
        toolCallId: 'question-2',
        status: 'pending',
        requestIds: ['question-2'],
      },
    ]);
  });
});

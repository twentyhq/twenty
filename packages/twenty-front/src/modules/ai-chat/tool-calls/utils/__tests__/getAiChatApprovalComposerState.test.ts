import { type AiChatPendingToolCall } from '@/ai-chat/tool-calls/types/AiChatPendingToolCall';
import { getAiChatApprovalComposerState } from '@/ai-chat/tool-calls/utils/getAiChatApprovalComposerState';

const pendingApproval = ({
  toolCallId,
  isPostedByWorkflow = false,
}: {
  toolCallId: string;
  isPostedByWorkflow?: boolean;
}): AiChatPendingToolCall => ({
  toolCallId,
  kind: 'toolCallApproval',
  isPostedByWorkflow,
  proposal: {
    toolName: 'send_email',
    toolLabel: 'Send email',
    summary: 'Follow up with Ana',
    arguments: { to: 'ana@example.com' },
    template: 'email',
  },
});

const pendingQuestion: AiChatPendingToolCall = {
  toolCallId: 'question-1',
  kind: 'question',
  question: {
    header: 'Plan',
    question: 'Which plan?',
    options: [{ label: 'Pro' }],
  },
};

const pendingForm: AiChatPendingToolCall = {
  toolCallId: 'form-1',
  kind: 'form',
  fields: [],
};

describe('getAiChatApprovalComposerState', () => {
  it.each([
    {
      name: 'shows the plain composer when nothing is pending',
      pendingToolCalls: [],
      expected: {
        hasPendingToolCalls: false,
        isComposerShown: true,
        hasApprovalComposer: false,
      },
    },
    {
      name: 'turns the composer into the approval composer for chat approvals',
      pendingToolCalls: [
        pendingApproval({ toolCallId: 'call-1' }),
        pendingApproval({ toolCallId: 'call-2' }),
      ],
      expected: {
        hasPendingToolCalls: true,
        isComposerShown: true,
        hasApprovalComposer: true,
      },
    },
    {
      name: 'hides the composer while a workflow waits on an approval',
      pendingToolCalls: [
        pendingApproval({ toolCallId: 'call-1' }),
        pendingApproval({ toolCallId: 'call-2', isPostedByWorkflow: true }),
      ],
      expected: {
        hasPendingToolCalls: true,
        isComposerShown: false,
        hasApprovalComposer: false,
      },
    },
    {
      name: 'hides the composer while a question is pending',
      pendingToolCalls: [
        pendingApproval({ toolCallId: 'call-1' }),
        pendingQuestion,
      ],
      expected: {
        hasPendingToolCalls: true,
        isComposerShown: false,
        hasApprovalComposer: false,
      },
    },
    {
      name: 'hides the composer while a form is pending',
      pendingToolCalls: [pendingForm],
      expected: {
        hasPendingToolCalls: true,
        isComposerShown: false,
        hasApprovalComposer: false,
      },
    },
  ])('$name', ({ pendingToolCalls, expected }) => {
    expect(getAiChatApprovalComposerState(pendingToolCalls)).toEqual(expected);
  });
});

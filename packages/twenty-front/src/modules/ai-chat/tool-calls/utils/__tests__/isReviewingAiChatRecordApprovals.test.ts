import { type AiChatToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatToolCallRequest';
import { isReviewingAiChatRecordApprovals } from '@/ai-chat/tool-calls/utils/isReviewingAiChatRecordApprovals';

const RECORD_PROPOSAL = {
  toolName: 'update_person',
  toolLabel: 'Update person',
  summary: 'Ana',
  arguments: { id: 'person-1', city: 'Paris' },
  template: 'recordUpdate' as const,
  objectNameSingular: 'person',
  recordId: 'person-1',
};

const EMAIL_PROPOSAL = {
  toolName: 'send_email',
  toolLabel: 'Send Email',
  summary: 'Your renewal',
  arguments: {},
  template: 'email' as const,
};

const pendingRecordApproval = (toolCallId: string): AiChatToolCallRequest => ({
  status: 'pending',
  toolCallId,
  pendingToolCall: {
    toolCallId,
    kind: 'toolCallApproval',
    isPostedByWorkflow: false,
    proposal: RECORD_PROPOSAL,
  },
});

const pendingForm = (toolCallId: string): AiChatToolCallRequest => ({
  status: 'pending',
  toolCallId,
  pendingToolCall: { toolCallId, kind: 'form', fields: [] },
});

const answeredApproval = (
  toolCallId: string,
  proposal: typeof RECORD_PROPOSAL | typeof EMAIL_PROPOSAL,
): AiChatToolCallRequest => ({
  status: 'answered',
  toolCallId,
  toolPart: {
    type: 'tool-propose_tool_call',
    toolCallId,
    state: 'output-available',
    input: {},
    output: { result: { status: 'queued', proposal } },
  },
});

describe('isReviewingAiChatRecordApprovals', () => {
  it.each([
    {
      name: 'reviews several open record approvals together',
      toolCallRequests: [
        pendingRecordApproval('call-1'),
        pendingRecordApproval('call-2'),
      ],
      expected: true,
    },
    {
      name: 'shows a last record approval on its own',
      toolCallRequests: [pendingRecordApproval('call-1')],
      expected: false,
    },
    {
      name: 'keeps reviewing the record approvals left once some of them are answered',
      toolCallRequests: [
        answeredApproval('call-1', RECORD_PROPOSAL),
        pendingRecordApproval('call-2'),
      ],
      expected: true,
    },
    {
      name: 'does not review once another kind of request of the batch is answered',
      toolCallRequests: [
        answeredApproval('call-1', EMAIL_PROPOSAL),
        pendingRecordApproval('call-2'),
        pendingRecordApproval('call-3'),
      ],
      expected: false,
    },
    {
      name: 'does not review when another kind of request is open',
      toolCallRequests: [
        pendingRecordApproval('call-1'),
        pendingRecordApproval('call-2'),
        pendingForm('call-3'),
      ],
      expected: false,
    },
  ])('$name', ({ toolCallRequests, expected }) => {
    expect(isReviewingAiChatRecordApprovals(toolCallRequests)).toBe(expected);
  });
});

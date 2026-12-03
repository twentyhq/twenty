import { type AiChatToolCallRequest } from '@/ai-chat/tool-calls/types/AiChatToolCallRequest';
import { isReviewingAiChatRecordApprovals } from '@/ai-chat/tool-calls/utils/isReviewingAiChatRecordApprovals';

const pendingRecordApproval = (toolCallId: string): AiChatToolCallRequest => ({
  status: 'pending',
  toolCallId,
  pendingToolCall: {
    toolCallId,
    kind: 'toolCallApproval',
    isPostedByWorkflow: false,
    proposal: {
      toolName: 'update_person',
      toolLabel: 'Update person',
      summary: 'Ana',
      arguments: { id: 'person-1', city: 'Paris' },
      template: 'recordUpdate',
      objectNameSingular: 'person',
      recordId: 'person-1',
    },
  },
});

const pendingForm = (toolCallId: string): AiChatToolCallRequest => ({
  status: 'pending',
  toolCallId,
  pendingToolCall: { toolCallId, kind: 'form', fields: [] },
});

const answeredRequest = (toolCallId: string): AiChatToolCallRequest => ({
  status: 'answered',
  toolCallId,
  toolPart: {
    type: 'tool-propose_tool_call',
    toolCallId,
    state: 'output-available',
    input: {},
    output: {},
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
      recordApprovalAnsweringToolCallIds: [],
      expected: true,
    },
    {
      name: 'shows a last record approval on its own',
      toolCallRequests: [pendingRecordApproval('call-1')],
      recordApprovalAnsweringToolCallIds: [],
      expected: false,
    },
    {
      name: 'keeps reviewing while the last record approval is being answered',
      toolCallRequests: [pendingRecordApproval('call-1')],
      recordApprovalAnsweringToolCallIds: ['call-1'],
      expected: true,
    },
    {
      name: 'keeps reviewing the record approvals left once it answered some of them',
      toolCallRequests: [
        answeredRequest('call-1'),
        pendingRecordApproval('call-2'),
        pendingRecordApproval('call-3'),
      ],
      recordApprovalAnsweringToolCallIds: ['call-1'],
      expected: true,
    },
    {
      name: 'stops reviewing once a request was answered elsewhere',
      toolCallRequests: [
        answeredRequest('call-1'),
        pendingRecordApproval('call-2'),
        pendingRecordApproval('call-3'),
      ],
      recordApprovalAnsweringToolCallIds: [],
      expected: false,
    },
    {
      name: 'does not review when another kind of request is open',
      toolCallRequests: [
        pendingRecordApproval('call-1'),
        pendingRecordApproval('call-2'),
        pendingForm('call-3'),
      ],
      recordApprovalAnsweringToolCallIds: [],
      expected: false,
    },
  ])(
    '$name',
    ({ toolCallRequests, recordApprovalAnsweringToolCallIds, expected }) => {
      expect(
        isReviewingAiChatRecordApprovals({
          toolCallRequests,
          recordApprovalAnsweringToolCallIds,
        }),
      ).toBe(expected);
    },
  );
});

import { type AiChatPendingToolCall } from '@/ai-chat/tool-calls/types/AiChatPendingToolCall';
import { isReviewingAiChatRecordApprovals } from '@/ai-chat/tool-calls/utils/isReviewingAiChatRecordApprovals';

const pendingRecordApproval = (toolCallId: string): AiChatPendingToolCall => ({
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
});

const pendingForm = (toolCallId: string): AiChatPendingToolCall => ({
  toolCallId,
  kind: 'form',
  fields: [],
});

describe('isReviewingAiChatRecordApprovals', () => {
  it.each([
    {
      name: 'reviews several open record approvals together',
      pendingToolCalls: [
        pendingRecordApproval('call-1'),
        pendingRecordApproval('call-2'),
      ],
      recordApprovalAnsweringToolCallIds: [],
      expected: true,
    },
    {
      name: 'shows a last record approval on its own',
      pendingToolCalls: [pendingRecordApproval('call-1')],
      recordApprovalAnsweringToolCallIds: [],
      expected: false,
    },
    {
      name: 'keeps reviewing while the last record approval is being answered',
      pendingToolCalls: [pendingRecordApproval('call-1')],
      recordApprovalAnsweringToolCallIds: ['call-1'],
      expected: true,
    },
    {
      name: 'does not review when another kind of request is open',
      pendingToolCalls: [
        pendingRecordApproval('call-1'),
        pendingRecordApproval('call-2'),
        pendingForm('call-3'),
      ],
      recordApprovalAnsweringToolCallIds: [],
      expected: false,
    },
  ])(
    '$name',
    ({ pendingToolCalls, recordApprovalAnsweringToolCallIds, expected }) => {
      expect(
        isReviewingAiChatRecordApprovals({
          pendingToolCalls,
          recordApprovalAnsweringToolCallIds,
        }),
      ).toBe(expected);
    },
  );
});

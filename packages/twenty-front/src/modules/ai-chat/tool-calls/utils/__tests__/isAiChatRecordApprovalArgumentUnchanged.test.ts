import { type AiChatPendingRecordApproval } from '@/ai-chat/tool-calls/types/AiChatPendingRecordApproval';
import { isAiChatRecordApprovalArgumentUnchanged } from '@/ai-chat/tool-calls/utils/isAiChatRecordApprovalArgumentUnchanged';

const buildUpdateProposal = ({
  proposedArguments,
  currentValues,
}: {
  proposedArguments: Record<string, unknown>;
  currentValues?: Record<string, unknown>;
}): AiChatPendingRecordApproval['proposal'] => ({
  toolName: 'update_company',
  toolLabel: 'Update company',
  summary: 'Update the company',
  template: 'recordUpdate',
  objectNameSingular: 'company',
  recordId: 'company-id',
  arguments: proposedArguments,
  currentValues,
});

describe('isAiChatRecordApprovalArgumentUnchanged', () => {
  it('is true when the proposed value equals the current value', () => {
    expect(
      isAiChatRecordApprovalArgumentUnchanged({
        proposal: buildUpdateProposal({
          proposedArguments: { address: { addressCity: 'Paris' } },
          currentValues: { address: { addressCity: 'Paris' } },
        }),
        argumentName: 'address',
      }),
    ).toBe(true);
  });

  it('is false when the proposed value differs', () => {
    expect(
      isAiChatRecordApprovalArgumentUnchanged({
        proposal: buildUpdateProposal({
          proposedArguments: { employees: 20 },
          currentValues: { employees: 10 },
        }),
        argumentName: 'employees',
      }),
    ).toBe(false);
  });

  it('is false when the current value is unknown', () => {
    expect(
      isAiChatRecordApprovalArgumentUnchanged({
        proposal: buildUpdateProposal({
          proposedArguments: { employees: 20 },
        }),
        argumentName: 'employees',
      }),
    ).toBe(false);
  });
});

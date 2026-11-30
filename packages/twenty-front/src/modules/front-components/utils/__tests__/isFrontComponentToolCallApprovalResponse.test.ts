import { isFrontComponentToolCallApprovalResponse } from '@/front-components/utils/isFrontComponentToolCallApprovalResponse';

describe('isFrontComponentToolCallApprovalResponse', () => {
  it('accepts a rejection and an approval with or without arguments', () => {
    expect(
      isFrontComponentToolCallApprovalResponse({ decision: 'reject' }),
    ).toBe(true);
    expect(
      isFrontComponentToolCallApprovalResponse({ decision: 'approve' }),
    ).toBe(true);
    expect(
      isFrontComponentToolCallApprovalResponse({
        decision: 'approve',
        arguments: { decision: 'DECLINE' },
      }),
    ).toBe(true);
  });

  it('refuses anything else the worker could send', () => {
    expect(isFrontComponentToolCallApprovalResponse(null)).toBe(false);
    expect(isFrontComponentToolCallApprovalResponse('approve')).toBe(false);
    expect(
      isFrontComponentToolCallApprovalResponse({ decision: 'maybe' }),
    ).toBe(false);
    expect(
      isFrontComponentToolCallApprovalResponse({
        decision: 'approve',
        arguments: ['DECLINE'],
      }),
    ).toBe(false);
  });
});

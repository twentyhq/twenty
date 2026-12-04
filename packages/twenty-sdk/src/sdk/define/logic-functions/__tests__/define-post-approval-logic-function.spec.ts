import { definePostApprovalLogicFunction } from '@/sdk/define/logic-functions/define-post-approval-logic-function';
import { type PostApprovalPayload } from '@/sdk/define/logic-functions/post-approval-payload-type';

const mockHandler = async (payload: PostApprovalPayload) => ({
  approvedVersion: payload.approvedVersion,
});

describe('definePostApprovalLogicFunction', () => {
  const validConfig = {
    universalIdentifier: '5c0e9f63-58a1-4a64-9d0e-6f2b8a3c1d47',
    name: 'Backfill With Approved Access',
    handler: mockHandler,
  };

  it('should return the config when valid', () => {
    const result = definePostApprovalLogicFunction(validConfig);

    expect(result.success).toBe(true);
    expect(result.config).toEqual(validConfig);
  });

  it('should return error when universalIdentifier is missing', () => {
    const result = definePostApprovalLogicFunction({
      name: 'Backfill With Approved Access',
      handler: mockHandler,
    } as any);

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Post approval logic function must have a universalIdentifier',
    );
  });

  it('should return error when handler is missing', () => {
    const result = definePostApprovalLogicFunction({
      universalIdentifier: '5c0e9f63-58a1-4a64-9d0e-6f2b8a3c1d47',
      name: 'Backfill With Approved Access',
    } as any);

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Post approval logic function must have a handler',
    );
  });

  it('should return error when handler is not a function', () => {
    const result = definePostApprovalLogicFunction({
      universalIdentifier: '5c0e9f63-58a1-4a64-9d0e-6f2b8a3c1d47',
      name: 'Backfill With Approved Access',
      handler: 'not-a-function',
    } as any);

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Post approval logic function handler must be a function',
    );
  });
});

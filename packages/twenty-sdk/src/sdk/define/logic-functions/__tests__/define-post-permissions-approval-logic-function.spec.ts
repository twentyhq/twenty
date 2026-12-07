import { definePostPermissionsApprovalLogicFunction } from '@/sdk/define/logic-functions/define-post-permissions-approval-logic-function';
import { type PostPermissionsApprovalPayload } from '@/sdk/define/logic-functions/post-permissions-approval-payload-type';

const mockHandler = async (payload: PostPermissionsApprovalPayload) => ({
  approvedVersion: payload.approvedVersion,
});

describe('definePostPermissionsApprovalLogicFunction', () => {
  const validConfig = {
    universalIdentifier: '5c0e9f63-58a1-4a64-9d0e-6f2b8a3c1d47',
    name: 'Backfill With Approved Access',
    handler: mockHandler,
  };

  it('should return the config when valid', () => {
    const result = definePostPermissionsApprovalLogicFunction(validConfig);

    expect(result.success).toBe(true);
    expect(result.config).toEqual(validConfig);
  });

  it('should return error when universalIdentifier is missing', () => {
    const result = definePostPermissionsApprovalLogicFunction({
      name: 'Backfill With Approved Access',
      handler: mockHandler,
    } as any);

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Post permissions approval logic function must have a universalIdentifier',
    );
  });

  it('should return error when handler is missing', () => {
    const result = definePostPermissionsApprovalLogicFunction({
      universalIdentifier: '5c0e9f63-58a1-4a64-9d0e-6f2b8a3c1d47',
      name: 'Backfill With Approved Access',
    } as any);

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Post permissions approval logic function must have a handler',
    );
  });

  it('should return error when handler is not a function', () => {
    const result = definePostPermissionsApprovalLogicFunction({
      universalIdentifier: '5c0e9f63-58a1-4a64-9d0e-6f2b8a3c1d47',
      name: 'Backfill With Approved Access',
      handler: 'not-a-function',
    } as any);

    expect(result.success).toBe(false);
    expect(result.errors).toContain(
      'Post permissions approval logic function handler must be a function',
    );
  });
});

import { describe, expect, it, vi } from 'vitest';

const { enqueueJobsMock } = vi.hoisted(() => ({ enqueueJobsMock: vi.fn() }));

vi.mock('twenty-sdk/logic-function', () => ({ enqueueJobs: enqueueJobsMock }));

import { BACKFILL_POST_INSTALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

import triggerBackfill from '../trigger-backfill';

describe('trigger-last-contact-backfill', () => {
  it('should be exposed as a tool', () => {
    expect(triggerBackfill.success).toBe(true);
    expect(triggerBackfill.config.toolTriggerSettings).toBeDefined();
  });

  it('should enqueue a full backfill under the same job id as the settings button', async () => {
    await triggerBackfill.config.handler(
      {},
      {
        retryCount: 0,
        maxRetries: 0,
        workspaceId: 'workspace-id',
        userWorkspaceId: null,
        workspaceMemberId: null,
      },
    );

    expect(enqueueJobsMock).toHaveBeenCalledWith({
      logicFunctionUniversalIdentifier:
        BACKFILL_POST_INSTALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      jobs: [{ payload: {}, jobId: 'last-contact-backfill' }],
    });
  });
});

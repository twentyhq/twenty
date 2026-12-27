import { describe, expect, it, vi } from 'vitest';

const { kvSetMock } = vi.hoisted(() => ({ kvSetMock: vi.fn() }));

vi.mock('twenty-sdk/logic-function', () => ({ kv: { set: kvSetMock } }));

import { VIEW_FIELDS_SUGGESTION_DISMISSED_KEY } from 'src/constants/view-fields-suggestion';

import dismissViewFieldsSuggestion from '../dismiss-view-fields-suggestion';

describe('dismiss-view-fields-suggestion', () => {
  it('should not be exposed as a tool', () => {
    expect(dismissViewFieldsSuggestion.success).toBe(true);
    expect(
      dismissViewFieldsSuggestion.config.toolTriggerSettings,
    ).toBeUndefined();
  });

  it('should store the dismissal the health check reads', async () => {
    await dismissViewFieldsSuggestion.config.handler(
      {},
      {
        retryCount: 0,
        maxRetries: 0,
        workspaceId: 'workspace-id',
        userWorkspaceId: null,
        workspaceMemberId: null,
      },
    );

    expect(kvSetMock).toHaveBeenCalledWith(
      VIEW_FIELDS_SUGGESTION_DISMISSED_KEY,
      { isDismissed: true },
    );
  });
});

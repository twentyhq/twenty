import { beforeEach, describe, expect, it, vi } from 'vitest';

const { kvGetMock } = vi.hoisted(() => ({ kvGetMock: vi.fn() }));

vi.mock('twenty-sdk/logic-function', () => ({ kv: { get: kvGetMock } }));

import { VIEW_FIELDS_SUGGESTION_DISMISSED_KEY } from 'src/constants/view-fields-suggestion';

import getViewFieldsSuggestionDismissal from '../get-view-fields-suggestion-dismissal';

const runHandler = () =>
  getViewFieldsSuggestionDismissal.config.handler(
    {},
    {
      retryCount: 0,
      maxRetries: 0,
      workspaceId: 'workspace-id',
      userWorkspaceId: null,
      workspaceMemberId: null,
    },
  );

describe('get-view-fields-suggestion-dismissal', () => {
  beforeEach(() => {
    kvGetMock.mockReset();
  });

  it('should be exposed as an authenticated GET route', () => {
    expect(getViewFieldsSuggestionDismissal.success).toBe(true);
    expect(
      getViewFieldsSuggestionDismissal.config.httpRouteTriggerSettings,
    ).toMatchObject({ httpMethod: 'GET', isAuthRequired: true });
  });

  it('should report the stored dismissal', async () => {
    kvGetMock.mockResolvedValue({ isDismissed: true });

    await expect(runHandler()).resolves.toEqual({ isDismissed: true });
    expect(kvGetMock).toHaveBeenCalledWith(
      VIEW_FIELDS_SUGGESTION_DISMISSED_KEY,
    );
  });

  it('should report not dismissed when nothing is stored', async () => {
    kvGetMock.mockResolvedValue(null);

    await expect(runHandler()).resolves.toEqual({ isDismissed: false });
  });
});

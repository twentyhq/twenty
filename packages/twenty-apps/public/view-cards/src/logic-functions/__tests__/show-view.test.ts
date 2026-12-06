import { describe, expect, it } from 'vitest';

import { showViewHandler } from 'src/logic-functions/show-view';

describe('showViewHandler', () => {
  it('refuses a run with nobody behind it, which would read with the app role', async () => {
    await expect(
      showViewHandler({ viewId: 'view-id' }, { userWorkspaceId: null }),
    ).rejects.toThrow('show-view must be called by a signed-in member');
  });
});

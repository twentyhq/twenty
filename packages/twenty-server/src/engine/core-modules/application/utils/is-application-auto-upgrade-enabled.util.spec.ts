import { isApplicationAutoUpgradeEnabled } from 'src/engine/core-modules/application/utils/is-application-auto-upgrade-enabled.util';

const OWNER_WORKSPACE_ID = '20202020-0000-4000-8000-000000000001';
const OTHER_WORKSPACE_ID = '20202020-0000-4000-8000-000000000002';

describe('isApplicationAutoUpgradeEnabled', () => {
  it('follows the application setting outside the owner workspace', () => {
    const applicationRegistration = { ownerWorkspaceId: OWNER_WORKSPACE_ID };

    expect(
      isApplicationAutoUpgradeEnabled({
        application: { autoUpgrade: true, workspaceId: OTHER_WORKSPACE_ID },
        applicationRegistration,
      }),
    ).toBe(true);
    expect(
      isApplicationAutoUpgradeEnabled({
        application: { autoUpgrade: false, workspaceId: OTHER_WORKSPACE_ID },
        applicationRegistration,
      }),
    ).toBe(false);
  });

  it('is always enabled in the owner workspace', () => {
    expect(
      isApplicationAutoUpgradeEnabled({
        application: { autoUpgrade: false, workspaceId: OWNER_WORKSPACE_ID },
        applicationRegistration: { ownerWorkspaceId: OWNER_WORKSPACE_ID },
      }),
    ).toBe(true);
  });

  it('follows the application setting while the registration is unclaimed', () => {
    expect(
      isApplicationAutoUpgradeEnabled({
        application: { autoUpgrade: false, workspaceId: OWNER_WORKSPACE_ID },
        applicationRegistration: { ownerWorkspaceId: null },
      }),
    ).toBe(false);
  });
});

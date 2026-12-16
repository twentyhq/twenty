import { fromRoleManifestToUniversalFlatRole } from 'src/engine/core-modules/application/application-manifest/converters/from-role-manifest-to-universal-flat-role.util';

describe('fromRoleManifestToUniversalFlatRole', () => {
  it('rejects conflicting inbox access when converting a role directly', () => {
    expect(() =>
      fromRoleManifestToUniversalFlatRole({
        roleManifest: {
          universalIdentifier: 'role',
          label: 'Support',
          recordsPermissions: { objects: [] },
          canAccessAllInboxChannels: true,
          canAccessAllAgentChatChannels: false,
        },
        applicationUniversalIdentifier: 'application',
        now: '2026-09-14T10:00:00.000Z',
      }),
    ).toThrow('must agree');
  });
});

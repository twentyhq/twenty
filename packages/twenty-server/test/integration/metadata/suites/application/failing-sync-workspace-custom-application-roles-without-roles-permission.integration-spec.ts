import { arrangeMemberWithPermissionFlags } from 'test/integration/graphql/utils/arrange-member-with-permission-flags.util';
import { exportApplication } from 'test/integration/metadata/suites/application/utils/export-application.util';
import { findWorkspaceCustomApplicationUniversalIdentifier } from 'test/integration/metadata/suites/application/utils/find-workspace-custom-application-universal-identifier.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { type Manifest } from 'twenty-shared/application';
import { PermissionFlagType } from 'twenty-shared/constants';
import { v4 } from 'uuid';

describe('workspace custom application sync without the ROLES permission', () => {
  let manifest: Manifest;
  let memberToken: string;
  let cleanupMember: () => Promise<void>;

  beforeAll(async () => {
    const { data } = await exportApplication({
      universalIdentifier:
        await findWorkspaceCustomApplicationUniversalIdentifier(
          APPLE_JANE_ADMIN_ACCESS_TOKEN,
        ),
    });

    manifest = {
      ...data.exportApplication.manifest,
      roles: [
        ...data.exportApplication.manifest.roles,
        {
          universalIdentifier: v4(),
          label: 'Role synced through the custom application',
          description: 'Role synced through the custom application',
          canUpdateAllSettings: true,
        },
      ],
    };

    const arrangedMember = await arrangeMemberWithPermissionFlags({
      permissionFlagKeys: [PermissionFlagType.APPLICATIONS],
    });

    memberToken = arrangedMember.token;
    cleanupMember = arrangedMember.cleanup;
  }, 60000);

  afterAll(async () => {
    await cleanupMember();
  });

  it('refuses a member without ROLES syncing roles', async () => {
    const { errors } = await syncApplication({
      manifest,
      token: memberToken,
      dryRun: true,
      expectToFail: true,
    });

    expect(errors?.[0]?.extensions?.code).toBe('FORBIDDEN');
  }, 60000);

  it('refuses a member without ROLES syncing with deletion inference', async () => {
    const { errors } = await syncApplication({
      manifest: { ...manifest, roles: [] },
      token: memberToken,
      dryRun: true,
      inferDeletionFromMissingEntities: true,
      expectToFail: true,
    });

    expect(errors?.[0]?.extensions?.code).toBe('FORBIDDEN');
  }, 60000);

  it('lets a member without ROLES sync a manifest without roles', async () => {
    const { errors } = await syncApplication({
      manifest: { ...manifest, roles: [] },
      token: memberToken,
      dryRun: true,
      expectToFail: false,
    });

    expect(errors).toBeUndefined();
  }, 60000);

  it('lets an admin sync roles', async () => {
    const { errors } = await syncApplication({
      manifest,
      dryRun: true,
      expectToFail: false,
    });

    expect(errors).toBeUndefined();
  }, 60000);
});

import { randomUUID } from 'node:crypto';

import {
  CREATE_CHANNEL,
  DELETE_CHANNEL,
} from 'test/integration/graphql/suites/chat-channel/utils/chat-channel-test.util';
import { readInboxChannelRolePairs } from 'test/integration/graphql/suites/chat-channel/utils/read-inbox-channel-role-pairs.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { copyChannelPermissionsToInboxChannelRoles } from 'test/integration/upgrade/utils/copy-channel-permissions-to-inbox-channel-roles.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type CopyInboxChannelRolesToRolePermissionFlagsCommand } from 'src/database/commands/upgrade-version-command/2-79/2-79-workspace-command-1798648428255-copy-inbox-channel-roles-to-role-permission-flags.command';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const runCommand = async () => {
  await getAppProviderByClassName<WorkspaceCacheService>(
    'WorkspaceCacheService',
  ).invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, [
    'flatAgentChatChannelRoleMaps',
    'flatRolePermissionFlagMaps',
  ]);

  await getAppProviderByClassName<CopyInboxChannelRolesToRolePermissionFlagsCommand>(
    'CopyInboxChannelRolesToRolePermissionFlagsCommand',
  ).runOnWorkspace({
    workspaceId: SEED_APPLE_WORKSPACE_ID,
    options: {},
    index: 0,
    total: 1,
  });
};

describe('Copying inbox channel roles to role permission flags', () => {
  let channelId: string;

  beforeAll(async () => {
    const roles = await Promise.all(
      ['Guest', 'Member'].map((label) => findOneRoleByLabel({ label })),
    );
    const response = await makeMetadataApiRequest({
      query: CREATE_CHANNEL,
      variables: {
        input: {
          name: `Copied ${randomUUID()}`,
          roleIds: roles.map(({ id }) => id),
        },
      },
    });

    expect(response.body.errors).toBeUndefined();
    channelId = response.body.data.createAgentChatChannel.id;
    await copyChannelPermissionsToInboxChannelRoles();
  });

  afterAll(async () => {
    await makeMetadataApiRequest({
      query: DELETE_CHANNEL,
      variables: { channelId },
    });
  });

  it('copies the roles a previous version opened the channel to', async () => {
    const { inboxChannelRoles } = await readInboxChannelRolePairs();

    await global.testDataSource.query(
      `DELETE FROM core."rolePermissionFlag" WHERE "inboxChannelId" = $1`,
      [channelId],
    );

    await runCommand();

    expect((await readInboxChannelRolePairs()).rolePermissionFlags).toEqual(
      inboxChannelRoles,
    );
  });

  it('removes the copy of a role a previous version closed the channel to', async () => {
    await global.testDataSource.query(
      `DELETE FROM core."inboxChannelRole" WHERE id = (SELECT id FROM core."inboxChannelRole" WHERE "channelId" = $1 LIMIT 1)`,
      [channelId],
    );

    await runCommand();

    const { inboxChannelRoles, rolePermissionFlags } =
      await readInboxChannelRolePairs();

    expect(
      rolePermissionFlags.filter((pair) => pair.channelId === channelId),
    ).toHaveLength(1);
    expect(rolePermissionFlags).toEqual(inboxChannelRoles);
  });

  it('changes nothing when run again', async () => {
    const before = await readInboxChannelRolePairs();

    await runCommand();

    expect(await readInboxChannelRolePairs()).toEqual(before);
  });
});

import { assertGraphQLSuccessfulResponse } from 'test/integration/graphql/utils/graphql-test-assertions.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { listInboxThreadIds } from 'test/integration/utils/list-inbox-thread-ids.util';
import {
  listChannels,
  setUpChatChannelTests,
} from 'test/integration/graphql/suites/chat-channel/utils/chat-channel-test.util';
import { parse } from 'graphql';

import { type RecordSharePrincipalInput } from 'src/engine/permissions/record-share/dtos/record-sharing.dto';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const { JONY } = WORKSPACE_MEMBER_DATA_SEED_IDS;
const SHARING_FIELDS = `roles { id } shares { principalType principalId rowCause hasAiAccess }`;

const CHANNEL_SHARING = parse(
  `query ChannelSharing($channelId: UUID!) { agentChatChannelSharing(channelId: $channelId) { ${SHARING_FIELDS} } }`,
);
const SET_CHANNEL_SHARE = parse(
  `mutation SetChannelShare($channelId: UUID!, $principal: RecordSharePrincipalInput!) { setAgentChatChannelShare(channelId: $channelId, principal: $principal) { ${SHARING_FIELDS} } }`,
);
const REMOVE_CHANNEL_SHARE = parse(
  `mutation RemoveChannelShare($channelId: UUID!, $principal: RecordSharePrincipalInput!) { removeAgentChatChannelShare(channelId: $channelId, principal: $principal) { ${SHARING_FIELDS} } }`,
);

const JONY_SHARE = {
  principalType: 'WORKSPACE_MEMBER',
  principalId: JONY,
  rowCause: 'MANUAL',
  hasAiAccess: true,
};

const setShare = ({
  channelId,
  principal,
  token = APPLE_JANE_ADMIN_ACCESS_TOKEN,
}: {
  channelId: string;
  principal: RecordSharePrincipalInput;
  token?: string;
}) =>
  makeMetadataApiRequest(
    { query: SET_CHANNEL_SHARE, variables: { channelId, principal } },
    token,
  );

const listMemberChannelIds = async () =>
  (await listChannels(APPLE_JONY_MEMBER_ACCESS_TOKEN)).map(({ id }) => id);

describe('Chat channel sharing through the authenticated API', () => {
  const {
    createChannel,
    updateChannel,
    createThreadInChannel,
    closeMemberAllChannelsAccess,
  } = setUpChatChannelTests();

  it('opens a channel and its chats to one person, and closes them again', async () => {
    await closeMemberAllChannelsAccess();
    const channelId = await createChannel();
    const threadId = await createThreadInChannel(channelId);

    expect(await listMemberChannelIds()).not.toContain(channelId);

    const setResponse = await setShare({
      channelId,
      principal: { workspaceMemberId: JONY },
    });

    assertGraphQLSuccessfulResponse(setResponse);
    expect(
      setResponse.body.data.setAgentChatChannelShare.shares,
    ).toContainEqual(JONY_SHARE);
    expect(await listMemberChannelIds()).toContain(channelId);
    expect(await listInboxThreadIds(APPLE_JONY_MEMBER_ACCESS_TOKEN)).toContain(
      threadId,
    );

    const removeResponse = await makeMetadataApiRequest({
      query: REMOVE_CHANNEL_SHARE,
      variables: { channelId, principal: { workspaceMemberId: JONY } },
    });

    assertGraphQLSuccessfulResponse(removeResponse);
    expect(
      removeResponse.body.data.removeAgentChatChannelShare.shares,
    ).not.toContainEqual(JONY_SHARE);
    expect(await listMemberChannelIds()).not.toContain(channelId);
    expect(
      await listInboxThreadIds(APPLE_JONY_MEMBER_ACCESS_TOKEN),
    ).not.toContain(threadId);
  });

  it('keeps people when the roles of the channel change', async () => {
    const memberRoleId = await closeMemberAllChannelsAccess();
    const channelId = await createChannel({ roleIds: [memberRoleId] });

    assertGraphQLSuccessfulResponse(
      await setShare({ channelId, principal: { workspaceMemberId: JONY } }),
    );
    assertGraphQLSuccessfulResponse(
      await updateChannel(channelId, { roleIds: [] }),
    );

    const response = await makeMetadataApiRequest({
      query: CHANNEL_SHARING,
      variables: { channelId },
    });

    assertGraphQLSuccessfulResponse(response);

    const { shares } = response.body.data.agentChatChannelSharing;

    expect(shares).toContainEqual(JONY_SHARE);
    expect(shares).not.toContainEqual(
      expect.objectContaining({ principalId: memberRoleId }),
    );
    expect(await listMemberChannelIds()).toContain(channelId);
  });

  it('adds a role, and marks roles with access to every channel as managed', async () => {
    const memberRoleId = await closeMemberAllChannelsAccess();
    const { id: adminRoleId } = await findOneRoleByLabel({ label: 'Admin' });
    const channelId = await createChannel();

    const response = await setShare({
      channelId,
      principal: { roleId: memberRoleId },
    });

    assertGraphQLSuccessfulResponse(response);

    const { shares } = response.body.data.setAgentChatChannelShare;

    expect(shares).toContainEqual({
      principalType: 'ROLE',
      principalId: memberRoleId,
      rowCause: 'MANUAL',
      hasAiAccess: true,
    });
    expect(shares).toContainEqual(
      expect.objectContaining({ principalId: adminRoleId, rowCause: 'RULE' }),
    );
  });

  it('refuses a share that names nobody in the workspace', async () => {
    const channelId = await createChannel();

    for (const principal of [
      {},
      { workspaceMemberId: channelId },
      { roleId: channelId },
    ]) {
      const response = await setShare({ channelId, principal });

      expect(response.body.errors?.[0]?.extensions?.subCode).toBe(
        'INVALID_CHAT_CHANNEL_ROLE',
      );
    }
  });

  it('refuses members who cannot manage channels', async () => {
    const channelId = await createChannel();

    const response = await setShare({
      channelId,
      principal: { workspaceMemberId: JONY },
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });

    expect(response.body.errors?.[0]?.extensions?.code).toBe('FORBIDDEN');
  });
});

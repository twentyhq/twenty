import { isInboxChannelOpenToRoles } from 'src/engine/metadata-modules/ai/ai-chat/utils/is-inbox-channel-open-to-roles.util';

const ROLE_ID = '20202020-0000-4000-8000-000000000001';
const APPLICATION_ROLE_ID = '20202020-0000-4000-8000-000000000003';
const LIMITING_ROLE_ID = '20202020-0000-4000-8000-000000000002';

describe('isInboxChannelOpenToRoles', () => {
  it.each([
    {
      title: 'a member without a role',
      roleIds: [ROLE_ID],
      roles: [],
      expected: false,
    },
    {
      title: 'a role with access to all channels',
      roleIds: [],
      roles: [{ id: ROLE_ID, canAccessAllAgentChatChannels: true }],
      expected: true,
    },
    {
      title: 'a role the channel lists',
      roleIds: [ROLE_ID],
      roles: [{ id: ROLE_ID, canAccessAllAgentChatChannels: false }],
      expected: true,
    },
    {
      title: 'a role the channel does not list',
      roleIds: [],
      roles: [{ id: ROLE_ID, canAccessAllAgentChatChannels: false }],
      expected: false,
    },
    {
      title: 'a limiting role the channel does not list',
      roleIds: [ROLE_ID],
      roles: [{ id: ROLE_ID, canAccessAllAgentChatChannels: true }],
      limitingRoles: [
        { id: LIMITING_ROLE_ID, canAccessAllAgentChatChannels: false },
      ],
      expected: false,
    },
    {
      title:
        'one limiting role denies access even when another grants every channel',
      roleIds: [],
      roles: [{ id: ROLE_ID, canAccessAllAgentChatChannels: true }],
      limitingRoles: [
        { id: APPLICATION_ROLE_ID, canAccessAllAgentChatChannels: true },
        { id: LIMITING_ROLE_ID, canAccessAllAgentChatChannels: false },
      ],
      expected: false,
    },
    {
      title: 'a limiting role cannot grant a channel the member cannot access',
      roleIds: [],
      roles: [{ id: ROLE_ID, canAccessAllAgentChatChannels: false }],
      limitingRoles: [
        { id: LIMITING_ROLE_ID, canAccessAllAgentChatChannels: true },
      ],
      expected: false,
    },
    {
      title:
        'the channel lists the member and the limiting role allows all channels',
      roleIds: [ROLE_ID],
      roles: [{ id: ROLE_ID, canAccessAllAgentChatChannels: false }],
      limitingRoles: [
        { id: LIMITING_ROLE_ID, canAccessAllAgentChatChannels: true },
      ],
      expected: true,
    },
    {
      title: 'a limiting role the channel lists',
      roleIds: [LIMITING_ROLE_ID],
      roles: [{ id: ROLE_ID, canAccessAllAgentChatChannels: true }],
      limitingRoles: [
        { id: LIMITING_ROLE_ID, canAccessAllAgentChatChannels: false },
      ],
      expected: true,
    },
  ])(
    'returns $expected for $title',
    ({ roleIds, roles, limitingRoles, expected }) => {
      expect(
        isInboxChannelOpenToRoles({
          channel: { roleIds },
          roles,
          limitingRoles,
        }),
      ).toBe(expected);
    },
  );
});

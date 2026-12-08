import { isAgentChatChannelOpenToRoles } from 'src/engine/metadata-modules/ai/ai-chat/utils/is-agent-chat-channel-open-to-roles.util';

const ROLE_ID = '20202020-0000-4000-8000-000000000001';
const LIMITING_ROLE_ID = '20202020-0000-4000-8000-000000000002';

describe('isAgentChatChannelOpenToRoles', () => {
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
        isAgentChatChannelOpenToRoles({
          channel: { roleIds },
          roles,
          limitingRoles,
        }),
      ).toBe(expected);
    },
  );
});

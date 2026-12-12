import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { buildAgentChatThreadPrincipalObjectRecordsPermissions } from 'src/engine/permissions/agent-chat-thread-access/utils/build-agent-chat-thread-principal-object-records-permissions.util';
import { type BaseAccessRolePrincipal } from 'src/engine/permissions/principal-base-access-role/types/principal-base-access-role.type';

const { agentChatThread, agentChatThreadParticipant } = STANDARD_OBJECTS;

type ExpectedRule = [
  objectUniversalIdentifier: string,
  fieldUniversalIdentifier: string,
  channelIds: string[] | undefined,
];

const OWNER = agentChatThread.fields.workspaceMember.universalIdentifier;
const FIRST_DIRECT_MESSAGE_MEMBER =
  agentChatThread.fields.directMessageFirstWorkspaceMemberId
    .universalIdentifier;
const SECOND_DIRECT_MESSAGE_MEMBER =
  agentChatThread.fields.directMessageSecondWorkspaceMemberId
    .universalIdentifier;
const PARTICIPANT =
  agentChatThreadParticipant.fields.workspaceMember.universalIdentifier;
const CHANNEL = agentChatThread.fields.channelId.universalIdentifier;

const findRules = (principal: BaseAccessRolePrincipal) =>
  buildAgentChatThreadPrincipalObjectRecordsPermissions({
    principal,
    agentChatChannelIdsByUserWorkspaceId: new Map([
      ['jony', ['sales', 'general']],
      ['tim', []],
    ]),
    agentChatChannelIdsByApplicationRoleId: new Map([
      ['application-role', ['support']],
    ]),
    allAgentChatChannelIds: ['general', 'sales', 'support'],
  }).flatMap(({ objectUniversalIdentifier, rowLevelRecordsPermissions }) =>
    (rowLevelRecordsPermissions ?? []).map(({ predicateGroups }) => {
      const predicate = predicateGroups?.[0]?.predicates?.[0];

      return [
        objectUniversalIdentifier,
        predicate?.fieldUniversalIdentifier,
        predicate?.value,
      ];
    }),
  );

const THREAD = agentChatThread.universalIdentifier;
const MEMBER_THREAD_RULES: ExpectedRule[] = [
  [THREAD, OWNER, undefined],
  [THREAD, FIRST_DIRECT_MESSAGE_MEMBER, undefined],
  [THREAD, SECOND_DIRECT_MESSAGE_MEMBER, undefined],
  [THREAD, PARTICIPANT, undefined],
];
const OWN_PARTICIPANT_RULE: ExpectedRule = [
  agentChatThreadParticipant.universalIdentifier,
  PARTICIPANT,
  undefined,
];

describe('buildAgentChatThreadPrincipalObjectRecordsPermissions', () => {
  it.each<[string, BaseAccessRolePrincipal, ExpectedRule[]]>([
    [
      'a member whose roles open channels',
      { type: 'userWorkspace', userWorkspaceId: 'jony' },
      [
        ...MEMBER_THREAD_RULES,
        [THREAD, CHANNEL, ['general', 'sales']],
        OWN_PARTICIPANT_RULE,
      ],
    ],
    [
      'a member whose roles open no channel',
      { type: 'userWorkspace', userWorkspaceId: 'tim' },
      [...MEMBER_THREAD_RULES, OWN_PARTICIPANT_RULE],
    ],
    [
      'a member whose roles do not grant AI',
      { type: 'userWorkspace', userWorkspaceId: 'phil' },
      [],
    ],
    [
      'an application whose role opens a channel',
      {
        type: 'application',
        applicationId: 'application',
        roleId: 'application-role',
      },
      [[THREAD, CHANNEL, ['support']]],
    ],
    [
      'an application whose role does not grant AI',
      {
        type: 'application',
        applicationId: 'application',
        roleId: 'other-role',
      },
      [],
    ],
    [
      'API keys',
      { type: 'apiKeys' },
      [[THREAD, CHANNEL, ['general', 'sales', 'support']]],
    ],
  ])('writes the rules of %s', (_, principal, expectedRules) => {
    expect(findRules(principal)).toEqual(expectedRules);
  });
});

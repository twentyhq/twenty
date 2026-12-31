import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { buildInboxThreadPrincipalObjectRecordsPermissions } from 'src/engine/permissions/internal/inbox-thread-access/utils/build-inbox-thread-principal-object-records-permissions.util';
import { type BaseAccessRolePrincipal } from 'src/engine/permissions/internal/principal-base-access-role/types/principal-base-access-role.type';

const { inboxThread, inboxThreadParticipant } = STANDARD_OBJECTS;

type ExpectedRule = [
  objectUniversalIdentifier: string,
  fieldUniversalIdentifier: string,
  channelIds: string[] | undefined,
];

const OWNER = inboxThread.fields.workspaceMember.universalIdentifier;
const FIRST_DIRECT_MESSAGE_MEMBER =
  inboxThread.fields.directMessageFirstWorkspaceMemberId.universalIdentifier;
const SECOND_DIRECT_MESSAGE_MEMBER =
  inboxThread.fields.directMessageSecondWorkspaceMemberId.universalIdentifier;
const PARTICIPANT =
  inboxThreadParticipant.fields.workspaceMember.universalIdentifier;
const MEMBERS = inboxThread.fields.writerWorkspaceMemberIds.universalIdentifier;
const CHANNEL = inboxThread.fields.channelId.universalIdentifier;

const findRules = (principal: BaseAccessRolePrincipal) =>
  buildInboxThreadPrincipalObjectRecordsPermissions({
    principal,
    inboxChannelIdsByUserWorkspaceId: new Map([
      ['jony', ['sales', 'general']],
      ['tim', []],
    ]),
    inboxChannelIdsByApplicationId: new Map([['application', ['support']]]),
    allInboxChannelIds: ['general', 'sales', 'support'],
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

const THREAD = inboxThread.universalIdentifier;
const MEMBER_THREAD_RULES: ExpectedRule[] = [
  [THREAD, OWNER, undefined],
  [THREAD, FIRST_DIRECT_MESSAGE_MEMBER, undefined],
  [THREAD, SECOND_DIRECT_MESSAGE_MEMBER, undefined],
  [THREAD, MEMBERS, undefined],
];
const OWN_PARTICIPANT_RULE: ExpectedRule = [
  inboxThreadParticipant.universalIdentifier,
  PARTICIPANT,
  undefined,
];

describe('buildInboxThreadPrincipalObjectRecordsPermissions', () => {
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
      },
      [[THREAD, CHANNEL, ['support']]],
    ],
    [
      'an application whose role does not grant AI',
      {
        type: 'application',
        applicationId: 'other-application',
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

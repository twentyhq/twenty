import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { AGENT_CHAT_THREAD_CHILD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'src/engine/permissions/agent-chat-thread-access/constants/agent-chat-thread-child-object-universal-identifiers.constant';
import { buildAgentChatThreadHolderObjectRecordsPermissions } from 'src/engine/permissions/agent-chat-thread-access/utils/build-agent-chat-thread-holder-object-records-permissions.util';
import { type WorkspaceMemberIndividualRoleHolder } from 'src/engine/permissions/workspace-member-individual-role/types/workspace-member-individual-role.type';

const { agentChatThread, agentChatThreadParticipant } = STANDARD_OBJECTS;

const buildForHolder = (holder: WorkspaceMemberIndividualRoleHolder) =>
  buildAgentChatThreadHolderObjectRecordsPermissions({
    holder,
    agentChatChannelIdsByUserWorkspaceId: new Map([
      ['jony', ['sales', 'general']],
      ['tim', []],
    ]),
    allAgentChatChannelIds: ['general', 'sales', 'support'],
  });

const findRules = ({
  holder,
  objectUniversalIdentifier,
}: {
  holder: WorkspaceMemberIndividualRoleHolder;
  objectUniversalIdentifier: string;
}) =>
  (
    buildForHolder(holder).find(
      (objectRecordsPermissions) =>
        objectRecordsPermissions.objectUniversalIdentifier ===
        objectUniversalIdentifier,
    )?.rowLevelRecordsPermissions ?? []
  ).map(({ predicateGroups, canSoftDeleteRecords }) => {
    const predicate = predicateGroups?.[0]?.predicates?.[0];

    return {
      fieldUniversalIdentifier: predicate?.fieldUniversalIdentifier,
      relationFieldUniversalIdentifier:
        predicate?.relationFieldUniversalIdentifier,
      isBoundToWorkspaceMember: isDefined(
        predicate?.workspaceMemberFieldUniversalIdentifier,
      ),
      value: predicate?.value,
      canSoftDeleteRecords,
    };
  });

describe('buildAgentChatThreadHolderObjectRecordsPermissions', () => {
  it('lets a member reach the chats they own, take part in, share a direct message in, or whose channel their roles open', () => {
    expect(
      findRules({
        holder: { type: 'userWorkspace', userWorkspaceId: 'jony' },
        objectUniversalIdentifier: agentChatThread.universalIdentifier,
      }),
    ).toEqual([
      expect.objectContaining({
        fieldUniversalIdentifier:
          agentChatThread.fields.workspaceMember.universalIdentifier,
        isBoundToWorkspaceMember: true,
        canSoftDeleteRecords: true,
      }),
      expect.objectContaining({
        fieldUniversalIdentifier:
          agentChatThread.fields.directMessageFirstWorkspaceMemberId
            .universalIdentifier,
        isBoundToWorkspaceMember: true,
        canSoftDeleteRecords: false,
      }),
      expect.objectContaining({
        fieldUniversalIdentifier:
          agentChatThread.fields.directMessageSecondWorkspaceMemberId
            .universalIdentifier,
        isBoundToWorkspaceMember: true,
        canSoftDeleteRecords: false,
      }),
      expect.objectContaining({
        relationFieldUniversalIdentifier:
          agentChatThread.fields.participants.universalIdentifier,
        fieldUniversalIdentifier:
          agentChatThreadParticipant.fields.workspaceMember.universalIdentifier,
        isBoundToWorkspaceMember: true,
        canSoftDeleteRecords: false,
      }),
      expect.objectContaining({
        fieldUniversalIdentifier:
          agentChatThread.fields.channelId.universalIdentifier,
        isBoundToWorkspaceMember: false,
        value: ['general', 'sales'],
      }),
    ]);
  });

  it('lets a member read only their own participant row', () => {
    expect(
      findRules({
        holder: { type: 'userWorkspace', userWorkspaceId: 'jony' },
        objectUniversalIdentifier:
          agentChatThreadParticipant.universalIdentifier,
      }),
    ).toEqual([
      expect.objectContaining({
        fieldUniversalIdentifier:
          agentChatThreadParticipant.fields.workspaceMember.universalIdentifier,
        isBoundToWorkspaceMember: true,
      }),
    ]);
  });

  it('writes no channel rule for a member whose roles open no channel', () => {
    expect(
      findRules({
        holder: { type: 'userWorkspace', userWorkspaceId: 'tim' },
        objectUniversalIdentifier: agentChatThread.universalIdentifier,
      }).map(({ fieldUniversalIdentifier }) => fieldUniversalIdentifier),
    ).not.toContain(agentChatThread.fields.channelId.universalIdentifier);
  });

  it('gives no rule to a member whose roles do not grant AI', () => {
    const objectsRecordsPermissions = buildForHolder({
      type: 'userWorkspace',
      userWorkspaceId: 'phil',
    });

    expect(
      objectsRecordsPermissions.flatMap(
        ({ rowLevelRecordsPermissions }) => rowLevelRecordsPermissions ?? [],
      ),
    ).toEqual([]);
    expect(
      objectsRecordsPermissions.map(
        ({ objectUniversalIdentifier }) => objectUniversalIdentifier,
      ),
    ).toEqual([
      agentChatThread.universalIdentifier,
      agentChatThreadParticipant.universalIdentifier,
      ...AGENT_CHAT_THREAD_CHILD_OBJECT_UNIVERSAL_IDENTIFIERS,
    ]);
  });

  // TODO(@charlesBochet): remove the API key channel visibility exemption after 2026-11-30
  it('lets API keys reach the chats of every channel and nothing else', () => {
    expect(
      findRules({
        holder: { type: 'apiKeys' },
        objectUniversalIdentifier: agentChatThread.universalIdentifier,
      }),
    ).toEqual([
      expect.objectContaining({
        fieldUniversalIdentifier:
          agentChatThread.fields.channelId.universalIdentifier,
        value: ['general', 'sales', 'support'],
      }),
    ]);
    expect(
      findRules({
        holder: { type: 'apiKeys' },
        objectUniversalIdentifier:
          agentChatThreadParticipant.universalIdentifier,
      }),
    ).toEqual([]);
  });

  it('gives the children of a chat no access of their own', () => {
    const childObjectsRecordsPermissions = buildForHolder({
      type: 'userWorkspace',
      userWorkspaceId: 'jony',
    }).filter(({ objectUniversalIdentifier }) =>
      AGENT_CHAT_THREAD_CHILD_OBJECT_UNIVERSAL_IDENTIFIERS.includes(
        objectUniversalIdentifier,
      ),
    );

    expect(childObjectsRecordsPermissions).toEqual(
      AGENT_CHAT_THREAD_CHILD_OBJECT_UNIVERSAL_IDENTIFIERS.map(
        (objectUniversalIdentifier) => ({ objectUniversalIdentifier }),
      ),
    );
  });

  it('keeps the same rule identifiers across syncs', () => {
    const holder: WorkspaceMemberIndividualRoleHolder = {
      type: 'userWorkspace',
      userWorkspaceId: 'jony',
    };
    const findRuleUniversalIdentifiers = () =>
      buildForHolder(holder).flatMap(({ rowLevelRecordsPermissions }) =>
        (rowLevelRecordsPermissions ?? []).map(
          ({ universalIdentifier }) => universalIdentifier,
        ),
      );

    expect(findRuleUniversalIdentifiers()).toEqual(
      findRuleUniversalIdentifiers(),
    );
  });
});

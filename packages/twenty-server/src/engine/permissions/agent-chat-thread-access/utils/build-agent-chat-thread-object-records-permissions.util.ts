import {
  type ObjectRecordsPermissionsManifest,
  type RowLevelRecordsPermissionsManifest,
} from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import {
  RowLevelPermissionPredicateGroupLogicalOperator,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';
import { v5 } from 'uuid';

const { agentChatThread, agentChatThreadParticipant, workspaceMember } =
  STANDARD_OBJECTS;

const buildRule = ({
  roleUniversalIdentifier,
  seed,
  predicate,
  canSoftDeleteRecords,
  canUpdateRecords = true,
}: {
  roleUniversalIdentifier: string;
  seed: string;
  predicate: {
    fieldUniversalIdentifier: string;
    relationFieldUniversalIdentifier?: string;
    workspaceMemberFieldUniversalIdentifier?: string;
    value?: string[];
  };
  canSoftDeleteRecords: boolean;
  canUpdateRecords?: boolean;
}): RowLevelRecordsPermissionsManifest => {
  const buildUniversalIdentifier = (kind: string) =>
    v5(`agentChatThread:${seed}:${kind}`, roleUniversalIdentifier);

  return {
    universalIdentifier: buildUniversalIdentifier('rule'),
    canReadRecords: true,
    canUpdateRecords,
    canSoftDeleteRecords,
    canDestroyRecords: canSoftDeleteRecords,
    predicateGroups: [
      {
        universalIdentifier: buildUniversalIdentifier('group'),
        logicalOperator: RowLevelPermissionPredicateGroupLogicalOperator.AND,
        predicates: [
          {
            universalIdentifier: buildUniversalIdentifier('predicate'),
            operand: RowLevelPermissionPredicateOperand.IS,
            ...predicate,
          },
        ],
      },
    ],
  };
};

const buildWorkspaceMemberThreadRules = (
  roleUniversalIdentifier: string,
): RowLevelRecordsPermissionsManifest[] => [
  buildRule({
    roleUniversalIdentifier,
    seed: 'owner',
    predicate: {
      fieldUniversalIdentifier:
        agentChatThread.fields.workspaceMember.universalIdentifier,
      workspaceMemberFieldUniversalIdentifier:
        workspaceMember.fields.id.universalIdentifier,
    },
    canSoftDeleteRecords: true,
  }),
  ...(
    [
      'directMessageFirstWorkspaceMemberId',
      'directMessageSecondWorkspaceMemberId',
    ] as const
  ).map((fieldName) =>
    buildRule({
      roleUniversalIdentifier,
      seed: fieldName,
      predicate: {
        fieldUniversalIdentifier:
          agentChatThread.fields[fieldName].universalIdentifier,
        workspaceMemberFieldUniversalIdentifier:
          workspaceMember.fields.id.universalIdentifier,
      },
      canSoftDeleteRecords: false,
    }),
  ),
  buildRule({
    roleUniversalIdentifier,
    seed: 'participant',
    predicate: {
      relationFieldUniversalIdentifier:
        agentChatThread.fields.participants.universalIdentifier,
      fieldUniversalIdentifier:
        agentChatThreadParticipant.fields.workspaceMember.universalIdentifier,
      workspaceMemberFieldUniversalIdentifier:
        workspaceMember.fields.id.universalIdentifier,
    },
    canSoftDeleteRecords: false,
  }),
];

// A member reads a chat they own, take part in, are one of the two members of
// a direct message of, or that is triaged in a channel their roles open.
// Participant rows hold each member's own inbox state, so a member only reads theirs
export const buildAgentChatThreadObjectRecordsPermissions = ({
  roleUniversalIdentifier,
  accessibleChannelIds,
  isHeldByWorkspaceMember,
}: {
  roleUniversalIdentifier: string;
  accessibleChannelIds: string[];
  isHeldByWorkspaceMember: boolean;
}): ObjectRecordsPermissionsManifest[] => [
  {
    objectUniversalIdentifier: agentChatThread.universalIdentifier,
    rowLevelRecordsPermissions: [
      ...(isHeldByWorkspaceMember
        ? buildWorkspaceMemberThreadRules(roleUniversalIdentifier)
        : []),
      ...(accessibleChannelIds.length > 0
        ? [
            buildRule({
              roleUniversalIdentifier,
              seed: 'channel',
              predicate: {
                fieldUniversalIdentifier:
                  agentChatThread.fields.channelId.universalIdentifier,
                value: [...accessibleChannelIds].sort(),
              },
              canSoftDeleteRecords: false,
            }),
          ]
        : []),
    ],
  },
  {
    objectUniversalIdentifier: agentChatThreadParticipant.universalIdentifier,
    rowLevelRecordsPermissions: isHeldByWorkspaceMember
      ? [
          buildRule({
            roleUniversalIdentifier,
            seed: 'ownParticipant',
            predicate: {
              fieldUniversalIdentifier:
                agentChatThreadParticipant.fields.workspaceMember
                  .universalIdentifier,
              workspaceMemberFieldUniversalIdentifier:
                workspaceMember.fields.id.universalIdentifier,
            },
            canSoftDeleteRecords: false,
            canUpdateRecords: false,
          }),
        ]
      : [],
  },
];

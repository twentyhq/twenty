import {
  type ObjectRecordsPermissionsManifest,
  type RowLevelRecordsPermissionsManifest,
} from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import {
  RowLevelPermissionPredicateGroupLogicalOperator,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';

import { INBOX_THREAD_PARTICIPANT_RULE_SEED } from 'src/engine/permissions/internal/inbox-thread-access/constants/inbox-thread-participant-rule-seed.constant';
import { buildInboxThreadRuleUniversalIdentifier } from 'src/engine/permissions/internal/inbox-thread-access/utils/build-inbox-thread-rule-universal-identifier.util';

const { inboxThread, inboxThreadParticipant, workspaceMember } =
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
    operand?: RowLevelPermissionPredicateOperand;
    fieldUniversalIdentifier: string;
    relationFieldUniversalIdentifier?: string;
    workspaceMemberFieldUniversalIdentifier?: string;
    value?: string[];
  };
  canSoftDeleteRecords: boolean;
  canUpdateRecords?: boolean;
}): RowLevelRecordsPermissionsManifest => {
  const buildUniversalIdentifier = (kind: 'rule' | 'group' | 'predicate') =>
    buildInboxThreadRuleUniversalIdentifier({
      roleUniversalIdentifier,
      seed,
      kind,
    });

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

const buildWorkspaceMemberThreadRules = ({
  roleUniversalIdentifier,
  isParticipantRuleKept,
}: {
  roleUniversalIdentifier: string;
  isParticipantRuleKept: boolean;
}): RowLevelRecordsPermissionsManifest[] => [
  buildRule({
    roleUniversalIdentifier,
    seed: 'owner',
    predicate: {
      fieldUniversalIdentifier:
        inboxThread.fields.workspaceMember.universalIdentifier,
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
          inboxThread.fields[fieldName].universalIdentifier,
        workspaceMemberFieldUniversalIdentifier:
          workspaceMember.fields.id.universalIdentifier,
      },
      canSoftDeleteRecords: false,
    }),
  ),
  buildRule({
    roleUniversalIdentifier,
    seed: 'member',
    predicate: {
      operand: RowLevelPermissionPredicateOperand.CONTAINS,
      fieldUniversalIdentifier:
        inboxThread.fields.writerWorkspaceMemberIds.universalIdentifier,
      workspaceMemberFieldUniversalIdentifier:
        workspaceMember.fields.id.universalIdentifier,
    },
    canSoftDeleteRecords: false,
  }),
  ...(isParticipantRuleKept
    ? [
        buildRule({
          roleUniversalIdentifier,
          seed: INBOX_THREAD_PARTICIPANT_RULE_SEED,
          predicate: {
            relationFieldUniversalIdentifier:
              inboxThread.fields.participants.universalIdentifier,
            fieldUniversalIdentifier:
              inboxThreadParticipant.fields.workspaceMember.universalIdentifier,
            workspaceMemberFieldUniversalIdentifier:
              workspaceMember.fields.id.universalIdentifier,
          },
          canSoftDeleteRecords: false,
        }),
      ]
    : []),
];

export const buildInboxThreadObjectRecordsPermissions = ({
  roleUniversalIdentifier,
  accessibleChannelIds,
  isHeldByWorkspaceMember,
  isParticipantRuleKept,
}: {
  roleUniversalIdentifier: string;
  accessibleChannelIds: string[];
  isHeldByWorkspaceMember: boolean;
  isParticipantRuleKept: boolean;
}): ObjectRecordsPermissionsManifest[] => [
  {
    objectUniversalIdentifier: inboxThread.universalIdentifier,
    rowLevelRecordsPermissions: [
      ...(isHeldByWorkspaceMember
        ? buildWorkspaceMemberThreadRules({
            roleUniversalIdentifier,
            isParticipantRuleKept,
          })
        : []),
      ...(accessibleChannelIds.length > 0
        ? [
            buildRule({
              roleUniversalIdentifier,
              seed: 'channel',
              predicate: {
                fieldUniversalIdentifier:
                  inboxThread.fields.channelId.universalIdentifier,
                value: [...accessibleChannelIds].sort(),
              },
              canSoftDeleteRecords: false,
            }),
          ]
        : []),
    ],
  },
  {
    objectUniversalIdentifier: inboxThreadParticipant.universalIdentifier,
    rowLevelRecordsPermissions: isHeldByWorkspaceMember
      ? [
          buildRule({
            roleUniversalIdentifier,
            seed: 'ownParticipant',
            predicate: {
              fieldUniversalIdentifier:
                inboxThreadParticipant.fields.workspaceMember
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

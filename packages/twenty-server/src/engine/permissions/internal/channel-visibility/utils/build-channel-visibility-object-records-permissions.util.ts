import { type ObjectRecordsPermissionsManifest } from 'twenty-shared/application';
import {
  MessageChannelVisibility,
  RowLevelPermissionPredicateGroupLogicalOperator,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';
import { v5 } from 'uuid';

import { type CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { type MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { type BaseAccessRolePrincipal } from 'src/engine/permissions/internal/principal-base-access-role/types/principal-base-access-role.type';
import { getPrincipalBaseAccessRoleUniversalIdentifier } from 'src/engine/permissions/principal-base-access-role/utils/get-principal-base-access-role-universal-identifier.util';

export type ChannelVisibilityRulesDeclaration = {
  objectUniversalIdentifier: string;
  associationRelationFieldUniversalIdentifier: string;
  channelIdFieldUniversalIdentifier: string;
  unreadableFieldUniversalIdentifiersByVisibility: Partial<
    Record<MessageChannelVisibility, string[]>
  >;
  canUpdateRecords: boolean;
};

export const buildChannelVisibilityObjectRecordsPermissions = ({
  principal,
  channels,
  objectUniversalIdentifier,
  associationRelationFieldUniversalIdentifier,
  channelIdFieldUniversalIdentifier,
  unreadableFieldUniversalIdentifiersByVisibility,
  canUpdateRecords,
  isExistingField,
}: ChannelVisibilityRulesDeclaration & {
  principal: BaseAccessRolePrincipal;
  channels: (Pick<
    MessageChannelEntity | CalendarChannelEntity,
    'id' | 'visibility'
  > & {
    connectedAccount: Pick<ConnectedAccountEntity, 'userWorkspaceId'> | null;
  })[];
  isExistingField: (fieldUniversalIdentifier: string) => boolean;
}): ObjectRecordsPermissionsManifest => {
  const roleUniversalIdentifier = getPrincipalBaseAccessRoleUniversalIdentifier(
    { principal },
  );
  // TODO(@charlesBochet): remove the API key channel visibility exemption after 2026-11-30
  const isOwnedByPrincipal = (channel: (typeof channels)[number]): boolean =>
    principal.type === 'userWorkspace' &&
    channel.connectedAccount?.userWorkspaceId === principal.userWorkspaceId;

  return {
    objectUniversalIdentifier,
    rowLevelRecordsPermissions: Object.values(MessageChannelVisibility)
      .filter((visibility) => visibility !== MessageChannelVisibility.NONE)
      .flatMap((visibility) => {
        const channelIds = (principal.type === 'application' ? [] : channels)
          .filter(
            (channel) =>
              (isOwnedByPrincipal(channel)
                ? MessageChannelVisibility.SHARE_EVERYTHING
                : channel.visibility) === visibility,
          )
          .map(({ id }) => id);

        if (channelIds.length === 0) {
          return [];
        }

        const buildUniversalIdentifier = (kind: string) =>
          v5(
            `${objectUniversalIdentifier}:${visibility}:${kind}`,
            roleUniversalIdentifier,
          );

        return [
          {
            universalIdentifier: buildUniversalIdentifier('rule'),
            canReadRecords: true,
            unreadableFields: (
              unreadableFieldUniversalIdentifiersByVisibility[visibility] ?? []
            ).filter(isExistingField),
            canUpdateRecords,
            predicateGroups: [
              {
                universalIdentifier: buildUniversalIdentifier('group'),
                logicalOperator:
                  RowLevelPermissionPredicateGroupLogicalOperator.AND,
                predicates: [
                  {
                    universalIdentifier: buildUniversalIdentifier('predicate'),
                    fieldUniversalIdentifier: channelIdFieldUniversalIdentifier,
                    relationFieldUniversalIdentifier:
                      associationRelationFieldUniversalIdentifier,
                    operand: RowLevelPermissionPredicateOperand.IS,
                    value: channelIds,
                  },
                ],
              },
            ],
          },
        ];
      }),
  };
};

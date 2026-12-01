import omit from 'lodash.omit';
import { isDefined } from 'twenty-shared/utils';

import {
  buildMarketplaceApplicationRoleClone,
  computeMarketplaceApplicationRoleCloneLabel,
  getMarketplaceApplicationRoleCloneUniversalIdentifier,
  type MarketplaceApplicationRoleClone,
  type MarketplaceApplicationRoleCloneFlatEntityMaps,
} from 'src/database/commands/upgrade-version-command/2-66/utils/build-marketplace-application-role-clone.util';
import {
  findOutsideHolderFlatRoleTargets,
  selectMarketplaceApplicationRoles,
} from 'src/database/commands/upgrade-version-command/2-66/utils/select-marketplace-application-roles.util';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type AllFlatEntityOperationByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-to-create-delete-update.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type MetadataUniversalFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-universal-flat-entity.type';
import { type FlatRoleTarget } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';

export type MarketplaceApplicationRoleMove = {
  originalFlatRole: FlatRole;
  cloneRoleId: string;
  cloneRoleUniversalIdentifier: string;
  clone: MarketplaceApplicationRoleClone | undefined;
  holderFlatRoleTargets: FlatRoleTarget[];
  isWorkspaceDefaultRole: boolean;
  invitationIds: string[];
};

export type MarketplaceApplicationRoleMoveSummary = {
  rolesCloned: number;
  channelAccessesCopied: number;
  membersMoved: number;
  apiKeysMoved: number;
  webhooksMoved: number;
  agentsMoved: number;
  defaultRolesMoved: number;
  invitationsRepointed: number;
};

export type PendingInvitation = { id: string; roleId: string };

type HolderKey =
  | 'userWorkspaceId'
  | 'apiKeyId'
  | 'webhookUniversalIdentifier'
  | 'agentUniversalIdentifier';

const countHolders = (
  flatRoleTargets: FlatRoleTarget[],
  holderKey: HolderKey,
): number =>
  flatRoleTargets.filter((flatRoleTarget) =>
    isDefined(flatRoleTarget[holderKey]),
  ).length;

// The originals stay as they are: the app's next sync makes them agent-only and drops what its manifest no longer declares
export const planMarketplaceApplicationRoleMoves = ({
  flatApplication,
  workspaceCustomApplicationUniversalIdentifier,
  workspaceDefaultRoleId,
  pendingInvitations,
  flatEntityMaps,
  flatRoleTargetMaps,
  flatAgentMaps,
  generateId,
  now,
}: {
  flatApplication: Pick<
    FlatApplication,
    'universalIdentifier' | 'requestedRoleId'
  >;
  workspaceCustomApplicationUniversalIdentifier: string;
  workspaceDefaultRoleId: string | null;
  pendingInvitations: PendingInvitation[];
  flatEntityMaps: MarketplaceApplicationRoleCloneFlatEntityMaps;
  generateId: () => string;
  now: string;
} & Pick<
  AllFlatEntityMaps,
  'flatRoleTargetMaps' | 'flatAgentMaps'
>): MarketplaceApplicationRoleMove[] => {
  const { requestedAndAgentFlatRoles, ownAgentUniversalIdentifiers } =
    selectMarketplaceApplicationRoles({
      flatApplication,
      flatRoleMaps: flatEntityMaps.flatRoleMaps,
      flatRoleTargetMaps,
      flatAgentMaps,
    });

  const takenLabels = new Set(
    Object.values(flatEntityMaps.flatRoleMaps.byUniversalIdentifier)
      .filter(isDefined)
      .map(({ label }) => label),
  );

  return requestedAndAgentFlatRoles.flatMap(
    (originalFlatRole): MarketplaceApplicationRoleMove[] => {
      const holderFlatRoleTargets = findOutsideHolderFlatRoleTargets({
        flatRole: originalFlatRole,
        flatRoleTargetMaps,
        ownAgentUniversalIdentifiers,
      });
      const isWorkspaceDefaultRole =
        workspaceDefaultRoleId === originalFlatRole.id;
      const invitationIds = pendingInvitations
        .filter(({ roleId }) => roleId === originalFlatRole.id)
        .map(({ id }) => id);

      if (
        holderFlatRoleTargets.length === 0 &&
        !isWorkspaceDefaultRole &&
        invitationIds.length === 0
      ) {
        return [];
      }

      const existingCloneFlatRole =
        flatEntityMaps.flatRoleMaps.byUniversalIdentifier[
          getMarketplaceApplicationRoleCloneUniversalIdentifier({
            originalRoleUniversalIdentifier:
              originalFlatRole.universalIdentifier,
            workspaceCustomApplicationUniversalIdentifier,
          })
        ];

      const move = {
        originalFlatRole,
        holderFlatRoleTargets,
        isWorkspaceDefaultRole,
        invitationIds,
      };

      if (isDefined(existingCloneFlatRole)) {
        return [
          {
            ...move,
            cloneRoleId: existingCloneFlatRole.id,
            cloneRoleUniversalIdentifier:
              existingCloneFlatRole.universalIdentifier,
            clone: undefined,
          },
        ];
      }

      const isHeldBy = (holderKey: HolderKey) =>
        countHolders(holderFlatRoleTargets, holderKey) > 0;

      const clone = buildMarketplaceApplicationRoleClone({
        originalFlatRole,
        cloneRoleId: generateId(),
        label: computeMarketplaceApplicationRoleCloneLabel({
          originalLabel: originalFlatRole.label,
          takenLabels,
        }),
        // An app sync since #30783 may already have turned the flags off, so the holders say what the clone must accept
        assignability: {
          canBeAssignedToUsers:
            originalFlatRole.canBeAssignedToUsers ||
            isWorkspaceDefaultRole ||
            invitationIds.length > 0 ||
            isHeldBy('userWorkspaceId'),
          canBeAssignedToApiKeys:
            originalFlatRole.canBeAssignedToApiKeys ||
            isHeldBy('apiKeyId') ||
            isHeldBy('webhookUniversalIdentifier'),
          canBeAssignedToAgents:
            originalFlatRole.canBeAssignedToAgents ||
            isHeldBy('agentUniversalIdentifier'),
        },
        workspaceCustomApplicationUniversalIdentifier,
        flatEntityMaps,
        now,
      });

      takenLabels.add(clone.role.label);

      return [
        {
          ...move,
          cloneRoleId: clone.role.id,
          cloneRoleUniversalIdentifier: clone.role.universalIdentifier,
          clone,
        },
      ];
    },
  );
};

const addCreatedAndUpdatedEntities = <
  TMetadataName extends keyof AllFlatEntityOperationByMetadataName,
>({
  operations,
  metadataName,
  toCreate = [],
  toUpdate = [],
}: {
  operations: AllFlatEntityOperationByMetadataName;
  metadataName: TMetadataName;
  toCreate?: MetadataUniversalFlatEntity<TMetadataName>[];
  toUpdate?: MetadataUniversalFlatEntity<TMetadataName>[];
}) => {
  if (toCreate.length === 0 && toUpdate.length === 0) {
    return;
  }

  const existing = operations[metadataName] ?? {
    flatEntityToCreate: [],
    flatEntityToUpdate: [],
    flatEntityToDelete: [],
  };

  operations[metadataName] = {
    flatEntityToCreate: [...existing.flatEntityToCreate, ...toCreate],
    flatEntityToUpdate: [...existing.flatEntityToUpdate, ...toUpdate],
    flatEntityToDelete: [],
  } as AllFlatEntityOperationByMetadataName[TMetadataName];
};

const toMovedFlatRoleTarget = ({
  flatRoleTarget,
  cloneRoleUniversalIdentifier,
  now,
}: {
  flatRoleTarget: FlatRoleTarget;
  cloneRoleUniversalIdentifier: string;
  now: string;
}): MetadataUniversalFlatEntity<'roleTarget'> => ({
  ...omit(flatRoleTarget, [
    'id',
    'applicationId',
    'workspaceId',
    'roleId',
    'agentId',
    'webhookId',
    'targetApplicationId',
  ]),
  roleUniversalIdentifier: cloneRoleUniversalIdentifier,
  updatedAt: now,
});

export const buildMarketplaceApplicationRoleMoveOperations = ({
  moves,
  now,
}: {
  moves: MarketplaceApplicationRoleMove[];
  now: string;
}): {
  operations: AllFlatEntityOperationByMetadataName;
  summary: MarketplaceApplicationRoleMoveSummary;
} => {
  const operations: AllFlatEntityOperationByMetadataName = {};
  const summary: MarketplaceApplicationRoleMoveSummary = {
    rolesCloned: 0,
    channelAccessesCopied: 0,
    membersMoved: 0,
    apiKeysMoved: 0,
    webhooksMoved: 0,
    agentsMoved: 0,
    defaultRolesMoved: 0,
    invitationsRepointed: 0,
  };

  for (const move of moves) {
    const { clone, holderFlatRoleTargets } = move;

    if (isDefined(clone)) {
      summary.rolesCloned++;
      summary.channelAccessesCopied += clone.agentChatChannelRoles.length;
      addCreatedAndUpdatedEntities({
        operations,
        metadataName: 'role',
        toCreate: [clone.role],
      });
      addCreatedAndUpdatedEntities({
        operations,
        metadataName: 'objectPermission',
        toCreate: clone.objectPermissions,
      });
      addCreatedAndUpdatedEntities({
        operations,
        metadataName: 'fieldPermission',
        toCreate: clone.fieldPermissions,
      });
      addCreatedAndUpdatedEntities({
        operations,
        metadataName: 'rolePermissionFlag',
        toCreate: clone.rolePermissionFlags,
      });
      addCreatedAndUpdatedEntities({
        operations,
        metadataName: 'rowLevelPermissionRule',
        toCreate: clone.rowLevelPermissionRules,
      });
      addCreatedAndUpdatedEntities({
        operations,
        metadataName: 'rowLevelPermissionPredicateGroup',
        toCreate: clone.rowLevelPermissionPredicateGroups,
      });
      addCreatedAndUpdatedEntities({
        operations,
        metadataName: 'rowLevelPermissionPredicate',
        toCreate: clone.rowLevelPermissionPredicates,
      });
      addCreatedAndUpdatedEntities({
        operations,
        metadataName: 'agentChatChannelRole',
        toCreate: clone.agentChatChannelRoles,
      });
    }

    addCreatedAndUpdatedEntities({
      operations,
      metadataName: 'roleTarget',
      toUpdate: holderFlatRoleTargets.map((flatRoleTarget) =>
        toMovedFlatRoleTarget({
          flatRoleTarget,
          cloneRoleUniversalIdentifier: move.cloneRoleUniversalIdentifier,
          now,
        }),
      ),
    });

    summary.membersMoved += countHolders(
      holderFlatRoleTargets,
      'userWorkspaceId',
    );
    summary.apiKeysMoved += countHolders(holderFlatRoleTargets, 'apiKeyId');
    summary.webhooksMoved += countHolders(
      holderFlatRoleTargets,
      'webhookUniversalIdentifier',
    );
    summary.agentsMoved += countHolders(
      holderFlatRoleTargets,
      'agentUniversalIdentifier',
    );
    summary.defaultRolesMoved += move.isWorkspaceDefaultRole ? 1 : 0;
    summary.invitationsRepointed += move.invitationIds.length;
  }

  return { operations, summary };
};

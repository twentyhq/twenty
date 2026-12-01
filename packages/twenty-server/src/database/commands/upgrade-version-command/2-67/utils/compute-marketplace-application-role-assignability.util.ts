import { isDefined } from 'twenty-shared/utils';

import { type FlatRoleTarget } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';

export type MarketplaceApplicationRoleAssignability = Pick<
  FlatRole,
  'canBeAssignedToUsers' | 'canBeAssignedToApiKeys' | 'canBeAssignedToAgents'
>;

// An app sync since #30783 may already have turned the flags off, so what holds the role says what it must accept
export const computeMarketplaceApplicationRoleAssignability = ({
  flatRole,
  holderFlatRoleTargets,
  isWorkspaceDefaultRole,
  isCarriedByInvitation,
}: {
  flatRole: MarketplaceApplicationRoleAssignability;
  holderFlatRoleTargets: FlatRoleTarget[];
  isWorkspaceDefaultRole: boolean;
  isCarriedByInvitation: boolean;
}): MarketplaceApplicationRoleAssignability => {
  const isHeldBy = (
    holderKey:
      | 'userWorkspaceId'
      | 'apiKeyId'
      | 'webhookUniversalIdentifier'
      | 'agentUniversalIdentifier',
  ) =>
    holderFlatRoleTargets.some((flatRoleTarget) =>
      isDefined(flatRoleTarget[holderKey]),
    );

  return {
    canBeAssignedToUsers:
      flatRole.canBeAssignedToUsers ||
      isWorkspaceDefaultRole ||
      isCarriedByInvitation ||
      isHeldBy('userWorkspaceId'),
    canBeAssignedToApiKeys:
      flatRole.canBeAssignedToApiKeys ||
      isHeldBy('apiKeyId') ||
      isHeldBy('webhookUniversalIdentifier'),
    canBeAssignedToAgents:
      flatRole.canBeAssignedToAgents || isHeldBy('agentUniversalIdentifier'),
  };
};

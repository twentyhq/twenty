import { buildRoleManifestFromMarketplaceAppRole } from '@/marketplace/utils/buildRoleManifestFromMarketplaceAppRole';
import {
  normalizeLegacyCompliantRoleManifest,
  type RoleManifest,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { type MarketplaceAppDetail } from '~/generated-metadata/graphql';

export const getMarketplaceAppDefaultRoleManifest = (
  detail:
    | Pick<
        MarketplaceAppDetail,
        'roles' | 'defaultRoleUniversalIdentifier' | 'universalIdentifier'
      >
    | null
    | undefined,
): RoleManifest | undefined => {
  const defaultRole = detail?.roles?.find(
    (role) =>
      role.universalIdentifier === detail?.defaultRoleUniversalIdentifier,
  );

  return isDefined(detail) && isDefined(defaultRole)
    ? normalizeLegacyCompliantRoleManifest({
        role: buildRoleManifestFromMarketplaceAppRole(defaultRole),
        applicationUniversalIdentifier: detail.universalIdentifier,
      })
    : undefined;
};

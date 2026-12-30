import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatRolePermissionFlag } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag.type';

export const findInboxChannelFlatRolePermissionFlags = ({
  channelUniversalIdentifier,
  flatRolePermissionFlagMaps,
}: {
  channelUniversalIdentifier: string;
  flatRolePermissionFlagMaps: FlatEntityMaps<FlatRolePermissionFlag>;
}): FlatRolePermissionFlag[] =>
  Object.values(flatRolePermissionFlagMaps.byUniversalIdentifier)
    .filter(isDefined)
    .filter(
      ({ inboxChannelUniversalIdentifier }) =>
        inboxChannelUniversalIdentifier === channelUniversalIdentifier,
    );

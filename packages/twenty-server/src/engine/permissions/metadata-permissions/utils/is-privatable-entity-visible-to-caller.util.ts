import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type PrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/types/privatable-metadata-name.type';
import { type VisibilityCandidate } from 'src/engine/permissions/metadata-permissions/types/visibility-candidate.type';
import { isPrivatableEntityOwnedByCaller } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-entity-owned-by-caller.util';
import {
  isMetadataUniversalIdentifierSharedWithCaller,
  type MetadataShareCacheDataMaps,
} from 'src/engine/permissions/metadata-share/utils/is-metadata-universal-identifier-shared-with-caller.util';

export const isPrivatableEntityVisibleToCaller = ({
  metadataName,
  privatableEntity,
  authContext,
  metadataShareCacheDataMaps,
}: {
  metadataName: PrivatableMetadataName;
  privatableEntity: VisibilityCandidate;
  authContext: WorkspaceAuthContext | undefined;
  metadataShareCacheDataMaps: MetadataShareCacheDataMaps;
}): boolean =>
  !privatableEntity.isPrivate ||
  (isDefined(authContext) &&
    (isPrivatableEntityOwnedByCaller({ privatableEntity, authContext }) ||
      isMetadataUniversalIdentifierSharedWithCaller({
        metadataName,
        metadataUniversalIdentifier: privatableEntity.universalIdentifier,
        authContext,
        metadataShareCacheDataMaps,
      })));

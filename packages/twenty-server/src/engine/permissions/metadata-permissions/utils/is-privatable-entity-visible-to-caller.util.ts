import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type VisibilityCandidate } from 'src/engine/permissions/metadata-permissions/types/visibility-candidate.type';
import { isPrivatableEntityOwnedByCaller } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-entity-owned-by-caller.util';

export const isPrivatableEntityVisibleToCaller = ({
  privatableEntity,
  authContext,
  universalIdentifiersSharedWithCaller,
}: {
  privatableEntity: VisibilityCandidate;
  authContext: WorkspaceAuthContext | undefined;
  universalIdentifiersSharedWithCaller: ReadonlySet<string>;
}): boolean =>
  !privatableEntity.isPrivate ||
  (isDefined(authContext) &&
    (isPrivatableEntityOwnedByCaller({ privatableEntity, authContext }) ||
      universalIdentifiersSharedWithCaller.has(
        privatableEntity.universalIdentifier,
      )));

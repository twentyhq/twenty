import { type ActorMetadata } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { buildActorMetadataFromAuthContext } from 'src/engine/core-modules/actor/utils/build-actor-metadata-from-auth-context.util';
import { isApiKeyAuthContext } from 'src/engine/core-modules/auth/guards/is-api-key-auth-context.guard';
import { isApplicationAuthContext } from 'src/engine/core-modules/auth/guards/is-application-auth-context.guard';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';

export const findActorMetadataFromAuthContext = (
  authContext: WorkspaceAuthContext | undefined,
): ActorMetadata | undefined => {
  if (
    !isDefined(authContext) ||
    !(
      isUserAuthContext(authContext) ||
      isApiKeyAuthContext(authContext) ||
      isApplicationAuthContext(authContext)
    )
  ) {
    return undefined;
  }

  return buildActorMetadataFromAuthContext(authContext);
};

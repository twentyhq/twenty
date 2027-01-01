/* @license Enterprise */

import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { getWorkspaceAuthContext } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { AuthenticationError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { RecordShareException } from 'src/engine/permissions/record-share/record-share.exception';
import { recordShareGraphqlApiExceptionHandler } from 'src/engine/permissions/record-share/utils/record-share-graphql-api-exception-handler.util';

export const runSharingRequest = async <TSharing>(
  run: (authContext: UserWorkspaceAuthContext) => Promise<TSharing>,
): Promise<TSharing> => {
  const authContext = getWorkspaceAuthContext();

  if (!isUserAuthContext(authContext)) {
    throw new AuthenticationError('User authentication required');
  }

  try {
    return await run(authContext);
  } catch (error) {
    if (error instanceof RecordShareException) {
      recordShareGraphqlApiExceptionHandler(error);
    }
    throw error;
  }
};

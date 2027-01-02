/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { NotFoundError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { getObjectMetadataIdByName } from 'src/engine/metadata-modules/flat-object-metadata/utils/get-object-metadata-id-by-name.util';
import {
  RecordShareException,
  RecordShareExceptionCode,
} from 'src/engine/permissions/record-share/record-share.exception';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

export const runRecordSharingTool = async ({
  context,
  objectName,
  workspaceCacheService,
  failureMessage,
  run,
}: {
  context: ToolContext;
  objectName: string;
  workspaceCacheService: WorkspaceCacheService;
  failureMessage: string;
  run: (args: {
    objectMetadataId: string;
    authContext: UserWorkspaceAuthContext;
  }) => Promise<ToolOutput>;
}): Promise<ToolOutput> => {
  const { authContext } = context;

  if (!isDefined(authContext) || !isUserAuthContext(authContext)) {
    return {
      success: false,
      message: failureMessage,
      error: 'Record sharing requires a signed-in user',
    };
  }

  const { flatObjectMetadataMaps } = await workspaceCacheService.getOrRecompute(
    context.workspaceId,
    ['flatObjectMetadataMaps'],
  );
  const objectMetadataId = getObjectMetadataIdByName({
    flatObjectMetadataMaps,
    objectName,
  });

  if (!isDefined(objectMetadataId)) {
    return {
      success: false,
      message: failureMessage,
      error: `Object "${objectName}" not found`,
    };
  }

  try {
    return await run({ objectMetadataId, authContext });
  } catch (error) {
    if (
      error instanceof RecordShareException &&
      error.code === RecordShareExceptionCode.INVALID_SHARE_WITH
    ) {
      return { success: false, message: failureMessage, error: error.message };
    }

    if (error instanceof NotFoundError) {
      return {
        success: false,
        message: failureMessage,
        error:
          'Record not found, its object does not support record-level sharing, or you are not allowed to see or manage its sharing',
      };
    }

    throw error;
  }
};

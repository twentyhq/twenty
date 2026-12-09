/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { NotFoundError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { getObjectMetadataIdByName } from 'src/engine/metadata-modules/flat-object-metadata/utils/get-object-metadata-id-by-name.util';
import {
  RecordShareException,
  RecordShareExceptionCode,
} from 'src/engine/permissions/record-share/record-share.exception';

export const runRecordSharingTool = async ({
  context,
  objectNameSingular,
  flatObjectMetadataMaps,
  failureMessage,
  run,
}: {
  context: ToolContext;
  objectNameSingular: string;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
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

  const objectMetadataId = getObjectMetadataIdByName({
    flatObjectMetadataMaps,
    objectName: objectNameSingular,
  });

  if (!isDefined(objectMetadataId)) {
    return {
      success: false,
      message: failureMessage,
      error: `Object "${objectNameSingular}" not found`,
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

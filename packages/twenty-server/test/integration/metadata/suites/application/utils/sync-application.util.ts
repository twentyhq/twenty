import { type SyncAction } from 'twenty-shared/metadata';
import {
  type SyncApplicationManifestInput,
  syncApplicationQueryFactory,
} from 'test/integration/metadata/suites/application/utils/sync-application-query-factory.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { type CommonResponseBody } from 'test/integration/metadata/types/common-response-body.type';
import { warnIfErrorButNotExpectedToFail } from 'test/integration/metadata/utils/warn-if-error-but-not-expected-to-fail.util';
import { warnIfNoErrorButExpectedToFail } from 'test/integration/metadata/utils/warn-if-no-error-but-expected-to-fail.util';
import { waitForDeferredWorkspaceOperationsOrThrow } from 'test/integration/utils/wait-for-deferred-workspace-operations-or-throw.util';

type WorkspaceMigration = {
  applicationUniversalIdentifier: string;
  actions: SyncAction[];
};

export const syncApplication = async ({
  manifest,
  expectToFail = false,
  token,
  dryRun,
  inferDeletionFromMissingEntities,
  logicFunctionExecutionMode,
}: {
  manifest: SyncApplicationManifestInput;
  expectToFail?: boolean;
  token?: string;
  dryRun?: boolean;
  inferDeletionFromMissingEntities?: boolean;
  logicFunctionExecutionMode?: 'LIVE' | 'PREBUILT';
}): CommonResponseBody<{
  syncApplication: WorkspaceMigration;
}> => {
  const graphqlOperation = syncApplicationQueryFactory({
    manifest,
    dryRun,
    inferDeletionFromMissingEntities,
    logicFunctionExecutionMode,
  });

  await waitForDeferredWorkspaceOperationsOrThrow();

  const response = await makeMetadataApiRequest(graphqlOperation, token);

  if (expectToFail === true) {
    warnIfNoErrorButExpectedToFail({
      response,
      errorMessage: 'Sync application should have failed but did not',
    });
  }

  if (expectToFail === false) {
    warnIfErrorButNotExpectedToFail({
      response,
      errorMessage: 'Sync application has failed but should not',
    });
  }

  return { data: response.body.data, errors: response.body.errors };
};

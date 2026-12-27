import { isString } from '@sniptt/guards';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { APP_APPLY } from '@/app/deployment/constants/app-apply.constant';
import { isSameUniversalIdentifier } from '@/app/is-same-universal-identifier';
import { type LogicFunctionExecutionMode } from '@/app/deployment/types/logic-function-execution-mode.type';
import { withLogicFunctionExecutionMode } from '@/app/deployment/with-logic-function-execution-mode';
import { parseAppPlan } from '@/app/deployment/parse-app-plan';
import { type ToolingBuild } from '@/app/types/tooling-result.type';
import { CliError } from '@/output/cli-error';
import { type ResolvedTarget } from '@/target/types/resolved-target.type';
import { createMetadataClient } from '@/transport/metadata/create-metadata-client';

const withoutResponseContent = (error: unknown) => {
  if (!(error instanceof CliError) || !isPlainObject(error.details)) {
    return error;
  }

  const { body: _body, ...details } = error.details;

  return new CliError({
    code: error.code,
    exitCode: error.exitCode,
    message: error.message,
    hint: error.hint,
    details: { ...details, data: null },
  });
};

const readAppliedActions = ({
  value,
  applicationUniversalIdentifier,
}: {
  value: unknown;
  applicationUniversalIdentifier: string;
}) => {
  try {
    return parseAppPlan({ value, applicationUniversalIdentifier });
  } catch (error) {
    if (error instanceof CliError) {
      return undefined;
    }

    throw error;
  }
};

export const syncAppManifest = async ({
  build,
  inferDeletionFromMissingEntities,
  logicFunctionExecutionMode,
  target,
  signal,
}: {
  build: ToolingBuild;
  inferDeletionFromMissingEntities: boolean | undefined;
  logicFunctionExecutionMode: LogicFunctionExecutionMode;
  target: ResolvedTarget;
  signal: AbortSignal;
}) => {
  const applicationUniversalIdentifier = build.application.universalIdentifier;
  const data = await withLogicFunctionExecutionMode({
    logicFunctionExecutionMode,
    sync: (executionModeArgs) =>
      createMetadataClient({
        target,
        signal,
        timeoutMilliseconds: APP_APPLY.SYNC_TIMEOUT_MILLISECONDS,
      }).mutation({
        __name: 'SyncApplication',
        syncApplication: {
          __args: {
            manifest: build.manifest,
            ...(isDefined(inferDeletionFromMissingEntities) && {
              inferDeletionFromMissingEntities,
            }),
            ...executionModeArgs,
          },
          applicationUniversalIdentifier: true,
          actions: true,
        },
      }),
  }).catch((error: unknown) => {
    throw withoutResponseContent(error);
  });
  const acknowledgement = data?.syncApplication;

  if (
    !isPlainObject(acknowledgement) ||
    !isString(acknowledgement.applicationUniversalIdentifier) ||
    !isSameUniversalIdentifier({
      value: acknowledgement.applicationUniversalIdentifier,
      universalIdentifier: applicationUniversalIdentifier,
    })
  ) {
    throw new CliError({
      code: 'INVALID_RESPONSE',
      message: `The server did not confirm the sync of ${applicationUniversalIdentifier}.`,
    });
  }

  return {
    actions: readAppliedActions({
      value: acknowledgement,
      applicationUniversalIdentifier,
    }),
    acknowledgedUniversalIdentifier:
      acknowledgement.applicationUniversalIdentifier,
  };
};

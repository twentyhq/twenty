import { isNonEmptyString } from '@sniptt/guards';

import { readWorkerDataOrThrow } from '@/app/read-worker-result';
import { parseNullData } from '@/app/parse-tooling-result';
import { runAppWorker } from '@/app/run-app-worker';
import { type ProjectSdk } from '@/app/project/types/project-sdk.type';
import { type TargetCommandContext } from '@/catalog/types/target-command-context.type';
import { CliError } from '@/output/cli-error';
import { createMetadataClient } from '@/transport/metadata/create-metadata-client';

export const fetchAppClientSchema = async ({
  applicationUniversalIdentifier,
  context: { target, signal, output },
}: {
  applicationUniversalIdentifier: string;
  context: TargetCommandContext;
}) => {
  output.progress({ message: 'Fetching the application schema…' });

  const data = await createMetadataClient({ target, signal }).query({
    __name: 'ApplicationCoreGraphqlSchema',
    applicationCoreGraphqlSchema: {
      __args: { applicationUniversalIdentifier },
    },
  });
  const schema = data?.applicationCoreGraphqlSchema;

  if (!isNonEmptyString(schema) || schema.trim().length === 0) {
    throw new CliError({
      code: 'INVALID_RESPONSE',
      message: 'The server did not return an application GraphQL schema.',
    });
  }

  return schema;
};

export const generateAppClientFromSchema = async ({
  appPath,
  schema,
  sdk,
  context: { signal, output, outputMode },
}: {
  appPath: string;
  schema: string;
  sdk: ProjectSdk;
  context: TargetCommandContext;
}) => {
  output.progress({ message: 'Generating the typed API client…' });

  const worker = await runAppWorker({
    request: { type: 'generateSourceClient', appPath, schema },
    signal,
  });
  const { diagnostics } = readWorkerDataOrThrow({
    worker,
    context: { output, outputMode },
    sdkVersion: sdk.version,
    operation: 'generateClient',
    parseData: parseNullData,
  });

  signal.throwIfAborted();

  return diagnostics;
};

export const generateAppClient = async (options: {
  appPath: string;
  applicationUniversalIdentifier: string;
  sdk: ProjectSdk;
  context: TargetCommandContext;
}) =>
  generateAppClientFromSchema({
    ...options,
    schema: await fetchAppClientSchema(options),
  });

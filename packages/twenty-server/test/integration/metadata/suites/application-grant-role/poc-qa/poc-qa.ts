// App grants Access tab POC QA helper, not meant to merge. Run from packages/twenty-server:
//   npx tsx --tsconfig tsconfig.json test/integration/metadata/suites/application-grant-role/poc-qa/poc-qa.ts <install 1.0.0|install 2.0.0|uninstall|read pets|token>
import path from 'node:path';

import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { createAppTarball } from 'test/integration/metadata/suites/application/utils/create-app-tarball.util';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

const SERVER_URL = process.env.SERVER_URL ?? 'http://localhost:3000';
const FRONT_ORIGIN = process.env.FRONT_ORIGIN ?? 'http://localhost:3001';
const ADMIN_EMAIL = 'tim@apple.dev';
const APPLE_WORKSPACE_ID = '20202020-1c25-4d02-bf25-6aeccf7ea419';
const APPLICATION_UNIVERSAL_IDENTIFIER =
  process.env.POC_APP_UID ?? '6a1f0c52-7d3e-4c1b-9a43-2b7d5e8f9c10';
const REQUESTED_ROLE_UNIVERSAL_IDENTIFIER =
  process.env.POC_ROLE_UID ?? '0c3b9e71-52d4-4f6a-8e2b-1a9c7d6e5f40';

const seeObject = (objectUniversalIdentifier: string) => ({
  objectUniversalIdentifier,
  canReadAllRecords: true,
});

const REQUESTED_OBJECTS_BY_VERSION: Record<
  string,
  ReturnType<typeof seeObject>[]
> = {
  '1.0.0': [
    seeObject(STANDARD_OBJECTS.person.universalIdentifier),
    seeObject(STANDARD_OBJECTS.company.universalIdentifier),
  ],
  '2.0.0': [
    seeObject(STANDARD_OBJECTS.person.universalIdentifier),
    seeObject(STANDARD_OBJECTS.opportunity.universalIdentifier),
  ],
  '3.0.0': [
    seeObject(STANDARD_OBJECTS.person.universalIdentifier),
    seeObject(STANDARD_OBJECTS.opportunity.universalIdentifier),
    seeObject(STANDARD_OBJECTS.note.universalIdentifier),
  ],
};

const graphql = async ({
  endpoint,
  token,
  query,
  variables = {},
}: {
  endpoint: '/metadata' | '/graphql';
  token?: string;
  query: string;
  variables?: Record<string, unknown>;
}) => {
  const response = await fetch(`${SERVER_URL}${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token !== undefined ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ query, variables }),
  });

  return response.json();
};

const loginAsAdmin = async (): Promise<string> => {
  const loginTokenResponse = await graphql({
    endpoint: '/metadata',
    query: `mutation($email: String!, $password: String!, $origin: String!) {
      getLoginTokenFromCredentials(email: $email, password: $password, origin: $origin) {
        loginToken { token }
      }
    }`,
    variables: {
      email: ADMIN_EMAIL,
      password: ADMIN_EMAIL,
      origin: FRONT_ORIGIN,
    },
  });
  const loginToken =
    loginTokenResponse.data?.getLoginTokenFromCredentials?.loginToken?.token;

  if (loginToken === undefined) {
    throw new Error(`Login failed: ${JSON.stringify(loginTokenResponse)}`);
  }

  const tokensResponse = await graphql({
    endpoint: '/metadata',
    query: `mutation($loginToken: String!, $origin: String!) {
      getAuthTokensFromLoginToken(loginToken: $loginToken, origin: $origin) {
        tokens { accessOrWorkspaceAgnosticToken { token } }
      }
    }`,
    variables: { loginToken, origin: FRONT_ORIGIN },
  });

  return tokensResponse.data.getAuthTokensFromLoginToken.tokens
    .accessOrWorkspaceAgnosticToken.token;
};

const buildTarball = (version: string) =>
  createAppTarball({
    'manifest.json': JSON.stringify(
      ((manifest) => ({
        ...manifest,
        application: { ...manifest.application, displayName: 'Lead enricher' },
      }))(
        buildBaseManifest({
          appId: APPLICATION_UNIVERSAL_IDENTIFIER,
          roleId: REQUESTED_ROLE_UNIVERSAL_IDENTIFIER,
          overrides: {
            roles: [
              {
                universalIdentifier: REQUESTED_ROLE_UNIVERSAL_IDENTIFIER,
                label: 'Lead enricher requested role',
                canBeAssignedToUsers: false,
                canBeAssignedToApiKeys: false,
                canBeAssignedToAgents: false,
                recordsPermissions: {
                  objects: REQUESTED_OBJECTS_BY_VERSION[version],
                },
              },
            ],
          },
        }),
      ),
    ),
    'package.json': JSON.stringify({ name: 'lead-enricher', version }),
  });

const install = async (version: string) => {
  if (REQUESTED_OBJECTS_BY_VERSION[version] === undefined) {
    throw new Error(
      `Unknown version ${version}, use one of ${Object.keys(REQUESTED_OBJECTS_BY_VERSION).join(', ')}`,
    );
  }

  const token = await loginAsAdmin();
  const form = new FormData();

  form.append(
    'operations',
    JSON.stringify({
      query: `mutation($file: Upload!, $universalIdentifier: String) {
        uploadAppTarball(file: $file, universalIdentifier: $universalIdentifier) { id }
      }`,
      variables: {
        file: null,
        universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      },
    }),
  );
  form.append('map', JSON.stringify({ 0: ['variables.file'] }));
  form.append(
    '0',
    new Blob([new Uint8Array(await buildTarball(version))], {
      type: 'application/gzip',
    }),
    'app.tar.gz',
  );

  const uploadResponse = await (
    await fetch(`${SERVER_URL}/metadata`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'x-apollo-operation-name': 'UploadAppTarball',
      },
      body: form,
    })
  ).json();

  console.log('upload', JSON.stringify(uploadResponse));

  const installResponse = await graphql({
    endpoint: '/metadata',
    token,
    query: `mutation($universalIdentifier: String!, $version: String) {
      installApplication(universalIdentifier: $universalIdentifier, version: $version) { id }
    }`,
    variables: {
      universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      version,
    },
  });

  console.log('install', JSON.stringify(installResponse));
};

const uninstall = async () =>
  console.log(
    'uninstall',
    JSON.stringify(
      await graphql({
        endpoint: '/metadata',
        token: await loginAsAdmin(),
        query: `mutation($universalIdentifier: String!) {
          uninstallApplication(universalIdentifier: $universalIdentifier)
        }`,
        variables: { universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER },
      }),
    ),
  );

const findApplicationId = async (): Promise<string> => {
  const response = await graphql({
    endpoint: '/metadata',
    token: await loginAsAdmin(),
    query: `query($universalIdentifier: UUID!) {
      findOneApplication(universalIdentifier: $universalIdentifier) { id }
    }`,
    variables: { universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER },
  });

  return response.data.findOneApplication.id;
};

// Signs an application access token with the server's own service, so dist must be built
const mintApplicationToken = async (): Promise<string> => {
  const dist = path.resolve(process.cwd(), 'dist');
  const { CommandFactory } = await import('nest-commander');
  const { CommandModule } = await import(
    path.join(dist, 'command/command.module.js')
  );
  const { ApplicationTokenService } = await import(
    path.join(
      dist,
      'engine/core-modules/auth/token/services/application-token.service.js',
    )
  );
  const app = await CommandFactory.createWithoutRunning(CommandModule, {
    logger: ['error'],
  });
  const { token } = await app
    .get(ApplicationTokenService)
    .generateApplicationAccessToken({
      workspaceId: APPLE_WORKSPACE_ID,
      applicationId: await findApplicationId(),
      expiresIn: '2h',
    });

  await app.close();

  return token;
};

const readAsApplication = async (objectPlural: string) => {
  const response = await graphql({
    endpoint: '/graphql',
    token: await mintApplicationToken(),
    query: `{ ${objectPlural}(first: 5) { edges { node { id } } } }`,
  });

  console.log(
    response.errors
      ? `${objectPlural}: refused (${response.errors.map(({ message }: { message: string }) => message).join(', ')})`
      : `${objectPlural}: ${response.data[objectPlural].edges.length} record(s)`,
  );
};

const [command, argument] = process.argv.slice(2);

const run = async () => {
  switch (command) {
    case 'install':
      return install(argument);
    case 'uninstall':
      return uninstall();
    case 'read':
      return readAsApplication(argument);
    case 'token':
      return console.log(await mintApplicationToken());
    default:
      throw new Error(
        'Usage: poc-qa.ts install <version> | uninstall | read <objectPlural> | token',
      );
  }
};

run()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

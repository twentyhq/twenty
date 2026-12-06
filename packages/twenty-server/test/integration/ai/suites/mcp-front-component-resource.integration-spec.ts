import request from 'supertest';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { findOneApplication } from 'test/integration/metadata/suites/application/utils/find-one-application.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { uploadApplicationFile } from 'test/integration/metadata/suites/application/utils/upload-application-file.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { generateApplicationTokenPair } from 'test/integration/utils/generate-application-token-pair.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import {
  FRONT_COMPONENT_MCP_APP_SESSION_TOOL_NAME,
  MCP_APP_VIEW_ONLY_RESULT_META_KEY,
} from 'twenty-shared/application';
import { FeatureFlagKey } from 'twenty-shared/types';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';
import { v4 as uuidv4 } from 'uuid';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { type FrontComponentService } from 'src/engine/metadata-modules/front-component/front-component.service';
import { type FrontComponentMcpAppService } from 'src/engine/metadata-modules/front-component/mcp-app/services/front-component-mcp-app.service';

const OWNER_APPLICATION_UNIVERSAL_IDENTIFIER = uuidv4();
const OTHER_APPLICATION_UNIVERSAL_IDENTIFIER = uuidv4();
const FRONT_COMPONENT_UNIVERSAL_IDENTIFIER = uuidv4();
const BUILT_COMPONENT_PATH = 'src/front-components/Greeting.mjs';
const BUILT_COMPONENT_MARKER = 'mcp-app-resource-greeting';
const GREETING_FRONT_COMPONENT = {
  universalIdentifier: FRONT_COMPONENT_UNIVERSAL_IDENTIFIER,
  name: 'Greeting',
  componentName: 'Greeting',
  sourceComponentPath: 'src/front-components/Greeting.tsx',
  builtComponentPath: BUILT_COMPONENT_PATH,
  builtComponentChecksum: 'greeting-checksum',
};

const installApplication = async ({
  applicationUniversalIdentifier,
  name,
  shouldIncludeFrontComponent,
}: {
  applicationUniversalIdentifier: string;
  name: string;
  shouldIncludeFrontComponent: boolean;
}): Promise<string> => {
  await setupApplicationForSync({
    applicationUniversalIdentifier,
    name,
    description: 'Application for MCP App resource reads',
    sourcePath: `mcp-app-resource-${applicationUniversalIdentifier}`,
  });

  if (shouldIncludeFrontComponent) {
    // setupApplicationForSync leaves fake timers on, which stall the upload
    jest.useRealTimers();

    await uploadApplicationFile({
      applicationUniversalIdentifier,
      fileFolder: 'BuiltFrontComponent',
      filePath: BUILT_COMPONENT_PATH,
      fileBuffer: Buffer.from(
        `export default (container) => { container.textContent = '${BUILT_COMPONENT_MARKER}'; };`,
      ),
      filename: 'Greeting.mjs',
      contentType: 'application/javascript',
      expectToFail: false,
    });

    jest.useFakeTimers();
  }

  const manifest = buildBaseManifest({
    appId: applicationUniversalIdentifier,
    roleId: uuidv4(),
  });

  await syncApplication({
    manifest: {
      ...manifest,
      application: { ...manifest.application, displayName: name },
      roles: manifest.roles.map((role) => ({
        ...role,
        label: `MCP App Resource Role ${applicationUniversalIdentifier}`,
      })),
      frontComponents: shouldIncludeFrontComponent
        ? [GREETING_FRONT_COMPONENT]
        : [],
    },
    expectToFail: false,
  });

  const { data } = await findOneApplication({
    input: { universalIdentifier: applicationUniversalIdentifier },
    gqlFields: 'id',
    expectToFail: false,
  });

  return data.findOneApplication.id;
};

const postMcp = ({ body, bearer }: { body: object; bearer: string }) =>
  request(`http://localhost:${APP_PORT}`)
    .post('/mcp')
    .set('Authorization', `Bearer ${bearer}`)
    .set('Content-Type', 'application/json')
    .set('Accept', 'application/json')
    .send(JSON.stringify(body))
    .expect(200);

const readResource = ({ uri, bearer }: { uri: string; bearer: string }) =>
  postMcp({
    body: {
      jsonrpc: '2.0',
      method: 'resources/read',
      params: { uri },
      id: 'resource-read',
    },
    bearer,
  });

const fetchModule = (moduleUrl: URL) =>
  request(`http://localhost:${APP_PORT}`)
    .get(moduleUrl.pathname + moduleUrl.search)
    .set('Origin', 'https://sandbox.mcp-host.example')
    .buffer(true)
    .parse((response, callback) => {
      const chunks: Buffer[] = [];

      response.on('data', (chunk) => chunks.push(chunk));
      response.on('end', () =>
        callback(null, Buffer.concat(chunks).toString()),
      );
    });

const withMcpAppsDisabled = async (run: () => Promise<void>) => {
  await updateFeatureFlag({
    featureFlag: FeatureFlagKey.IS_MCP_APPS_ENABLED,
    value: false,
    expectToFail: false,
  });

  try {
    await run();
  } finally {
    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_MCP_APPS_ENABLED,
      value: true,
      expectToFail: false,
    });
  }
};

describe('MCP front component resource (integration)', () => {
  let frontComponentId: string;
  let resourceUri: string;
  let otherApplicationToken: string;
  let componentUrl: URL;

  beforeAll(async () => {
    await installApplication({
      applicationUniversalIdentifier: OWNER_APPLICATION_UNIVERSAL_IDENTIFIER,
      name: 'MCP App Greeting',
      shouldIncludeFrontComponent: true,
    });

    const otherApplicationId = await installApplication({
      applicationUniversalIdentifier: OTHER_APPLICATION_UNIVERSAL_IDENTIFIER,
      name: 'MCP App Bystander',
      shouldIncludeFrontComponent: false,
    });

    const [frontComponent] = await globalThis.testDataSource.query<
      { id: string }[]
    >(
      `SELECT id FROM core."frontComponent"
       WHERE "universalIdentifier" = $1 AND "workspaceId" = $2`,
      [FRONT_COMPONENT_UNIVERSAL_IDENTIFIER, SEED_APPLE_WORKSPACE_ID],
    );

    assertIsDefinedOrThrow(frontComponent);
    frontComponentId = frontComponent.id;
    resourceUri = `ui://front-components/${frontComponentId}`;

    const otherTokenPair = await generateApplicationTokenPair({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      applicationId: otherApplicationId,
    });

    otherApplicationToken = otherTokenPair.applicationAccessToken.token;

    jest.useRealTimers();

    // The session tool hands this URL to the view; reading it here keeps the module route under test on its own
    componentUrl = new URL(
      await getAppProviderByClassName<FrontComponentMcpAppService>(
        'FrontComponentMcpAppService',
      ).buildFrontComponentUrl({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        frontComponent: await getAppProviderByClassName<FrontComponentService>(
          'FrontComponentService',
        ).findByIdOrThrow(frontComponentId, SEED_APPLE_WORKSPACE_ID),
      }),
    );
  }, 120_000);

  afterAll(async () => {
    for (const applicationUniversalIdentifier of [
      OWNER_APPLICATION_UNIVERSAL_IDENTIFIER,
      OTHER_APPLICATION_UNIVERSAL_IDENTIFIER,
    ]) {
      await cleanupApplicationAndAppRegistration({
        applicationUniversalIdentifier,
      });
    }
  });

  describe('resources/read', () => {
    it('should serve a document that loads the front runtime, without the component code', async () => {
      const response = await readResource({
        uri: resourceUri,
        bearer: API_KEY_ACCESS_TOKEN,
      });

      expect(response.body.error).toBeUndefined();
      expect(response.body.result.contents).toHaveLength(1);

      const [contents] = response.body.result.contents;

      expect(contents).toMatchObject({
        uri: resourceUri,
        mimeType: 'text/html;profile=mcp-app',
      });

      const runtimeUrl = new URL(
        /<script defer src="([^"]+)"><\/script>/.exec(contents.text)?.[1] ?? '',
      );

      expect(runtimeUrl.pathname).toBe(
        '/assets/front-component-mcp-app-runtime.js',
      );
      expect(contents._meta.ui.csp.resourceDomains).toEqual(
        expect.arrayContaining([runtimeUrl.origin, componentUrl.origin]),
      );
      expect(contents._meta.ui.csp.connectDomains).toContain(
        componentUrl.origin,
      );
      expect(contents.text).toContain(frontComponentId);
      expect(contents.text).not.toContain(BUILT_COMPONENT_MARKER);
    });

    it('should report a component the caller cannot reach as missing', async () => {
      const response = await readResource({
        uri: resourceUri,
        bearer: otherApplicationToken,
      });

      expect(response.body.error).toMatchObject({
        code: -32602,
        data: { uri: resourceUri },
      });
    });

    it('should serve neither the template nor the component while MCP Apps are off', async () => {
      await withMcpAppsDisabled(async () => {
        const templates = await postMcp({
          body: {
            jsonrpc: '2.0',
            method: 'resources/templates/list',
            id: 'resource-templates',
          },
          bearer: API_KEY_ACCESS_TOKEN,
        });

        expect(templates.body.result.resourceTemplates).toEqual([]);

        const response = await readResource({
          uri: resourceUri,
          bearer: API_KEY_ACCESS_TOKEN,
        });

        expect(response.body.error).toMatchObject({
          code: -32602,
          data: { uri: resourceUri },
        });
      });
    });
  });

  describe('session tool', () => {
    it('should open a session whose component URL serves the component', async () => {
      const response = await postMcp({
        body: {
          jsonrpc: '2.0',
          method: 'tools/call',
          params: {
            name: FRONT_COMPONENT_MCP_APP_SESSION_TOOL_NAME,
            arguments: { frontComponentId },
          },
          id: 'session-open',
        },
        bearer: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      });

      expect(response.body.result.isError).toBe(false);
      expect(response.body.result.structuredContent).toBeUndefined();

      const session =
        response.body.result._meta[MCP_APP_VIEW_ONLY_RESULT_META_KEY];

      expect(session).toEqual({
        userId: expect.any(String),
        applicationAccessToken: expect.any(String),
        applicationVariables: {},
        frontComponentUrl: expect.any(String),
      });
      expect(JSON.stringify(response.body.result.content)).not.toContain(
        session.applicationAccessToken,
      );

      const sessionComponentUrl = new URL(session.frontComponentUrl);

      expect(sessionComponentUrl.pathname).toBe(componentUrl.pathname);

      const moduleResponse = await fetchModule(sessionComponentUrl);

      expect(moduleResponse.status).toBe(200);
      expect(moduleResponse.body).toContain(BUILT_COMPONENT_MARKER);
    });
  });

  describe('module route', () => {
    it('should serve the component to any origin, without a session, cached for good', async () => {
      const response = await fetchModule(componentUrl);

      expect(response.status).toBe(200);
      expect(response.body).toContain(BUILT_COMPONENT_MARKER);
      expect(response.headers['content-type']).toBe(
        'text/javascript; charset=utf-8',
      );
      expect(response.headers['access-control-allow-origin']).toBe('*');
      expect(response.headers['cache-control']).toBe(
        'private, max-age=31536000, immutable',
      );
      expect(response.headers['referrer-policy']).toBe('no-referrer');
    });

    it('should serve the current component, uncached, for an outdated version', async () => {
      const outdatedUrl = new URL(componentUrl);

      outdatedUrl.pathname = outdatedUrl.pathname.replace(
        /\/[^/]+\/component\.mjs$/,
        '/outdated/component.mjs',
      );

      const response = await fetchModule(outdatedUrl);

      expect(response.status).toBe(200);
      expect(response.body).toContain(BUILT_COMPONENT_MARKER);
      expect(response.headers['cache-control']).toBe('private, no-store');
    });

    it.each([
      [
        'a tampered token',
        (url: URL) => {
          const token = url.searchParams.get('token') ?? '';

          url.searchParams.set(
            'token',
            `${token.slice(0, -1)}${token.endsWith('A') ? 'B' : 'A'}`,
          );
        },
      ],
      ['no token', (url: URL) => url.searchParams.delete('token')],
      [
        'the token of another component',
        (url: URL) => {
          url.pathname = url.pathname.replace(frontComponentId, uuidv4());
        },
      ],
    ])('should refuse a request with %s', async (_, alterUrl) => {
      const alteredUrl = new URL(componentUrl);

      alterUrl(alteredUrl);

      const response = await fetchModule(alteredUrl);

      expect(response.status).toBe(403);
      expect(response.body).not.toContain(BUILT_COMPONENT_MARKER);
    });

    it.each([
      [
        'a module the component does not load',
        (url: URL) => {
          url.pathname = url.pathname.replace(
            /component\.mjs$/,
            'twenty-client-sdk-core.mjs',
          );
        },
      ],
      [
        'an unknown module',
        (url: URL) => {
          url.pathname = url.pathname.replace(/component\.mjs$/, 'secrets.mjs');
        },
      ],
    ])('should answer not found for %s', async (_, alterUrl) => {
      const alteredUrl = new URL(componentUrl);

      alterUrl(alteredUrl);

      expect((await fetchModule(alteredUrl)).status).toBe(404);
    });

    it('should stop serving the component while MCP Apps are off', async () => {
      await withMcpAppsDisabled(async () => {
        const response = await fetchModule(componentUrl);

        expect(response.status).toBe(404);
        expect(response.body).not.toContain(BUILT_COMPONENT_MARKER);
      });
    });
  });
});

import request from 'supertest';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { findOneApplication } from 'test/integration/metadata/suites/application/utils/find-one-application.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { uploadApplicationFile } from 'test/integration/metadata/suites/application/utils/upload-application-file.util';
import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { generateApplicationTokenPair } from 'test/integration/utils/generate-application-token-pair.util';
import { FeatureFlagKey } from 'twenty-shared/types';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';
import { v4 as uuidv4 } from 'uuid';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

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

const readResource = ({ uri, bearer }: { uri: string; bearer: string }) =>
  request(`http://localhost:${APP_PORT}`)
    .post('/mcp')
    .set('Authorization', `Bearer ${bearer}`)
    .set('Content-Type', 'application/json')
    .set('Accept', 'application/json')
    .send(
      JSON.stringify({
        jsonrpc: '2.0',
        method: 'resources/read',
        params: { uri },
        id: 'resource-read',
      }),
    )
    .expect(200);

describe('MCP front component resource (integration)', () => {
  let resourceUri: string;
  let otherApplicationToken: string;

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
    resourceUri = `ui://front-components/${frontComponent.id}`;

    const otherTokenPair = await generateApplicationTokenPair({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      applicationId: otherApplicationId,
    });

    otherApplicationToken = otherTokenPair.applicationAccessToken.token;

    jest.useRealTimers();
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

  it('should serve the component linked with the runtime as an MCP App document', async () => {
    const response = await readResource({
      uri: resourceUri,
      bearer: API_KEY_ACCESS_TOKEN,
    });

    expect(response.body.error).toBeUndefined();

    const [contents] = response.body.result.contents;

    expect(response.body.result.contents).toHaveLength(1);
    expect(contents).toMatchObject({
      uri: resourceUri,
      mimeType: 'text/html;profile=mcp-app',
      _meta: { ui: { csp: { resourceDomains: [expect.any(String)] } } },
    });

    const [apiOrigin] = contents._meta.ui.csp.resourceDomains;

    expect(contents._meta.ui.csp.connectDomains).toContain(apiOrigin);
    expect(contents.text).toContain(BUILT_COMPONENT_MARKER);
    expect(contents.text).toContain(resourceUri.split('/').pop());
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
    await updateFeatureFlag({
      featureFlag: FeatureFlagKey.IS_MCP_APPS_ENABLED,
      value: false,
      expectToFail: false,
    });

    try {
      const templates = await request(`http://localhost:${APP_PORT}`)
        .post('/mcp')
        .set('Authorization', `Bearer ${API_KEY_ACCESS_TOKEN}`)
        .set('Content-Type', 'application/json')
        .set('Accept', 'application/json')
        .send(
          JSON.stringify({
            jsonrpc: '2.0',
            method: 'resources/templates/list',
            id: 'resource-templates',
          }),
        )
        .expect(200);

      expect(templates.body.result.resourceTemplates).toEqual([]);

      const response = await readResource({
        uri: resourceUri,
        bearer: API_KEY_ACCESS_TOKEN,
      });

      expect(response.body.error).toMatchObject({
        code: -32602,
        data: { uri: resourceUri },
      });
    } finally {
      await updateFeatureFlag({
        featureFlag: FeatureFlagKey.IS_MCP_APPS_ENABLED,
        value: true,
        expectToFail: false,
      });
    }
  });
});

import { executeToolThroughMcp } from 'test/integration/ai/utils/execute-tool-through-mcp.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { buildDefaultObjectManifest } from 'test/integration/metadata/suites/application/utils/build-default-object-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import {
  type ApplicationWithVariable,
  setupApplicationWithVariable,
} from 'test/integration/metadata/suites/application/utils/setup-application-with-variable.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { v4 as uuidv4 } from 'uuid';

const APPLICATION_WITH_DATA_UNIVERSAL_IDENTIFIER = uuidv4();

const findInstalledApplication = async (universalIdentifier: string) => {
  const output = await executeToolThroughMcp<{
    applications: { variables: { key: string; value?: string }[] }[];
  }>({
    toolName: 'list_applications',
    toolArguments: { universalIdentifier },
  });

  return output.result?.applications[0];
};

describe('MCP application change tools (integration)', () => {
  let applicationWithoutData: ApplicationWithVariable;

  beforeAll(async () => {
    applicationWithoutData = await setupApplicationWithVariable({
      name: 'Change tools app without data',
      variableKey: 'DEFAULT_CHANNEL',
      value: '#sales',
    });

    await setupApplicationForSync({
      applicationUniversalIdentifier:
        APPLICATION_WITH_DATA_UNIVERSAL_IDENTIFIER,
      name: 'Change tools app with data',
      description: 'App for testing uninstall refusals',
      sourcePath: 'change-tools-app-with-data',
    });
    await syncApplication({
      manifest: buildBaseManifest({
        appId: APPLICATION_WITH_DATA_UNIVERSAL_IDENTIFIER,
        roleId: uuidv4(),
        overrides: {
          objects: [
            buildDefaultObjectManifest({
              nameSingular: 'changeToolsTicket',
              namePlural: 'changeToolsTickets',
              labelSingular: 'Change tools ticket',
              labelPlural: 'Change tools tickets',
              applicationUniversalIdentifier:
                APPLICATION_WITH_DATA_UNIVERSAL_IDENTIFIER,
            }),
          ],
        },
      }),
      expectToFail: false,
    });
  }, 60000);

  afterAll(async () => {
    for (const applicationUniversalIdentifier of [
      applicationWithoutData.universalIdentifier,
      APPLICATION_WITH_DATA_UNIVERSAL_IDENTIFIER,
    ]) {
      await cleanupApplicationAndAppRegistration({
        applicationUniversalIdentifier,
      });
    }
  });

  it('should change a setting', async () => {
    const { universalIdentifier, variableKey } = applicationWithoutData;

    const output = await executeToolThroughMcp({
      toolName: 'update_application_variable',
      toolArguments: {
        universalIdentifier,
        key: variableKey,
        value: '#revenue',
      },
    });

    expect(output.success).toBe(true);
    expect(
      (await findInstalledApplication(universalIdentifier))?.variables,
    ).toEqual([
      expect.objectContaining({ key: variableKey, value: '#revenue' }),
    ]);
  });

  it('should refuse to uninstall an app that holds data', async () => {
    const output = await executeToolThroughMcp({
      toolName: 'uninstall_application',
      toolArguments: {
        universalIdentifier: APPLICATION_WITH_DATA_UNIVERSAL_IDENTIFIER,
      },
    });

    expect(output).toMatchObject({
      success: false,
      message: expect.stringContaining('deletes data'),
      error: expect.stringContaining('/settings/applications/'),
    });
    expect(
      await findInstalledApplication(
        APPLICATION_WITH_DATA_UNIVERSAL_IDENTIFIER,
      ),
    ).toBeDefined();
  });

  it('should uninstall an app that holds no data', async () => {
    const { universalIdentifier } = applicationWithoutData;

    const output = await executeToolThroughMcp({
      toolName: 'uninstall_application',
      toolArguments: { universalIdentifier },
    });

    expect(output.success).toBe(true);
    expect(await findInstalledApplication(universalIdentifier)).toBeUndefined();
  });
});

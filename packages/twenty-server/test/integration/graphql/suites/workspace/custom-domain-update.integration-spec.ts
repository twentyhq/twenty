import gql from 'graphql-tag';
import { updateWorkspace } from 'test/integration/graphql/utils/update-workspace.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type CustomHostnameDriverFactory } from 'src/engine/core-modules/custom-hostname/custom-hostname-driver.factory';
import { type CustomHostnameDriver } from 'src/engine/core-modules/custom-hostname/drivers/types/custom-hostname-driver.type';
import { type CheckCustomDomainValidRecordsCronJob } from 'src/engine/core-modules/workspace/crons/jobs/check-custom-domain-valid-records.cron.job';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const CURRENT_DOMAIN = 'crm.current-domain.example';
const NEW_DOMAIN = 'crm.new-domain.example';

describe('workspace custom domain update', () => {
  let registeredHostnames: Set<string>;
  let driver: CustomHostnameDriver;
  let initialWorkspace: {
    customDomain: string | null;
    isCustomDomainEnabled: boolean;
    createdAt: Date;
  };

  const readWorkspace = async () => {
    const [workspace] = await global.testDataSource.query(
      'SELECT "customDomain", "isCustomDomainEnabled", "createdAt" FROM core."workspace" WHERE id = $1',
      [SEED_APPLE_WORKSPACE_ID],
    );

    return workspace;
  };

  beforeAll(async () => {
    initialWorkspace = await readWorkspace();
  });

  beforeEach(async () => {
    registeredHostnames = new Set([CURRENT_DOMAIN]);

    driver = {
      findHostnames: async ({ hostname }) =>
        registeredHostnames.has(hostname)
          ? [
              {
                id: hostname,
                hostname,
                certificateCnameRecord: { key: 'key', value: 'value' },
                recordStatuses: { redirection: 'success', ssl: 'success' },
              },
            ]
          : [],
      createHostname: async ({ hostname }) => {
        registeredHostnames.add(hostname);

        return { id: hostname };
      },
      restartHostnameValidation: async () => {},
      deleteHostname: async ({ hostnameId }) => {
        registeredHostnames.delete(hostnameId);
      },
    };

    jest
      .spyOn(
        getAppProviderByClassName<CustomHostnameDriverFactory>(
          'CustomHostnameDriverFactory',
        ),
        'getCurrentDriver',
      )
      .mockImplementation(() => driver);

    await global.testDataSource.query(
      `UPDATE core."workspace" SET "customDomain" = $2, "isCustomDomainEnabled" = true, "createdAt" = now() WHERE id = $1`,
      [SEED_APPLE_WORKSPACE_ID, CURRENT_DOMAIN],
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await global.testDataSource.query(
      'UPDATE core."workspace" SET "customDomain" = $2, "isCustomDomainEnabled" = $3, "createdAt" = $4 WHERE id = $1',
      [
        SEED_APPLE_WORKSPACE_ID,
        initialWorkspace.customDomain,
        initialWorkspace.isCustomDomainEnabled,
        initialWorkspace.createdAt,
      ],
    );
  });

  it('should replace the current domain once the new one is registered', async () => {
    await updateWorkspace({
      data: { customDomain: NEW_DOMAIN },
      expectToFail: false,
    });

    expect(await readWorkspace()).toMatchObject({
      customDomain: NEW_DOMAIN,
      isCustomDomainEnabled: false,
    });
    expect([...registeredHostnames]).toEqual([NEW_DOMAIN]);
  });

  it('should keep the current domain working when the new one is refused', async () => {
    registeredHostnames.add(NEW_DOMAIN);

    await updateWorkspace({
      data: { customDomain: NEW_DOMAIN },
      expectToFail: true,
    });

    expect(await readWorkspace()).toMatchObject({
      customDomain: CURRENT_DOMAIN,
      isCustomDomainEnabled: true,
    });
    expect(registeredHostnames).toContain(CURRENT_DOMAIN);
  });

  it('should succeed when the hostname was created but the reply was lost', async () => {
    driver.createHostname = async ({ hostname }) => {
      registeredHostnames.add(hostname);

      throw new Error('Connection error.');
    };

    await updateWorkspace({
      data: { customDomain: NEW_DOMAIN },
      expectToFail: false,
    });

    expect((await readWorkspace()).customDomain).toBe(NEW_DOMAIN);
  });

  it('should remove the hostname when the domain is cleared', async () => {
    await makeMetadataApiRequest({
      query: gql`
        mutation ClearCustomDomain {
          updateWorkspace(data: { customDomain: null }) {
            id
          }
        }
      `,
    });

    expect((await readWorkspace()).customDomain).toBeNull();
    expect([...registeredHostnames]).toEqual([]);
  });

  it('should disable a domain whose hostname no longer exists, without failing the hourly check', async () => {
    registeredHostnames.clear();

    await getAppProviderByClassName<CheckCustomDomainValidRecordsCronJob>(
      'CheckCustomDomainValidRecordsCronJob',
    ).handle();

    expect((await readWorkspace()).isCustomDomainEnabled).toBe(false);
  });
});

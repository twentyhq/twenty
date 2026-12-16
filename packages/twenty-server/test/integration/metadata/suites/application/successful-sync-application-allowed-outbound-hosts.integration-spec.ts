import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { exportApplication } from 'test/integration/metadata/suites/application/utils/export-application.util';
import { findStoredApplicationAllowedOutboundHosts } from 'test/integration/metadata/suites/application/utils/find-stored-application-allowed-outbound-hosts.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { type Manifest } from 'twenty-shared/application';
import {
  type EachTestingContext,
  eachTestingContextFilter,
} from 'twenty-shared/testing';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const TEST_APP_ID = 'd4a1b2c3-0003-4000-a000-000000000003';
const TEST_ROLE_ID = 'd4a1b2c3-0004-4000-a000-000000000004';

type TestContext = {
  allowedOutboundHosts: string[] | undefined;
  expectedAllowedOutboundHosts: string[] | null;
};

const testCases: EachTestingContext<TestContext>[] = [
  {
    title: 'stores declared hosts and wildcards without duplicates',
    context: {
      allowedOutboundHosts: [
        'us-west-2.recall.ai',
        '*.recall.ai',
        'us-west-2.recall.ai',
      ],
      expectedAllowedOutboundHosts: ['us-west-2.recall.ai', '*.recall.ai'],
    },
  },
  {
    title: 'clears the list once the manifest no longer declares it',
    context: {
      allowedOutboundHosts: undefined,
      expectedAllowedOutboundHosts: null,
    },
  },
  {
    title: 'keeps an empty list, which only allows Twenty',
    context: {
      allowedOutboundHosts: [],
      expectedAllowedOutboundHosts: [],
    },
  },
];

const buildManifest = (
  allowedOutboundHosts: string[] | undefined,
): Manifest => {
  const baseManifest = buildBaseManifest({
    appId: TEST_APP_ID,
    roleId: TEST_ROLE_ID,
  });

  return {
    ...baseManifest,
    application: { ...baseManifest.application, allowedOutboundHosts },
  };
};

describe('Sync application with allowed outbound hosts', () => {
  beforeAll(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: TEST_APP_ID,
      name: 'Allowed Outbound Hosts App',
      description: 'App for testing allowed outbound hosts sync',
      sourcePath: 'test-allowed-outbound-hosts',
    });
  }, 60000);

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: TEST_APP_ID,
    });
  });

  it.each(eachTestingContextFilter(testCases))(
    '$title',
    async ({ context }) => {
      await syncApplication({
        manifest: buildManifest(context.allowedOutboundHosts),
        expectToFail: false,
      });

      expect(
        await findStoredApplicationAllowedOutboundHosts({
          applicationUniversalIdentifier: TEST_APP_ID,
          workspaceId: SEED_APPLE_WORKSPACE_ID,
        }),
      ).toEqual(context.expectedAllowedOutboundHosts);

      const { data } = await exportApplication({
        universalIdentifier: TEST_APP_ID,
        expectToFail: false,
      });

      expect(
        data?.exportApplication.manifest.application.allowedOutboundHosts,
      ).toEqual(context.expectedAllowedOutboundHosts ?? undefined);
    },
    60000,
  );
});

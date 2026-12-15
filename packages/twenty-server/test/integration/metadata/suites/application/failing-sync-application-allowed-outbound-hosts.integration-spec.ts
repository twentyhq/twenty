import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { findStoredApplicationAllowedOutboundHosts } from 'test/integration/metadata/suites/application/utils/find-stored-application-allowed-outbound-hosts.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { type Manifest } from 'twenty-shared/application';
import { MAX_ALLOWED_OUTBOUND_HOSTS } from 'twenty-shared/constants';
import {
  type EachTestingContext,
  eachTestingContextFilter,
} from 'twenty-shared/testing';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const TEST_APP_ID = 'd4a1b2c3-0001-4000-a000-000000000001';
const TEST_ROLE_ID = 'd4a1b2c3-0002-4000-a000-000000000002';

const BASELINE_ALLOWED_OUTBOUND_HOSTS = ['api.example.com'];

type TestContext = {
  allowedOutboundHosts: unknown;
};

const testCases: EachTestingContext<TestContext>[] = [
  {
    title: 'a host list that is not an array',
    context: { allowedOutboundHosts: 'api.example.com' },
  },
  {
    title: 'more hosts than the limit',
    context: {
      allowedOutboundHosts: Array.from(
        { length: MAX_ALLOWED_OUTBOUND_HOSTS + 1 },
        (_, index) => `host-${index}.example.com`,
      ),
    },
  },
  {
    title: 'an uppercase host',
    context: { allowedOutboundHosts: ['API.example.com'] },
  },
  {
    title: 'an IP address',
    context: { allowedOutboundHosts: ['203.0.113.10'] },
  },
  {
    title: 'localhost',
    context: { allowedOutboundHosts: ['localhost'] },
  },
  {
    title: 'a host without a dot',
    context: { allowedOutboundHosts: ['intranet'] },
  },
  {
    title: 'a host with a port',
    context: { allowedOutboundHosts: ['api.example.com:443'] },
  },
  {
    title: 'a URL',
    context: { allowedOutboundHosts: ['https://api.example.com'] },
  },
  {
    title: 'a host with a path',
    context: { allowedOutboundHosts: ['api.example.com/v1'] },
  },
  {
    title: 'a wildcard without its dot',
    context: { allowedOutboundHosts: ['*example.com'] },
  },
  {
    title: 'a wildcard inside the host',
    context: { allowedOutboundHosts: ['api.*.example.com'] },
  },
  {
    title: 'a bare wildcard',
    context: { allowedOutboundHosts: ['*.'] },
  },
  {
    title: 'a non-string entry',
    context: { allowedOutboundHosts: [42] },
  },
  {
    title: 'a null entry',
    context: { allowedOutboundHosts: [null] },
  },
];

const buildManifest = (allowedOutboundHosts: unknown): Manifest => {
  const baseManifest = buildBaseManifest({
    appId: TEST_APP_ID,
    roleId: TEST_ROLE_ID,
  });

  return {
    ...baseManifest,
    application: {
      ...baseManifest.application,
      // Crafted manifests skip the SDK's types and validation.
      allowedOutboundHosts: allowedOutboundHosts as string[],
    },
  };
};

describe('Sync application should fail on invalid allowed outbound hosts', () => {
  beforeAll(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: TEST_APP_ID,
      name: 'Invalid Allowed Outbound Hosts App',
      description: 'App for testing allowed outbound hosts validation',
      sourcePath: 'test-invalid-allowed-outbound-hosts',
    });

    await syncApplication({
      manifest: buildManifest(BASELINE_ALLOWED_OUTBOUND_HOSTS),
      expectToFail: false,
    });

    expect(
      await findStoredApplicationAllowedOutboundHosts({
        applicationUniversalIdentifier: TEST_APP_ID,
        workspaceId: SEED_APPLE_WORKSPACE_ID,
      }),
    ).toEqual(BASELINE_ALLOWED_OUTBOUND_HOSTS);
  }, 60000);

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: TEST_APP_ID,
    });
  });

  it.each(eachTestingContextFilter(testCases))(
    'should refuse a manifest declaring $title',
    async ({ context }) => {
      const { errors } = await syncApplication({
        manifest: buildManifest(context.allowedOutboundHosts),
        expectToFail: true,
      });

      expectOneNotInternalServerErrorSnapshot({ errors });
      expect(
        await findStoredApplicationAllowedOutboundHosts({
          applicationUniversalIdentifier: TEST_APP_ID,
          workspaceId: SEED_APPLE_WORKSPACE_ID,
        }),
      ).toEqual(BASELINE_ALLOWED_OUTBOUND_HOSTS);
    },
    60000,
  );
});

import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import { findOneApplication } from 'test/integration/metadata/suites/application/utils/find-one-application.util';
import { setApplicationPrimaryPublicDomain } from 'test/integration/metadata/suites/public-domain/utils/set-application-primary-public-domain.util';
import { mockCloudflareConfigured } from 'test/integration/route-trigger/utils/mock-cloudflare-configured.util';
import {
  deletePublicDomains,
  insertPublicDomain,
} from 'test/integration/route-trigger/utils/public-domain-rows.util';
import {
  type EachTestingContext,
  eachTestingContextFilter,
} from 'twenty-shared/testing';
import { isDefined } from 'twenty-shared/utils';
import { v4 as uuidv4 } from 'uuid';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const PUBLIC_DOMAIN = 'failing-primary-public-domain.example.com';

type TestContext = {
  publicDomain?: {
    isValidated: boolean;
    belongsToOtherApplication: boolean;
  };
  isCloudflareConfigured?: boolean;
};

const FAILING_TEST_CASES: EachTestingContext<TestContext>[] = [
  {
    title: 'when the public domain does not exist',
    context: {},
  },
  {
    title: 'when the public domain belongs to another application',
    context: {
      publicDomain: { isValidated: true, belongsToOtherApplication: true },
    },
  },
  {
    title:
      'when the public domain is not validated and Cloudflare is configured',
    context: {
      publicDomain: { isValidated: false, belongsToOtherApplication: false },
      isCloudflareConfigured: true,
    },
  },
];

describe('Application primary public domain should fail', () => {
  let applicationId: string;
  let otherApplicationId: string;
  let cloudflareConfigured:
    | ReturnType<typeof mockCloudflareConfigured>
    | undefined;

  beforeAll(async () => {
    [{ id: applicationId }, { id: otherApplicationId }] =
      await globalThis.testDataSource.query(
        `SELECT id FROM core."application"
         WHERE "workspaceId" = $1
         ORDER BY "createdAt"
         LIMIT 2`,
        [SEED_APPLE_WORKSPACE_ID],
      );
  });

  afterEach(async () => {
    cloudflareConfigured?.mockRestore();
    cloudflareConfigured = undefined;
    await deletePublicDomains([PUBLIC_DOMAIN]);
  });

  it.each(eachTestingContextFilter(FAILING_TEST_CASES))(
    '$title',
    async ({ context: { publicDomain, isCloudflareConfigured } }) => {
      if (isCloudflareConfigured === true) {
        cloudflareConfigured = mockCloudflareConfigured();
      }

      const publicDomainId = isDefined(publicDomain)
        ? await insertPublicDomain({
            domain: PUBLIC_DOMAIN,
            isValidated: publicDomain.isValidated,
            applicationId: publicDomain.belongsToOtherApplication
              ? otherApplicationId
              : applicationId,
          })
        : uuidv4();

      const { errors } = await setApplicationPrimaryPublicDomain({
        expectToFail: true,
        input: { applicationId, publicDomainId },
      });

      const { data } = await findOneApplication({
        expectToFail: false,
        input: { id: applicationId },
        gqlFields: 'primaryPublicDomainId',
      });

      expectOneNotInternalServerErrorSnapshot({ errors });
      expect(data.findOneApplication.primaryPublicDomainId).toBeNull();
    },
  );
});

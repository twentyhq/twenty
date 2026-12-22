import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import { deletePublicDomain } from 'test/integration/metadata/suites/public-domain/utils/delete-public-domain.util';
import { mockCustomHostnameDeletion } from 'test/integration/metadata/suites/public-domain/utils/mock-custom-hostname-deletion.util';
import {
  deletePublicDomains,
  insertPublicDomain,
} from 'test/integration/route-trigger/utils/public-domain-rows.util';
import {
  type EachTestingContext,
  eachTestingContextFilter,
} from 'twenty-shared/testing';

import { SEED_YCOMBINATOR_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const PUBLIC_DOMAIN = 'failing-public-domain-deletion.example.com';

type TestContext = {
  isRegisteredByAnotherWorkspace: boolean;
};

const FAILING_TEST_CASES: EachTestingContext<TestContext>[] = [
  {
    title: 'when the public domain does not exist',
    context: { isRegisteredByAnotherWorkspace: false },
  },
  {
    title: 'when the public domain belongs to another workspace',
    context: { isRegisteredByAnotherWorkspace: true },
  },
];

const countPublicDomains = async (domain: string) => {
  const [{ count }] = await globalThis.testDataSource.query(
    `SELECT COUNT(*)::int AS count FROM core."publicDomain" WHERE domain = $1`,
    [domain],
  );

  return count;
};

describe('Public domain deletion should fail', () => {
  let otherWorkspaceApplicationId: string;
  let customHostnameDeletion: ReturnType<typeof mockCustomHostnameDeletion>;

  beforeAll(async () => {
    [{ id: otherWorkspaceApplicationId }] =
      await globalThis.testDataSource.query(
        `SELECT id FROM core."application" WHERE "workspaceId" = $1 LIMIT 1`,
        [SEED_YCOMBINATOR_WORKSPACE_ID],
      );
  });

  beforeEach(() => {
    customHostnameDeletion = mockCustomHostnameDeletion();
  });

  afterEach(async () => {
    customHostnameDeletion.mockRestore();
    await deletePublicDomains([PUBLIC_DOMAIN]);
  });

  it.each(eachTestingContextFilter(FAILING_TEST_CASES))(
    '$title',
    async ({ context: { isRegisteredByAnotherWorkspace } }) => {
      if (isRegisteredByAnotherWorkspace) {
        await insertPublicDomain({
          domain: PUBLIC_DOMAIN,
          isValidated: true,
          applicationId: otherWorkspaceApplicationId,
          workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
        });
      }

      const { errors } = await deletePublicDomain({
        expectToFail: true,
        input: { domain: PUBLIC_DOMAIN },
      });

      expectOneNotInternalServerErrorSnapshot({ errors });
      expect(customHostnameDeletion).not.toHaveBeenCalled();
      expect(await countPublicDomains(PUBLIC_DOMAIN)).toBe(
        isRegisteredByAnotherWorkspace ? 1 : 0,
      );
    },
  );
});

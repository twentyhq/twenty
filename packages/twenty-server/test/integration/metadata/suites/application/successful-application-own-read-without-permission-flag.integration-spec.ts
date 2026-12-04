import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { findOneApplication } from 'test/integration/metadata/suites/application/utils/find-one-application.util';
import {
  type ApplicationWithVariable,
  setupApplicationWithVariable,
} from 'test/integration/metadata/suites/application/utils/setup-application-with-variable.util';
import { generateAppleAdminApplicationTokenPair } from 'test/integration/utils/generate-apple-admin-application-token-pair.util';
import { generateApplicationTokenPair } from 'test/integration/utils/generate-application-token-pair.util';
import {
  type EachTestingContext,
  eachTestingContextFilter,
} from 'twenty-shared/testing';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

type GlobalTestContext = {
  application: ApplicationWithVariable;
  userBoundToken: string;
  unboundToken: string;
};

type TestContext = {
  token: (globalContext: GlobalTestContext) => string;
};

const applicationTokenTestCases: EachTestingContext<TestContext>[] = [
  {
    title: 'with a user-bound application token',
    context: { token: (globalContext) => globalContext.userBoundToken },
  },
  {
    title: 'with an application token without user binding',
    context: { token: (globalContext) => globalContext.unboundToken },
  },
];

describe('An application without the APPLICATIONS permission flag reading itself', () => {
  let globalTestContext: GlobalTestContext;

  beforeAll(async () => {
    const application = await setupApplicationWithVariable({
      name: 'Application Without Permission Flags',
      variableKey: 'OWN_APPLICATION_VARIABLE',
      permissionFlagUniversalIdentifiers: [],
    });

    const [userBoundTokenPair, unboundTokenPair] = await Promise.all([
      generateAppleAdminApplicationTokenPair({
        applicationId: application.id,
      }),
      generateApplicationTokenPair({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        applicationId: application.id,
      }),
    ]);

    globalTestContext = {
      application,
      userBoundToken: userBoundTokenPair.applicationAccessToken.token,
      unboundToken: unboundTokenPair.applicationAccessToken.token,
    };
  }, 120000);

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier:
        globalTestContext.application.universalIdentifier,
    });
  });

  describe.each(eachTestingContextFilter(applicationTokenTestCases))(
    '$title',
    ({ context }) => {
      it('should read its own application and variables', async () => {
        const { data, errors } = await findOneApplication({
          input: {
            universalIdentifier:
              globalTestContext.application.universalIdentifier,
          },
          gqlFields: `
            id
            applicationVariables {
              key
              value
            }
          `,
          token: context.token(globalTestContext),
          expectToFail: false,
        });

        expect(errors).toBeUndefined();
        expect(data.findOneApplication).toEqual({
          id: globalTestContext.application.id,
          applicationVariables: [
            {
              key: globalTestContext.application.variableKey,
              value: 'initial',
            },
          ],
        });
      });
    },
  );
});

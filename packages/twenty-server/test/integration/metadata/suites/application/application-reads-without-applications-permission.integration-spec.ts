import gql from 'graphql-tag';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { findOneApplication } from 'test/integration/metadata/suites/application/utils/find-one-application.util';
import {
  type ApplicationWithVariable,
  setupApplicationWithVariable,
} from 'test/integration/metadata/suites/application/utils/setup-application-with-variable.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { generateAppleAdminApplicationTokenPair } from 'test/integration/utils/generate-apple-admin-application-token-pair.util';
import { generateApplicationTokenPair } from 'test/integration/utils/generate-application-token-pair.util';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import {
  type EachTestingContext,
  eachTestingContextFilter,
} from 'twenty-shared/testing';

import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

type ApplicationTokens = {
  userBoundToken: string;
  unboundToken: string;
};

type GlobalTestContext = {
  applicationWithoutFlag: ApplicationWithVariable;
  applicationWithFlag: ApplicationWithVariable;
  tokensWithoutFlag: ApplicationTokens;
  tokensWithFlag: ApplicationTokens;
};

type TestContext = {
  token: (tokens: ApplicationTokens) => string;
};

const applicationTokenTestCases: EachTestingContext<TestContext>[] = [
  {
    title: 'with a user-bound application token',
    context: { token: ({ userBoundToken }) => userBoundToken },
  },
  {
    title: 'with an application token without user binding',
    context: { token: ({ unboundToken }) => unboundToken },
  },
];

const generateApplicationTokens = async (
  applicationId: string,
): Promise<ApplicationTokens> => {
  const [userBoundTokenPair, unboundTokenPair] = await Promise.all([
    generateAppleAdminApplicationTokenPair({ applicationId }),
    generateApplicationTokenPair({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      applicationId,
    }),
  ]);

  return {
    userBoundToken: userBoundTokenPair.applicationAccessToken.token,
    unboundToken: unboundTokenPair.applicationAccessToken.token,
  };
};

const findCurrentWorkspaceApplications = async (token: string) => {
  const response = await makeMetadataApiRequest(
    {
      query: gql`
        query CurrentWorkspaceApplications {
          currentWorkspace {
            installedApplications {
              id
            }
            workspaceCustomApplication {
              id
            }
          }
        }
      `,
    },
    token,
  );

  expect(response.body.errors).toBeUndefined();

  const { installedApplications, workspaceCustomApplication } =
    response.body.data.currentWorkspace;

  return {
    installedApplicationIds: installedApplications.map(
      ({ id }: { id: string }) => id,
    ),
    workspaceCustomApplication,
  };
};

describe('Application reads without the APPLICATIONS permission flag', () => {
  let globalTestContext: GlobalTestContext;

  beforeAll(async () => {
    const [applicationWithoutFlag, applicationWithFlag] = await Promise.all([
      setupApplicationWithVariable({
        name: 'Application Without Applications Flag',
        variableKey: 'APPLICATION_WITHOUT_FLAG_VARIABLE',
        permissionFlagUniversalIdentifiers: [],
      }),
      setupApplicationWithVariable({
        name: 'Application With Applications Flag',
        variableKey: 'APPLICATION_WITH_FLAG_VARIABLE',
        permissionFlagUniversalIdentifiers: [SystemPermissionFlag.APPLICATIONS],
      }),
    ]);

    const [tokensWithoutFlag, tokensWithFlag] = await Promise.all([
      generateApplicationTokens(applicationWithoutFlag.id),
      generateApplicationTokens(applicationWithFlag.id),
    ]);

    globalTestContext = {
      applicationWithoutFlag,
      applicationWithFlag,
      tokensWithoutFlag,
      tokensWithFlag,
    };
  }, 120000);

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier:
        globalTestContext.applicationWithoutFlag.universalIdentifier,
    });
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier:
        globalTestContext.applicationWithFlag.universalIdentifier,
    });
  });

  describe.each(eachTestingContextFilter(applicationTokenTestCases))(
    '$title',
    ({ context }) => {
      it('should let an application without the flag find its own installation', async () => {
        const { applicationWithoutFlag, tokensWithoutFlag } = globalTestContext;

        const { data, errors } = await findOneApplication({
          input: {
            universalIdentifier: applicationWithoutFlag.universalIdentifier,
          },
          gqlFields: `
            id
            applicationVariables {
              key
              value
            }
          `,
          token: context.token(tokensWithoutFlag),
          expectToFail: false,
        });

        expect(errors).toBeUndefined();
        expect(data.findOneApplication).toEqual({
          id: applicationWithoutFlag.id,
          applicationVariables: [
            { key: applicationWithoutFlag.variableKey, value: 'initial' },
          ],
        });
      });

      it('should only list its own installation to an application without the flag', async () => {
        const { applicationWithoutFlag, tokensWithoutFlag } = globalTestContext;

        const { installedApplicationIds, workspaceCustomApplication } =
          await findCurrentWorkspaceApplications(
            context.token(tokensWithoutFlag),
          );

        expect(installedApplicationIds).toEqual([applicationWithoutFlag.id]);
        expect(workspaceCustomApplication).toBeNull();
      });

      it('should list every installation to an application with the flag', async () => {
        const { applicationWithoutFlag, applicationWithFlag, tokensWithFlag } =
          globalTestContext;

        const { installedApplicationIds, workspaceCustomApplication } =
          await findCurrentWorkspaceApplications(context.token(tokensWithFlag));

        expect(installedApplicationIds).toEqual(
          expect.arrayContaining([
            applicationWithoutFlag.id,
            applicationWithFlag.id,
          ]),
        );
        expect(workspaceCustomApplication).not.toBeNull();
      });
    },
  );
});

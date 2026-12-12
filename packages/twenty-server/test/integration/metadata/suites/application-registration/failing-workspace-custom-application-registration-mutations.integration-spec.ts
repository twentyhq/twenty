import { deleteApplicationRegistration } from 'test/integration/metadata/suites/application-registration/utils/delete-application-registration.util';
import { rotateApplicationRegistrationClientSecret } from 'test/integration/metadata/suites/application-registration/utils/rotate-application-registration-client-secret.util';
import { transferApplicationRegistrationOwnership } from 'test/integration/metadata/suites/application-registration/utils/transfer-application-registration-ownership.util';
import {
  type EachTestingContext,
  eachTestingContextFilter,
} from 'twenty-shared/testing';

import { type BaseGraphQLError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

type WorkspaceCustomApplicationRegistrationTestContext = {
  request: (
    applicationRegistrationId: string,
  ) => Promise<{ errors: BaseGraphQLError[] }>;
};

const testCases: EachTestingContext<WorkspaceCustomApplicationRegistrationTestContext>[] =
  [
    {
      title: 'transferApplicationRegistrationOwnership',
      context: {
        request: (applicationRegistrationId) =>
          transferApplicationRegistrationOwnership({
            input: {
              applicationRegistrationId,
              targetWorkspaceSubdomain: 'yc',
            },
            expectToFail: true,
          }),
      },
    },
    {
      title: 'rotateApplicationRegistrationClientSecret',
      context: {
        request: (applicationRegistrationId) =>
          rotateApplicationRegistrationClientSecret({
            input: { id: applicationRegistrationId },
            expectToFail: true,
          }),
      },
    },
    {
      title: 'deleteApplicationRegistration',
      context: {
        request: (applicationRegistrationId) =>
          deleteApplicationRegistration({
            input: { id: applicationRegistrationId },
            expectToFail: true,
          }),
      },
    },
  ];

const findApplicationRegistrationState = async (
  applicationRegistrationId: string,
): Promise<{ workspaceId: string; oAuthClientSecretHash: string | null }> => {
  const [row] = await globalThis.testDataSource.query(
    `SELECT "workspaceId", "oAuthClientSecretHash" FROM core."applicationRegistration" WHERE id = $1`,
    [applicationRegistrationId],
  );

  return row;
};

describe('Workspace custom application registration mutations should fail', () => {
  let applicationRegistrationId: string;

  beforeAll(async () => {
    const [row] = await globalThis.testDataSource.query(
      `SELECT application."applicationRegistrationId"
       FROM core.workspace workspace
       JOIN core.application application
         ON application.id = workspace."workspaceCustomApplicationId"
       WHERE workspace.id = $1`,
      [SEED_APPLE_WORKSPACE_ID],
    );

    applicationRegistrationId = row.applicationRegistrationId;
  });

  it.each(eachTestingContextFilter(testCases))(
    'should refuse $title and leave the registration untouched',
    async ({ context }) => {
      const stateBefore = await findApplicationRegistrationState(
        applicationRegistrationId,
      );

      const { errors } = await context.request(applicationRegistrationId);

      expect(errors).toHaveLength(1);
      expect(errors[0].extensions.code).toBe('BAD_USER_INPUT');
      expect(
        await findApplicationRegistrationState(applicationRegistrationId),
      ).toEqual(stateBefore);
      expect(stateBefore.workspaceId).toBe(SEED_APPLE_WORKSPACE_ID);
    },
  );
});

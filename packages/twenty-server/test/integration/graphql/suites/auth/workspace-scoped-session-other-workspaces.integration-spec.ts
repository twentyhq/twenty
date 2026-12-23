import gql from 'graphql-tag';
import { signUpInNewWorkspace } from 'test/integration/graphql/utils/sign-up-in-new-workspace.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';

import { type AvailableWorkspace } from 'src/engine/core-modules/auth/dto/available-workspaces.dto';
import { ErrorCode } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { AUTH_PRINCIPAL_REFUSED_MESSAGE } from 'src/engine/guards/constants/auth-principal-refused-message.constant';
import { SEED_YCOMBINATOR_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

describe('Workspace-scoped session reaching other workspaces (integration)', () => {
  it('should list the other workspaces without login tokens', async () => {
    const response = await makeMetadataApiRequest(
      {
        query: gql`
          query CurrentUserAvailableWorkspacesForSignIn {
            currentUser {
              availableWorkspaces {
                availableWorkspacesForSignIn {
                  id
                  loginToken
                }
              }
            }
          }
        `,
      },
      APPLE_JONY_MEMBER_ACCESS_TOKEN,
    );

    expect(response.body.errors).toBeUndefined();

    const availableWorkspacesForSignIn: AvailableWorkspace[] =
      response.body.data.currentUser.availableWorkspaces
        .availableWorkspacesForSignIn;

    expect(availableWorkspacesForSignIn).toContainEqual(
      expect.objectContaining({ id: SEED_YCOMBINATOR_WORKSPACE_ID }),
    );

    for (const availableWorkspace of availableWorkspacesForSignIn) {
      expect(availableWorkspace.loginToken).toBeNull();
    }
  });

  it('should refuse to create a new workspace', async () => {
    const { errors } = await signUpInNewWorkspace({
      accessToken: APPLE_JONY_MEMBER_ACCESS_TOKEN,
      expectToFail: true,
    });

    expect(errors).toHaveLength(1);
    expect(errors[0].extensions.code).toBe(ErrorCode.FORBIDDEN);
    expect(errors[0].message).toBe(AUTH_PRINCIPAL_REFUSED_MESSAGE);
  });
});

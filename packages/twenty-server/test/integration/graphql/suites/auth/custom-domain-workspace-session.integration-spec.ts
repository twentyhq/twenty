import { randomUUID } from 'crypto';

import gql from 'graphql-tag';
import { signUpInNewWorkspace } from 'test/integration/graphql/utils/sign-up-in-new-workspace.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';

import { type CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { type AvailableWorkspace } from 'src/engine/core-modules/auth/dto/available-workspaces.dto';
import { ErrorCode } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import {
  SEED_APPLE_WORKSPACE_ID,
  SEED_YCOMBINATOR_WORKSPACE_ID,
} from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const setAppleCustomDomain = async ({
  customDomain,
  isCustomDomainEnabled,
}: Pick<WorkspaceEntity, 'customDomain' | 'isCustomDomainEnabled'>) => {
  await getCoreRepository<WorkspaceEntity>(WorkspaceEntity).update(
    { id: SEED_APPLE_WORKSPACE_ID },
    { customDomain, isCustomDomainEnabled },
  );

  await getAppProviderByClassName<CoreEntityCacheService>(
    'CoreEntityCacheService',
  ).invalidate('workspaceEntity', SEED_APPLE_WORKSPACE_ID);
};

const findAvailableWorkspacesForSignIn = async (): Promise<
  AvailableWorkspace[]
> => {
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

  return response.body.data.currentUser.availableWorkspaces
    .availableWorkspacesForSignIn;
};

describe('Session on a workspace served on a custom domain (integration)', () => {
  let originalAppleDomain: Pick<
    WorkspaceEntity,
    'customDomain' | 'isCustomDomainEnabled'
  >;

  beforeAll(async () => {
    originalAppleDomain = await getCoreRepository<WorkspaceEntity>(
      WorkspaceEntity,
    ).findOneOrFail({
      where: { id: SEED_APPLE_WORKSPACE_ID },
      select: { customDomain: true, isCustomDomainEnabled: true },
    });
  });

  afterEach(async () => {
    await setAppleCustomDomain(originalAppleDomain);
  });

  it('should get login tokens for the other workspaces without a custom domain', async () => {
    const availableWorkspacesForSignIn =
      await findAvailableWorkspacesForSignIn();

    expect(availableWorkspacesForSignIn).toContainEqual(
      expect.objectContaining({
        id: SEED_YCOMBINATOR_WORKSPACE_ID,
        loginToken: expect.any(String),
      }),
    );
  });

  describe('with a custom domain', () => {
    beforeEach(async () => {
      await setAppleCustomDomain({
        customDomain: `crm-${randomUUID().slice(0, 8)}.example.com`,
        isCustomDomainEnabled: true,
      });
    });

    it('should still list the other workspaces without login tokens', async () => {
      const availableWorkspacesForSignIn =
        await findAvailableWorkspacesForSignIn();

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
    });
  });
});

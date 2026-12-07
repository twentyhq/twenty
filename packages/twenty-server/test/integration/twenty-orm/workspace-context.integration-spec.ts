import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { type WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { WorkspaceCacheExceptionCode } from 'src/engine/workspace-cache/exceptions/workspace-cache.exception';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

describe('Measured workspace context loading', () => {
  let workspaceOrmManager: WorkspaceOrmManager;

  beforeAll(() => {
    workspaceOrmManager = getAppProviderByClassName('WorkspaceOrmManager');
  });

  it.each([false, true])(
    'opens a repository with the context returned by the measurement callback (lite=%s)',
    async (lite) => {
      const measuredObjectMaps: Record<string, string>[] = [];
      const repository = await workspaceOrmManager.executeInWorkspaceContext(
        () => workspaceOrmManager.getRepository('company'),
        buildSystemAuthContext(SEED_APPLE_WORKSPACE_ID),
        {
          lite,
          measureContextLoad: async (load) => {
            const context = await load();
            const objectIdByNameSingular = {
              ...context.objectIdByNameSingular,
            };

            measuredObjectMaps.push(objectIdByNameSingular);

            return { ...context, objectIdByNameSingular };
          },
        },
      );

      expect(measuredObjectMaps).toHaveLength(1);
      expect(repository.internalContext.objectIdByNameSingular).toBe(
        measuredObjectMaps[0],
      );
      expect(repository.internalContext.objectIdByNameSingular.company).toEqual(
        expect.any(String),
      );
      const loadedIndexes = Object.keys(
        repository.internalContext.flatIndexMaps.byUniversalIdentifier,
      );
      expect(loadedIndexes.length > 0).toBe(!lite);
    },
  );

  it('propagates a context load failure before running the operation', async () => {
    const operation = jest.fn();

    await expect(
      workspaceOrmManager.executeInWorkspaceContext(
        operation,
        buildSystemAuthContext('invalid-workspace-id'),
        { measureContextLoad: (load) => load() },
      ),
    ).rejects.toMatchObject({
      code: WorkspaceCacheExceptionCode.INVALID_PARAMETERS,
    });

    expect(operation).not.toHaveBeenCalled();
  });
});

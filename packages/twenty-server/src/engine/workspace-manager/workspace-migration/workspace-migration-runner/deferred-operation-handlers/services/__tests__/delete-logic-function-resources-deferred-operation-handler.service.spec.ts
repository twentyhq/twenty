import { FileFolder } from 'twenty-shared/types';

import { type FlatApplicationCacheMaps } from 'src/engine/core-modules/application/types/flat-application-cache-maps.type';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';
import { DeleteLogicFunctionResourcesDeferredOperationHandlerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/deferred-operation-handlers/services/delete-logic-function-resources-deferred-operation-handler.service';

const WORKSPACE_ID = '20202020-0000-4000-8000-000000000001';
const APPLICATION_UNIVERSAL_IDENTIFIER = '20202020-0000-4000-8000-000000000002';
const OWNING_APPLICATION_ID = '20202020-0000-4000-8000-000000000003';
const REINSTALLED_APPLICATION_ID = '20202020-0000-4000-8000-000000000004';
const BUILT_HANDLER_PATH = 'src/logic-functions/test-function.function.mjs';

const flatLogicFunction = {
  id: '20202020-0000-4000-8000-000000000005',
  applicationId: OWNING_APPLICATION_ID,
  builtHandlerPath: BUILT_HANDLER_PATH,
} as FlatLogicFunction;

const buildFlatApplicationMaps = (
  applicationId: string,
): FlatApplicationCacheMaps => ({
  byId: {
    [applicationId]: {
      id: applicationId,
      universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      deletedAt: null,
    } as FlatApplication,
  },
  idByUniversalIdentifier: {
    [APPLICATION_UNIVERSAL_IDENTIFIER]: applicationId,
  },
});

const runDeletion = async (installedApplicationId: string) => {
  const fileStorageService = {
    deleteFolder: jest.fn().mockResolvedValue(undefined),
    deleteFile: jest.fn().mockResolvedValue(undefined),
  };
  const workspaceCacheService = {
    getOrRecompute: jest.fn().mockResolvedValue({
      flatApplicationMaps: buildFlatApplicationMaps(installedApplicationId),
    }),
  };
  const logicFunctionDriver = {
    delete: jest.fn().mockResolvedValue(undefined),
  };

  const handler =
    new DeleteLogicFunctionResourcesDeferredOperationHandlerService(
      fileStorageService as never,
      workspaceCacheService as never,
      { getCurrentDriver: () => logicFunctionDriver } as never,
    );

  const outcome = await handler.execute({
    workspaceId: WORKSPACE_ID,
    applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    payload: { flatLogicFunction },
    attempt: 1,
  } as never);

  return { outcome, fileStorageService, logicFunctionDriver };
};

describe('DeleteLogicFunctionResourcesDeferredOperationHandlerService', () => {
  it('should delete the built handler and sources of the application that owned the function', async () => {
    const { outcome, fileStorageService, logicFunctionDriver } =
      await runDeletion(OWNING_APPLICATION_ID);

    expect(outcome).toBe('completed');
    expect(fileStorageService.deleteFile).toHaveBeenCalledWith({
      workspaceId: WORKSPACE_ID,
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      applicationId: OWNING_APPLICATION_ID,
      fileFolder: FileFolder.BuiltLogicFunction,
      resourcePath: BUILT_HANDLER_PATH,
    });
    expect(fileStorageService.deleteFolder).toHaveBeenCalledWith({
      workspaceId: WORKSPACE_ID,
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      fileFolder: FileFolder.Source,
      folderPath: flatLogicFunction.id,
    });
    expect(logicFunctionDriver.delete).toHaveBeenCalledWith(flatLogicFunction);
  });

  it('should leave the files of an application reinstalled under the same universal identifier', async () => {
    const { outcome, fileStorageService, logicFunctionDriver } =
      await runDeletion(REINSTALLED_APPLICATION_ID);

    expect(outcome).toBe('completed');
    expect(fileStorageService.deleteFile).not.toHaveBeenCalled();
    expect(fileStorageService.deleteFolder).not.toHaveBeenCalled();
    expect(logicFunctionDriver.delete).toHaveBeenCalledWith(flatLogicFunction);
  });
});

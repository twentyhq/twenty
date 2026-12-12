import { createOneLogicFunction } from 'test/integration/metadata/suites/logic-function/utils/create-logic-function.util';
import { deleteLogicFunction } from 'test/integration/metadata/suites/logic-function/utils/delete-logic-function.util';
import { executeLogicFunction } from 'test/integration/metadata/suites/logic-function/utils/execute-logic-function.util';
import { updateLogicFunctionSource } from 'test/integration/metadata/suites/logic-function/utils/update-logic-function-source.util';
import { createOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/create-one-object-metadata.util';
import { deleteOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/delete-one-object-metadata.util';
import { buildUniqueMetadataName } from 'test/integration/sdk-client/utils/build-unique-metadata-name.util';
import { downloadSdkClientCoreModule } from 'test/integration/sdk-client/utils/download-sdk-client-core-module.util';
import { findApplicationSdkClientChecksums } from 'test/integration/sdk-client/utils/find-application-sdk-client-checksums.util';
import { findWorkspaceCustomApplicationIdentifiers } from 'test/integration/sdk-client/utils/find-workspace-custom-application-identifiers.util';
import { loadSdkClientCoreModule } from 'test/integration/sdk-client/utils/load-sdk-client-core-module.util';
import { typeCheckRecordCountComponent } from 'test/integration/sdk-client/utils/type-check-record-count-component.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { waitForDeferredWorkspaceOperationsOrThrow } from 'test/integration/utils/wait-for-deferred-workspace-operations-or-throw.util';

import { type SdkClientArchiveBuilderFactory } from 'src/engine/core-modules/sdk-client/sdk-client-archive-builder.factory';
import { LogicFunctionExecutionStatus } from 'src/engine/metadata-modules/logic-function/dtos/logic-function-execution-result.dto';

const RECORD_COUNT_QUERY_FUNCTION_CODE = `import { generateQueryOp } from 'twenty-client-sdk/core';

export const main = async (params: { namePlural: string }): Promise<object> => ({
  query: generateQueryOp({ [params.namePlural]: { totalCount: true } }).query,
});`;

describe('SDK client after a workspace schema change', () => {
  let application: Awaited<
    ReturnType<typeof findWorkspaceCustomApplicationIdentifiers>
  >;
  const createdObjectIds: string[] = [];
  const createdLogicFunctionIds: string[] = [];

  const createObjectInSettings = async (): Promise<string> => {
    const nameSingular = buildUniqueMetadataName('sdkRefreshProbe');
    const namePlural = `${nameSingular}s`;

    const { data } = await createOneObjectMetadata({
      input: {
        nameSingular,
        namePlural,
        labelSingular: nameSingular,
        labelPlural: namePlural,
        icon: 'IconTicket',
      },
      gqlFields: 'id',
      expectToFail: false,
    });

    createdObjectIds.push(data.createOneObject.id);
    await waitForDeferredWorkspaceOperationsOrThrow();

    return namePlural;
  };

  // The front asks for the checksum first, then downloads the module it names.
  const downloadCoreModuleAsTheFrontDoes = async () => {
    const checksums = await findApplicationSdkClientChecksums(
      application.applicationId,
    );
    const response = await downloadSdkClientCoreModule({
      applicationId: application.applicationId,
      checksum: checksums?.core,
    });

    expect(response.status).toBe(200);

    return loadSdkClientCoreModule(response.text);
  };

  const createRecordCountQueryFunction = async (): Promise<string> => {
    const { data } = await createOneLogicFunction({
      input: { name: 'SDK client refresh probe' },
      expectToFail: false,
    });
    const logicFunctionId = data.createOneLogicFunction.id;

    createdLogicFunctionIds.push(logicFunctionId);

    await updateLogicFunctionSource({
      input: {
        id: logicFunctionId,
        update: { sourceHandlerCode: RECORD_COUNT_QUERY_FUNCTION_CODE },
      },
      expectToFail: false,
    });

    return logicFunctionId;
  };

  const executeRecordCountQueryFunction = async ({
    logicFunctionId,
    namePlural,
  }: {
    logicFunctionId: string;
    namePlural: string;
  }) => {
    const { data } = await executeLogicFunction({
      input: { id: logicFunctionId, payload: { namePlural } },
      expectToFail: false,
    });

    return data.executeOneLogicFunction;
  };

  beforeAll(async () => {
    application = await findWorkspaceCustomApplicationIdentifiers();
  });

  afterAll(async () => {
    for (const logicFunctionId of createdLogicFunctionIds) {
      await deleteLogicFunction({
        input: { id: logicFunctionId },
        expectToFail: false,
      });
    }

    for (const objectId of createdObjectIds) {
      await deleteOneObjectMetadata({
        input: { idToDelete: objectId },
        expectToFail: false,
      });
    }

    await waitForDeferredWorkspaceOperationsOrThrow();
  });

  it('lets a logic function query an object created after its SDK layer was built', async () => {
    const logicFunctionId = await createRecordCountQueryFunction();

    expect(
      await executeRecordCountQueryFunction({
        logicFunctionId,
        namePlural: 'people',
      }),
    ).toMatchObject({ status: LogicFunctionExecutionStatus.SUCCESS });

    const namePlural = await createObjectInSettings();

    expect(
      await executeRecordCountQueryFunction({ logicFunctionId, namePlural }),
    ).toMatchObject({
      status: LogicFunctionExecutionStatus.SUCCESS,
      data: { query: expect.stringContaining(namePlural) },
    });
  }, 180_000);

  it('serves the front a client that knows an object created since it was built', async () => {
    await downloadCoreModuleAsTheFrontDoes();

    const namePlural = await createObjectInSettings();

    const { generateQueryOp } = await downloadCoreModuleAsTheFrontDoes();

    if (typeof generateQueryOp !== 'function') {
      throw new Error('The served client does not export generateQueryOp');
    }

    expect(
      generateQueryOp({ [namePlural]: { totalCount: true } }),
    ).toMatchObject({ query: expect.stringContaining(namePlural) });
  }, 120_000);

  it('rebuilds the client again when the schema changed while it was being built', async () => {
    await createObjectInSettings();

    const archiveBuilderFactory =
      getAppProviderByClassName<SdkClientArchiveBuilderFactory>(
        'SdkClientArchiveBuilderFactory',
      );
    const archiveBuilder = archiveBuilderFactory.getCurrentDriver();
    let signalBuildStarted: () => void = () => {};
    let releaseBuild: () => void = () => {};
    const buildStarted = new Promise<void>((resolve) => {
      signalBuildStarted = resolve;
    });
    const buildReleased = new Promise<void>((resolve) => {
      releaseBuild = resolve;
    });
    const getCurrentDriverSpy = jest
      .spyOn(archiveBuilderFactory, 'getCurrentDriver')
      .mockReturnValue({
        buildArchive: async (params) => {
          const archive = await archiveBuilder.buildArchive(params);

          signalBuildStarted();
          await buildReleased;

          return archive;
        },
      });

    let namePlural: string;

    try {
      const moduleBuiltDuringTheSchemaChange =
        downloadCoreModuleAsTheFrontDoes();

      await buildStarted;
      namePlural = await createObjectInSettings();
      releaseBuild();
      await moduleBuiltDuringTheSchemaChange;
    } finally {
      releaseBuild();
      getCurrentDriverSpy.mockRestore();
    }

    const { generateQueryOp } = await downloadCoreModuleAsTheFrontDoes();

    if (typeof generateQueryOp !== 'function') {
      throw new Error('The served client does not export generateQueryOp');
    }

    expect(
      generateQueryOp({ [namePlural]: { totalCount: true } }),
    ).toMatchObject({ query: expect.stringContaining(namePlural) });
  }, 180_000);

  it('type-checks an AI front component against an object created since the client was built', async () => {
    await typeCheckRecordCountComponent({ application, namePlural: 'people' });

    const namePlural = await createObjectInSettings();

    await expect(
      typeCheckRecordCountComponent({ application, namePlural }),
    ).resolves.toBeUndefined();
  }, 120_000);
});

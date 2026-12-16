import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { buildDefaultObjectManifest } from 'test/integration/metadata/suites/application/utils/build-default-object-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { findOneApplication } from 'test/integration/metadata/suites/application/utils/find-one-application.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { createOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/create-one-object-metadata.util';
import { deleteOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/delete-one-object-metadata.util';
import { buildUniqueMetadataName } from 'test/integration/sdk-client/utils/build-unique-metadata-name.util';
import { loadSdkClientCoreModule } from 'test/integration/sdk-client/utils/load-sdk-client-core-module.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { waitForDeferredWorkspaceOperationsOrThrow } from 'test/integration/utils/wait-for-deferred-workspace-operations-or-throw.util';
import { encodeFrontComponentTypeReferencesOrThrow } from 'twenty-shared/front-component-build';
import unzipper from 'unzipper';
import { v4 as uuidv4 } from 'uuid';

import { type FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import { SDK_CLIENT_TYPES_ARCHIVE_NAME } from 'src/engine/core-modules/sdk-client/constants/sdk-client-types-archive-name';
import { SdkClientExceptionCode } from 'src/engine/core-modules/sdk-client/exceptions/sdk-client.exception';
import { type SdkClientArchiveBuilderFactory } from 'src/engine/core-modules/sdk-client/sdk-client-archive-builder.factory';
import { type SdkClientArchiveService } from 'src/engine/core-modules/sdk-client/sdk-client-archive.service';
import { type SdkClientGenerationService } from 'src/engine/core-modules/sdk-client/sdk-client-generation.service';
import { getFrontComponentCompilerTypeReferences } from 'src/engine/metadata-modules/ai/ai-front-component/utils/get-front-component-compiler-type-references.util';
import { validateFrontComponentTypesOrThrow } from 'src/engine/metadata-modules/ai/ai-front-component/utils/validate-front-component-types-or-throw.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

type ApplicationIdentifiers = {
  workspaceId: string;
  applicationId: string;
  applicationUniversalIdentifier: string;
};

const buildRecordCountComponentSource = (
  namePlural: string,
) => `import { useEffect, useState } from 'react';
import { CoreApiClient } from 'twenty-client-sdk/core';

export const Component = () => {
  const [recordCount, setRecordCount] = useState<number>(0);

  useEffect(() => {
    void new CoreApiClient()
      .query({ ${namePlural}: { totalCount: true } })
      .then((result) =>
        setRecordCount(result.${namePlural}?.totalCount ?? 0),
      );
  }, []);

  return <div>{recordCount}</div>;
};`;

const getSdkClientArchiveService = () =>
  getAppProviderByClassName<SdkClientArchiveService>('SdkClientArchiveService');

const typeCheckRecordCountComponent = async ({
  application,
  namePlural,
}: {
  application: ApplicationIdentifiers;
  namePlural: string;
}) =>
  validateFrontComponentTypesOrThrow({
    source: buildRecordCountComponentSource(namePlural),
    typeReferences: encodeFrontComponentTypeReferencesOrThrow({
      ...getFrontComponentCompilerTypeReferences(),
      ...(await getSdkClientArchiveService().getClientTypeReferences(
        application,
      )),
    }).toString('base64'),
  });

const buildRecordCountQueryWithStoredClient = async ({
  application,
  namePlural,
}: {
  application: ApplicationIdentifiers;
  namePlural: string;
}) => {
  const coreModule = await loadSdkClientCoreModule(
    (
      await getSdkClientArchiveService().getClientModuleFromArchive({
        ...application,
        moduleName: 'core',
      })
    ).toString(),
  );

  const { generateQueryOp } = coreModule;

  if (typeof generateQueryOp !== 'function') {
    throw new Error('The stored client does not export generateQueryOp');
  }

  return generateQueryOp({ [namePlural]: { totalCount: true } });
};

describe('SDK client archive content', () => {
  describe('of an installed application', () => {
    let application: ApplicationIdentifiers;

    beforeEach(async () => {
      const applicationUniversalIdentifier = uuidv4();
      const nameSingular = buildUniqueMetadataName('sdkContentProbe');

      await setupApplicationForSync({
        applicationUniversalIdentifier,
        name: 'SDK client archive content probe',
        description: 'Application whose SDK client archive is inspected',
        sourcePath: 'sdk-client-archive-content-probe',
      });
      jest.useRealTimers();
      await waitForDeferredWorkspaceOperationsOrThrow();

      const { errors } = await syncApplication({
        manifest: buildBaseManifest({
          appId: applicationUniversalIdentifier,
          roleId: uuidv4(),
          overrides: {
            objects: [
              buildDefaultObjectManifest({
                applicationUniversalIdentifier,
                nameSingular,
                namePlural: `${nameSingular}s`,
                labelSingular: nameSingular,
                labelPlural: `${nameSingular}s`,
              }),
            ],
          },
        }),
        expectToFail: false,
      });

      expect(errors).toBeUndefined();
      await waitForDeferredWorkspaceOperationsOrThrow();

      const { data } = await findOneApplication({
        input: { universalIdentifier: applicationUniversalIdentifier },
        expectToFail: false,
      });

      application = {
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        applicationId: data.findOneApplication.id,
        applicationUniversalIdentifier,
      };
    });

    afterEach(async () => {
      await cleanupApplicationAndAppRegistration({
        applicationUniversalIdentifier:
          application.applicationUniversalIdentifier,
      });
      await waitForDeferredWorkspaceOperationsOrThrow();
    });

    it('stores only what executes', async () => {
      const archiveBuffer =
        await getSdkClientArchiveService().downloadArchiveBuffer(application);

      const archive = await unzipper.Open.buffer(archiveBuffer);
      const filePaths = archive.files
        .filter((file) => file.type === 'File')
        .map((file) => file.path.replace(/^\.\//, ''));

      expect(filePaths).toEqual(
        expect.arrayContaining([
          'package.json',
          'dist/core.mjs',
          'dist/core.cjs',
          'dist/metadata.mjs',
          'dist/metadata.cjs',
        ]),
      );
      expect(
        filePaths.filter(
          (filePath) =>
            filePath !== 'package.json' &&
            !/^dist\/[^/]+\.(mjs|cjs|js)$/.test(filePath),
        ),
      ).toEqual([]);
    });

    it('has no types', async () => {
      await expect(
        getSdkClientArchiveService().getClientTypeReferences(application),
      ).rejects.toMatchObject({
        code: SdkClientExceptionCode.ARCHIVE_NOT_FOUND,
      });
    });
  });

  describe('of the workspace custom application', () => {
    let application: ApplicationIdentifiers;

    const regenerateSdkClient = () =>
      getAppProviderByClassName<SdkClientGenerationService>(
        'SdkClientGenerationService',
      ).generateSdkClientForApplication(application);

    beforeAll(async () => {
      const [workspaceCustomApplication] = await global.testDataSource.query(
        `SELECT application.id, application."universalIdentifier"
         FROM core.application application
         JOIN core.workspace workspace
           ON workspace."workspaceCustomApplicationId" = application.id
         WHERE workspace.id = $1`,
        [SEED_APPLE_WORKSPACE_ID],
      );

      application = {
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        applicationId: workspaceCustomApplication.id,
        applicationUniversalIdentifier:
          workspaceCustomApplication.universalIdentifier,
      };
    });

    it('type-checks a front component against the stored client', async () => {
      await expect(
        typeCheckRecordCountComponent({ application, namePlural: 'people' }),
      ).resolves.toBeUndefined();
      await expect(
        typeCheckRecordCountComponent({
          application,
          namePlural: 'sdkContentProbeUnknownRecords',
        }),
      ).rejects.toThrow(/TS\d+/);
    });

    it('still stores the client when its types cannot be built', async () => {
      const archiveBuilderFactory =
        getAppProviderByClassName<SdkClientArchiveBuilderFactory>(
          'SdkClientArchiveBuilderFactory',
        );
      const archiveBuilder = archiveBuilderFactory.getCurrentDriver();
      const getCurrentDriverSpy = jest
        .spyOn(archiveBuilderFactory, 'getCurrentDriver')
        .mockReturnValue({
          buildArchive: (params) =>
            params.content === 'types'
              ? Promise.reject(new Error('Types cannot be built'))
              : archiveBuilder.buildArchive(params),
        });

      try {
        await expect(regenerateSdkClient()).resolves.toBeDefined();
        await expect(
          buildRecordCountQueryWithStoredClient({
            application,
            namePlural: 'people',
          }),
        ).resolves.toBeDefined();
        await expect(
          getSdkClientArchiveService().getClientTypeReferences(application),
        ).rejects.toMatchObject({
          code: SdkClientExceptionCode.ARCHIVE_NOT_FOUND,
        });
      } finally {
        getCurrentDriverSpy.mockRestore();
        await regenerateSdkClient();
      }
    }, 60_000);

    it('does not keep the previous types when the new ones cannot be stored', async () => {
      const fileStorageService =
        getAppProviderByClassName<FileStorageService>('FileStorageService');
      const writeFile = fileStorageService.writeFile.bind(fileStorageService);

      await regenerateSdkClient();

      const writeFileSpy = jest
        .spyOn(fileStorageService, 'writeFile')
        .mockImplementation((params) =>
          params.resourcePath === SDK_CLIENT_TYPES_ARCHIVE_NAME
            ? Promise.reject(new Error('Types cannot be stored'))
            : writeFile(params),
        );

      try {
        await expect(regenerateSdkClient()).rejects.toThrow(
          'Types cannot be stored',
        );
        await expect(
          getSdkClientArchiveService().getClientTypeReferences(application),
        ).rejects.toMatchObject({
          code: SdkClientExceptionCode.ARCHIVE_NOT_FOUND,
        });
      } finally {
        writeFileSpy.mockRestore();
        await regenerateSdkClient();
      }
    }, 60_000);

    it('keeps the types on the schema the stored client was built from', async () => {
      const nameSingular = buildUniqueMetadataName('sdkContentProbe');
      const namePlural = `${nameSingular}s`;

      await regenerateSdkClient();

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

      try {
        await waitForDeferredWorkspaceOperationsOrThrow();

        await expect(
          buildRecordCountQueryWithStoredClient({ application, namePlural }),
        ).rejects.toThrow(namePlural);
        await expect(
          typeCheckRecordCountComponent({ application, namePlural }),
        ).rejects.toThrow(/TS\d+/);

        await regenerateSdkClient();

        await expect(
          buildRecordCountQueryWithStoredClient({ application, namePlural }),
        ).resolves.toBeDefined();
        await expect(
          typeCheckRecordCountComponent({ application, namePlural }),
        ).resolves.toBeUndefined();
      } finally {
        await deleteOneObjectMetadata({
          input: { idToDelete: data.createOneObject.id },
          expectToFail: false,
        });
        await waitForDeferredWorkspaceOperationsOrThrow();
        await regenerateSdkClient();
      }
    }, 120_000);
  });
});

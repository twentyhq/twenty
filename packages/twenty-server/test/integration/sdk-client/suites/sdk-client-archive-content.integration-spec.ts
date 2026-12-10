import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { buildDefaultObjectManifest } from 'test/integration/metadata/suites/application/utils/build-default-object-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { findOneApplication } from 'test/integration/metadata/suites/application/utils/find-one-application.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { buildUniqueMetadataName } from 'test/integration/sdk-client/utils/build-unique-metadata-name.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { waitForDeferredWorkspaceOperationsOrThrow } from 'test/integration/utils/wait-for-deferred-workspace-operations-or-throw.util';
import { type ObjectManifest } from 'twenty-shared/application';
import { encodeFrontComponentTypeReferencesOrThrow } from 'twenty-shared/front-component-build';
import unzipper from 'unzipper';
import { v4 as uuidv4 } from 'uuid';

import { type SdkClientArchiveService } from 'src/engine/core-modules/sdk-client/sdk-client-archive.service';
import { getFrontComponentCompilerTypeReferences } from 'src/engine/metadata-modules/ai/ai-front-component/utils/get-front-component-compiler-type-references.util';
import { validateFrontComponentTypesOrThrow } from 'src/engine/metadata-modules/ai/ai-front-component/utils/validate-front-component-types-or-throw.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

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

describe('SDK client archive content', () => {
  let applicationUniversalIdentifier: string;
  let applicationId: string;
  let roleId: string;
  let firstObject: ObjectManifest;

  const buildProbeObject = (): ObjectManifest => {
    const nameSingular = buildUniqueMetadataName('sdkContentProbe');

    return buildDefaultObjectManifest({
      applicationUniversalIdentifier,
      nameSingular,
      namePlural: `${nameSingular}s`,
      labelSingular: nameSingular,
      labelPlural: `${nameSingular}s`,
    });
  };

  const syncObjects = async (objects: ObjectManifest[]) => {
    const { errors } = await syncApplication({
      manifest: buildBaseManifest({
        appId: applicationUniversalIdentifier,
        roleId,
        overrides: { objects },
      }),
      expectToFail: false,
    });

    expect(errors).toBeUndefined();
    await waitForDeferredWorkspaceOperationsOrThrow();
  };

  const getApplicationIdentifiers = () => ({
    workspaceId: SEED_APPLE_WORKSPACE_ID,
    applicationId,
    applicationUniversalIdentifier,
  });

  const getSdkClientArchiveService = () =>
    getAppProviderByClassName<SdkClientArchiveService>(
      'SdkClientArchiveService',
    );

  const typeCheckRecordCountComponent = async (namePlural: string) =>
    validateFrontComponentTypesOrThrow({
      source: buildRecordCountComponentSource(namePlural),
      typeReferences: encodeFrontComponentTypeReferencesOrThrow({
        ...getFrontComponentCompilerTypeReferences(),
        ...(await getSdkClientArchiveService().getClientTypeReferences(
          getApplicationIdentifiers(),
        )),
      }).toString('base64'),
    });

  beforeEach(async () => {
    applicationUniversalIdentifier = uuidv4();
    roleId = uuidv4();
    firstObject = buildProbeObject();

    await setupApplicationForSync({
      applicationUniversalIdentifier,
      name: 'SDK client archive content probe',
      description: 'Application whose SDK client archive is inspected',
      sourcePath: 'sdk-client-archive-content-probe',
    });
    jest.useRealTimers();
    await waitForDeferredWorkspaceOperationsOrThrow();
    await syncObjects([firstObject]);

    const { data } = await findOneApplication({
      input: { universalIdentifier: applicationUniversalIdentifier },
      expectToFail: false,
    });

    applicationId = data.findOneApplication.id;
  });

  afterEach(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier,
    });
  });

  it('stores only what executes', async () => {
    const archiveBuffer =
      await getSdkClientArchiveService().downloadArchiveBuffer(
        getApplicationIdentifiers(),
      );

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
          !/^dist\/.+\.(mjs|cjs|js)$/.test(filePath),
      ),
    ).toEqual([]);
  });

  it('still type-checks a front component against the generated client', async () => {
    await expect(
      typeCheckRecordCountComponent(firstObject.namePlural),
    ).resolves.toBeUndefined();
    await expect(
      typeCheckRecordCountComponent('sdkContentProbeUnknownRecords'),
    ).rejects.toThrow(/TS\d+/);
  });

  it('type-checks against the regenerated client after a schema change', async () => {
    const secondObject = buildProbeObject();

    await expect(
      typeCheckRecordCountComponent(secondObject.namePlural),
    ).rejects.toThrow(/TS\d+/);

    await syncObjects([firstObject, secondObject]);

    await expect(
      typeCheckRecordCountComponent(secondObject.namePlural),
    ).resolves.toBeUndefined();
  });
});

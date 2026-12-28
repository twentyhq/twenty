import { expectOneNotInternalServerErrorSnapshot } from 'test/integration/graphql/utils/expect-one-not-internal-server-error-snapshot.util';
import { type BaseGraphQLError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import {
  buildNpmRegistryPackage,
  type StubbedRegistryPackage,
} from 'test/integration/metadata/suites/application/utils/build-npm-registry-package.util';
import { computeNpmIntegrity } from 'test/integration/metadata/suites/application/utils/compute-npm-integrity.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { insertCatalogApplicationRegistration } from 'test/integration/metadata/suites/application/utils/insert-catalog-application-registration.util';
import { installApplication } from 'test/integration/metadata/suites/application/utils/install-application.util';
import { uninstallApplication } from 'test/integration/metadata/suites/application/utils/uninstall-application.util';
import {
  type NpmRegistryStub,
  stubNpmRegistry,
} from 'test/integration/metadata/suites/application/utils/stub-npm-registry.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type ApplicationRegistrationVersionService } from 'src/engine/core-modules/application/application-registration-version/application-registration-version.service';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const PACKAGE_NAME = '@twenty-test/install-identity-app';
const APP_UNIVERSAL_IDENTIFIER = 'b4a1a0e2-1b6a-4b2f-9c58-0d2a5d5b6f10';
const FOREIGN_APP_IDENTIFIER = 'e7d3c8f1-5a2b-4c9d-8e6f-1a2b3c4d5e6f';
const ROLE_UNIVERSAL_IDENTIFIER = 'a1b2c3d4-5e6f-4a7b-8c9d-0e1f2a3b4c5d';
const VALID_VERSION = '1.2.3';
const OTHER_VERSION = '9.9.9';
const TRAVERSAL_VERSION = '../@evil/pkg/latest';
const SUBSTITUTE_PACKAGE_NAME = '@evil/substitute-app';

const expectPackageResolutionFailure = (errors: BaseGraphQLError[]) => {
  expect(errors).toHaveLength(1);
  expect(errors[0].extensions.code).toBe('INTERNAL_SERVER_ERROR');
  expect(errors[0].extensions.subCode).toBe('PACKAGE_RESOLUTION_FAILED');
};

const deleteRecordedVersions = async (): Promise<void> => {
  await globalThis.testDataSource.query(
    `DELETE FROM core."applicationRegistrationVersion" WHERE "applicationRegistrationId" IN (
      SELECT id FROM core."applicationRegistration" WHERE "universalIdentifier" = $1
    )`,
    [APP_UNIVERSAL_IDENTIFIER],
  );
};

const insertRecordedVersion = async ({
  tarballUrl,
  integrity = null,
  sourcePackage = PACKAGE_NAME,
}: {
  tarballUrl: string;
  integrity?: string | null;
  sourcePackage?: string;
}): Promise<void> => {
  await globalThis.testDataSource.query(
    `INSERT INTO core."applicationRegistrationVersion"
      ("applicationRegistrationId", version, "sourceType", "sourcePackage", "tarballUrl", integrity)
     SELECT id, $2, 'npm', $3, $4, $5 FROM core."applicationRegistration"
     WHERE "universalIdentifier" = $1`,
    [
      APP_UNIVERSAL_IDENTIFIER,
      VALID_VERSION,
      sourcePackage,
      tarballUrl,
      integrity,
    ],
  );
};

const findRecordedIntegrity = async (): Promise<string | null | undefined> => {
  const [recordedVersion] = await globalThis.testDataSource.query(
    `SELECT version.integrity FROM core."applicationRegistrationVersion" AS version
     JOIN core."applicationRegistration" AS registration
       ON registration.id = version."applicationRegistrationId"
     WHERE registration."universalIdentifier" = $1 AND version.version = $2`,
    [APP_UNIVERSAL_IDENTIFIER, VALID_VERSION],
  );

  return recordedVersion?.integrity;
};

const getApplicationRegistrationVersionService = () =>
  getAppProviderByClassName<ApplicationRegistrationVersionService>(
    'ApplicationRegistrationVersionService',
  );

const findInstalledApplication = async (): Promise<
  { publishedVersionId: string | null } | undefined
> => {
  const [application] = await globalThis.testDataSource.query(
    `SELECT version.id AS "publishedVersionId" FROM core.application AS application
     LEFT JOIN core."applicationRegistrationVersion" AS version
       ON version."applicationRegistrationId" = application."applicationRegistrationId"
      AND version.version = application.version
     WHERE application."universalIdentifier" = $1 AND application."workspaceId" = $2`,
    [APP_UNIVERSAL_IDENTIFIER, SEED_APPLE_WORKSPACE_ID],
  );

  return application;
};

describe('npm application install package identity (integration)', () => {
  let registryBaseUrl: string;
  let activeStub: NpmRegistryStub | undefined;

  const buildRegistryPackage = ({
    manifestAppId = APP_UNIVERSAL_IDENTIFIER,
    metadataName,
    metadataVersion,
    metadataIntegrity,
    metadataShasum,
    packageJsonName,
    packageJsonVersion,
  }: {
    manifestAppId?: string;
    metadataName?: string | null;
    metadataVersion?: string;
    metadataIntegrity?: string | null;
    metadataShasum?: string;
    packageJsonName?: string;
    packageJsonVersion?: string;
  } = {}): Promise<StubbedRegistryPackage> =>
    buildNpmRegistryPackage({
      registryBaseUrl,
      packageName: PACKAGE_NAME,
      version: VALID_VERSION,
      manifestJson: JSON.stringify(
        buildBaseManifest({
          appId: manifestAppId,
          roleId: ROLE_UNIVERSAL_IDENTIFIER,
        }),
      ),
      metadataName,
      metadataVersion,
      metadataIntegrity,
      metadataShasum,
      packageJsonName,
      packageJsonVersion,
    });

  const expectedMetadataUrl = () =>
    `${registryBaseUrl}/${encodeURIComponent(PACKAGE_NAME)}/${VALID_VERSION}`;

  beforeAll(async () => {
    jest.useRealTimers();

    registryBaseUrl = getAppProviderByClassName<TwentyConfigService>(
      'TwentyConfigService',
    )
      .get('APP_REGISTRY_URL')
      .replace(/\/$/, '');

    await insertCatalogApplicationRegistration({
      universalIdentifier: APP_UNIVERSAL_IDENTIFIER,
      name: 'Install identity test app',
      sourcePackage: PACKAGE_NAME,
      sourceType: ApplicationRegistrationSourceType.NPM,
    });
  });

  afterEach(() => {
    activeStub?.restore();
    activeStub = undefined;
  });

  afterAll(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APP_UNIVERSAL_IDENTIFIER,
    });
    jest.useFakeTimers();
  });

  it('rejects a path-traversal version before any registry call', async () => {
    const stub = stubNpmRegistry(await buildRegistryPackage());

    activeStub = stub;

    const { errors } = await installApplication({
      input: {
        universalIdentifier: APP_UNIVERSAL_IDENTIFIER,
        version: TRAVERSAL_VERSION,
      },
      expectToFail: true,
    });

    expectOneNotInternalServerErrorSnapshot({ errors });
    expect(stub.requestedUrls).toEqual([]);
  });

  it('percent-encodes the request and refuses a mismatched registry package name', async () => {
    const stub = stubNpmRegistry(
      await buildRegistryPackage({ metadataName: SUBSTITUTE_PACKAGE_NAME }),
    );

    activeStub = stub;

    const { errors } = await installApplication({
      input: {
        universalIdentifier: APP_UNIVERSAL_IDENTIFIER,
        version: VALID_VERSION,
      },
      expectToFail: true,
    });

    expectPackageResolutionFailure(errors);
    // The name check runs on the metadata response, so the tarball is never
    // requested and the version travels percent-encoded in the path.
    expect(stub.requestedUrls).toEqual([expectedMetadataUrl()]);
  });

  it('rejects a package whose package.json name differs from the registration', async () => {
    const stub = stubNpmRegistry(
      await buildRegistryPackage({ packageJsonName: SUBSTITUTE_PACKAGE_NAME }),
    );

    activeStub = stub;

    const { errors } = await installApplication({
      input: {
        universalIdentifier: APP_UNIVERSAL_IDENTIFIER,
        version: VALID_VERSION,
      },
      expectToFail: true,
    });

    expectPackageResolutionFailure(errors);
  });

  it('rejects a manifest whose application identifier differs from the registration', async () => {
    const stub = stubNpmRegistry(
      await buildRegistryPackage({ manifestAppId: FOREIGN_APP_IDENTIFIER }),
    );

    activeStub = stub;

    const { errors } = await installApplication({
      input: {
        universalIdentifier: APP_UNIVERSAL_IDENTIFIER,
        version: VALID_VERSION,
      },
      expectToFail: true,
    });

    expectPackageResolutionFailure(errors);
  });

  it('rejects a tarball that does not match the integrity its registry announces', async () => {
    const stub = stubNpmRegistry(
      await buildRegistryPackage({
        metadataIntegrity: computeNpmIntegrity('another tarball'),
      }),
    );

    activeStub = stub;

    const { errors } = await installApplication({
      input: {
        universalIdentifier: APP_UNIVERSAL_IDENTIFIER,
        version: VALID_VERSION,
      },
      expectToFail: true,
    });

    expectPackageResolutionFailure(errors);
    expect(await findInstalledApplication()).toBeUndefined();
  });

  it('pins the downloaded tarball of a version its registry gives no sha512 integrity for', async () => {
    const registryPackage = await buildRegistryPackage({
      metadataIntegrity: null,
    });

    activeStub = stubNpmRegistry(registryPackage);

    try {
      const { errors } = await installApplication({
        input: {
          universalIdentifier: APP_UNIVERSAL_IDENTIFIER,
          version: VALID_VERSION,
        },
      });

      expect(errors).toBeUndefined();
      expect(await findInstalledApplication()).toBeDefined();
      expect(await findRecordedIntegrity()).toBe(
        computeNpmIntegrity(registryPackage.tarballBuffer),
      );
    } finally {
      await uninstallApplication({
        universalIdentifier: APP_UNIVERSAL_IDENTIFIER,
      });
      await deleteRecordedVersions();
    }
  });

  it('rejects other bytes than the pinned ones when the registry gives no sha512 integrity', async () => {
    const registryPackage = await buildRegistryPackage({
      metadataIntegrity: null,
    });

    activeStub = stubNpmRegistry(registryPackage);
    await insertRecordedVersion({
      tarballUrl: registryPackage.tarballUrl,
      integrity: computeNpmIntegrity('the tarball first seen'),
    });

    try {
      const { errors } = await installApplication({
        input: {
          universalIdentifier: APP_UNIVERSAL_IDENTIFIER,
          version: VALID_VERSION,
        },
        expectToFail: true,
      });

      expectPackageResolutionFailure(errors);
      expect(await findInstalledApplication()).toBeUndefined();
    } finally {
      await deleteRecordedVersions();
    }
  });

  it('rejects a tarball that does not match the shasum of a registry that gives no sha512 integrity', async () => {
    activeStub = stubNpmRegistry(
      await buildRegistryPackage({
        metadataIntegrity: null,
        metadataShasum: '0'.repeat(40),
      }),
    );

    const { errors } = await installApplication({
      input: {
        universalIdentifier: APP_UNIVERSAL_IDENTIFIER,
        version: VALID_VERSION,
      },
      expectToFail: true,
    });

    expectPackageResolutionFailure(errors);
    expect(await findInstalledApplication()).toBeUndefined();
    expect(await findRecordedIntegrity()).toBeUndefined();
  });

  it('rejects a version whose registry integrity is not the one recorded for it', async () => {
    const registryPackage = await buildRegistryPackage();
    const stub = stubNpmRegistry(registryPackage);

    activeStub = stub;
    await insertRecordedVersion({
      tarballUrl: registryPackage.tarballUrl,
      integrity: computeNpmIntegrity('the tarball first seen'),
    });

    try {
      const { errors } = await installApplication({
        input: {
          universalIdentifier: APP_UNIVERSAL_IDENTIFIER,
          version: VALID_VERSION,
        },
        expectToFail: true,
      });

      expectPackageResolutionFailure(errors);
      expect(stub.requestedUrls).toEqual([expectedMetadataUrl()]);
      expect(await findInstalledApplication()).toBeUndefined();
    } finally {
      await deleteRecordedVersions();
    }
  });

  it('rejects a registry answer that resolves an exact version to another one', async () => {
    const stub = stubNpmRegistry(
      await buildRegistryPackage({ metadataVersion: OTHER_VERSION }),
    );

    activeStub = stub;

    const { errors } = await installApplication({
      input: {
        universalIdentifier: APP_UNIVERSAL_IDENTIFIER,
        version: VALID_VERSION,
      },
      expectToFail: true,
    });

    expectPackageResolutionFailure(errors);
    expect(stub.requestedUrls).toEqual([expectedMetadataUrl()]);
  });

  it('rejects a package that declares a recorded version under another registry version', async () => {
    // The registry names an unrecorded version with its bytes' integrity: only the declared one is pinned
    const registryPackage = await buildRegistryPackage({
      metadataVersion: OTHER_VERSION,
    });

    activeStub = stubNpmRegistry(registryPackage);
    await insertRecordedVersion({
      tarballUrl: registryPackage.tarballUrl,
      integrity: computeNpmIntegrity('the tarball first seen'),
    });

    try {
      const { errors } = await installApplication({
        input: { universalIdentifier: APP_UNIVERSAL_IDENTIFIER },
        expectToFail: true,
      });

      expectPackageResolutionFailure(errors);
      expect(await findInstalledApplication()).toBeUndefined();
    } finally {
      await deleteRecordedVersions();
    }
  });

  it('rejects an install whose version got another integrity recorded while it was resolving', async () => {
    const registryPackage = await buildRegistryPackage();

    activeStub = stubNpmRegistry(registryPackage);

    const versionService = getApplicationRegistrationVersionService();
    const createApplicationRegistrationVersion =
      versionService.createApplicationRegistrationVersion.bind(versionService);
    const createApplicationRegistrationVersionSpy = jest
      .spyOn(versionService, 'createApplicationRegistrationVersion')
      .mockImplementationOnce(async (params, entityManager) => {
        await insertRecordedVersion({
          tarballUrl: registryPackage.tarballUrl,
          integrity: computeNpmIntegrity('the tarball another install saw'),
        });

        return createApplicationRegistrationVersion(params, entityManager);
      });

    try {
      const { errors } = await installApplication({
        input: {
          universalIdentifier: APP_UNIVERSAL_IDENTIFIER,
          version: VALID_VERSION,
        },
        expectToFail: true,
      });

      expectPackageResolutionFailure(errors);
      expect(await findInstalledApplication()).toBeUndefined();
      expect(await findRecordedIntegrity()).toBe(
        computeNpmIntegrity('the tarball another install saw'),
      );
    } finally {
      createApplicationRegistrationVersionSpy.mockRestore();
      await deleteRecordedVersions();
    }
  });

  it('installs a version that was recorded for the package the registration was taken over from', async () => {
    const registryPackage = await buildRegistryPackage();

    activeStub = stubNpmRegistry(registryPackage);
    await insertRecordedVersion({
      sourcePackage: SUBSTITUTE_PACKAGE_NAME,
      tarballUrl: 'https://registry.example.com/substitute-app-1.2.3.tgz',
      integrity: computeNpmIntegrity('the previous package tarball'),
    });

    try {
      const { errors } = await installApplication({
        input: {
          universalIdentifier: APP_UNIVERSAL_IDENTIFIER,
          version: VALID_VERSION,
        },
      });

      expect(errors).toBeUndefined();

      const [recordedVersion] = await globalThis.testDataSource.query(
        `SELECT version."sourcePackage", version."tarballUrl", version.integrity
         FROM core."applicationRegistrationVersion" AS version
         JOIN core."applicationRegistration" AS registration
           ON registration.id = version."applicationRegistrationId"
         WHERE registration."universalIdentifier" = $1 AND version.version = $2`,
        [APP_UNIVERSAL_IDENTIFIER, VALID_VERSION],
      );

      expect(recordedVersion).toEqual({
        sourcePackage: PACKAGE_NAME,
        tarballUrl: registryPackage.tarballUrl,
        integrity: computeNpmIntegrity(registryPackage.tarballBuffer),
      });
    } finally {
      await uninstallApplication({
        universalIdentifier: APP_UNIVERSAL_IDENTIFIER,
      });
      await deleteRecordedVersions();
    }
  });

  it('reuses an already published npm version', async () => {
    const registryPackage = await buildRegistryPackage();

    activeStub = stubNpmRegistry(registryPackage);
    await insertRecordedVersion({ tarballUrl: registryPackage.tarballUrl });

    try {
      const { errors } = await installApplication({
        input: {
          universalIdentifier: APP_UNIVERSAL_IDENTIFIER,
          version: VALID_VERSION,
        },
      });

      expect(errors).toBeUndefined();
      const application = await findInstalledApplication();
      const [recordedVersion] = await globalThis.testDataSource.query(
        `SELECT id FROM core."applicationRegistrationVersion" WHERE id = $1`,
        [application?.publishedVersionId],
      );

      expect(recordedVersion).toEqual({
        id: application?.publishedVersionId,
      });
      expect(await findRecordedIntegrity()).toBe(
        registryPackage.metadata.dist.integrity,
      );
    } finally {
      await uninstallApplication({
        universalIdentifier: APP_UNIVERSAL_IDENTIFIER,
      });
      await deleteRecordedVersions();
    }
  });

  it('rolls a fresh install back when its version cannot be recorded', async () => {
    activeStub = stubNpmRegistry(await buildRegistryPackage());

    const createApplicationRegistrationVersionSpy = jest
      .spyOn(
        getApplicationRegistrationVersionService(),
        'createApplicationRegistrationVersion',
      )
      .mockRejectedValueOnce(new Error('version insert failed'));

    try {
      const { errors } = await installApplication({
        input: {
          universalIdentifier: APP_UNIVERSAL_IDENTIFIER,
          version: VALID_VERSION,
        },
        expectToFail: true,
      });

      expect(errors).toHaveLength(1);
      expect(createApplicationRegistrationVersionSpy).toHaveBeenCalledTimes(1);
      expect(await findInstalledApplication()).toBeUndefined();
    } finally {
      createApplicationRegistrationVersionSpy.mockRestore();
    }
  });

  it('installs the tarball provided by the npm registry', async () => {
    const registryPackage = await buildRegistryPackage();

    const stub = stubNpmRegistry(registryPackage);

    activeStub = stub;

    try {
      const { data, errors } = await installApplication({
        input: {
          universalIdentifier: APP_UNIVERSAL_IDENTIFIER,
          version: VALID_VERSION,
        },
        expectToFail: false,
      });

      expect(errors).toBeUndefined();
      expect(data.installApplication.id).toBeDefined();
      expect(stub.requestedUrls[0]).toBe(expectedMetadataUrl());

      const application = await findInstalledApplication();

      expect(application).toBeDefined();

      const [installedVersion] = await globalThis.testDataSource.query(
        `SELECT id, version, "sourceType", "sourcePackage", "tarballUrl", integrity, "tarballFileId"
           FROM core."applicationRegistrationVersion"
           WHERE id = $1`,
        [application?.publishedVersionId],
      );

      expect(installedVersion).toEqual({
        id: application?.publishedVersionId,
        version: VALID_VERSION,
        sourceType: 'npm',
        sourcePackage: PACKAGE_NAME,
        tarballUrl: registryPackage.tarballUrl,
        integrity: computeNpmIntegrity(registryPackage.tarballBuffer),
        tarballFileId: null,
      });
    } finally {
      await uninstallApplication({
        universalIdentifier: APP_UNIVERSAL_IDENTIFIER,
      });
      await deleteRecordedVersions();
    }
  });
});

import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { promises as fs } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

import { isAxiosError } from 'axios';
import bytes from 'bytes';
import semver from 'semver';
import { type Manifest } from 'twenty-shared/application';
import { FileFolder } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { type PackageJson } from 'type-fest';
import { IsNull, Not, Repository } from 'typeorm';
import { v4 } from 'uuid';
import { z } from 'zod';

import { buildBundledApplicationPackageJson } from 'src/engine/core-modules/application/application-bundled/utils/build-bundled-application-package-json.util';
import { findBundledApplication } from 'src/engine/core-modules/application/application-bundled/utils/find-bundled-application.util';
import { assertTarballIntegrityOrThrow } from 'src/engine/core-modules/application/application-package/utils/assert-tarball-integrity-or-throw.util';
import { assertTarballShasumOrThrow } from 'src/engine/core-modules/application/application-package/utils/assert-tarball-shasum-or-throw.util';
import { assertValidNpmPackageName } from 'src/engine/core-modules/application/application-package/utils/assert-valid-npm-package-name.util';
import { computeTarballIntegrity } from 'src/engine/core-modules/application/application-package/utils/compute-tarball-integrity.util';
import { extractTarballSecurely } from 'src/engine/core-modules/application/application-package/utils/extract-tarball-securely.util';
import { assertValidNpmVersionSpec } from 'src/engine/core-modules/application/application-package/utils/is-valid-npm-version-spec.util';
import { pickSha512Integrity } from 'src/engine/core-modules/application/application-package/utils/pick-sha512-integrity.util';
import { readJsonFileOrThrow } from 'src/engine/core-modules/application/application-package/utils/read-json-file.util';
import { resolveExpectedTarballIntegrityOrThrow } from 'src/engine/core-modules/application/application-registration-version/utils/resolve-expected-tarball-integrity-or-throw.util';
import { resolvePackageContentDir } from 'src/engine/core-modules/application/application-package/utils/tarball-utils';
import { ApplicationRegistrationVersionService } from 'src/engine/core-modules/application/application-registration-version/application-registration-version.service';
import { ApplicationRegistrationEntity } from 'src/engine/core-modules/application/application-registration/application-registration.entity';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import { FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { removeFileFolderFromFileEntityPath } from 'src/engine/core-modules/file/utils/remove-file-folder-from-file-entity-path.util';
import { MAX_REQUEST_BODY_SIZE } from 'src/engine/constants/max-request-body-size.constant';
import { SecureHttpClientService } from 'src/engine/core-modules/secure-http-client/secure-http-client.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { streamToBuffer } from 'src/utils/stream-to-buffer';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';

const APP_FETCHER_TMPDIR = join(tmpdir(), 'twenty-app-fetcher');
const RESOLUTION_TIMEOUT_MS = 30_000;

export type ResolvedPackage = {
  extractedDir: string;
  cleanupDir: string;
  manifest: Manifest;
  packageJson: PackageJson;
  registryTarballUrl?: string;
  tarballIntegrity?: string;
};

type RegistryArtifact = {
  version: string;
  tarballUrl: string;
  integrity: string | null;
  shasum: string | null;
};

const registryVersionMetadataSchema = z.object({
  name: z.string(),
  version: z.string(),
  dist: z
    .object({
      tarball: z.string().optional(),
      integrity: z.string().optional(),
      shasum: z.string().optional(),
    })
    .optional(),
});

@Injectable()
export class ApplicationPackageFetcherService implements OnModuleInit {
  private readonly logger = new Logger(ApplicationPackageFetcherService.name);

  constructor(
    private readonly twentyConfigService: TwentyConfigService,
    private readonly fileStorageService: FileStorageService,
    private readonly secureHttpClientService: SecureHttpClientService,
    private readonly applicationRegistrationVersionService: ApplicationRegistrationVersionService,
    // Tarball lookup keyed by ApplicationRegistration id (catalog rows have null ownerWorkspaceId).
    // eslint-disable-next-line twenty/prefer-workspace-scoped-repository
    @InjectRepository(FileEntity)
    private readonly fileRepository: Repository<FileEntity>,
    @InjectWorkspaceScopedRepository(ApplicationEntity)
    private readonly applicationRepository: WorkspaceScopedRepository<ApplicationEntity>,
  ) {}

  async onModuleInit(): Promise<void> {
    try {
      await fs.rm(APP_FETCHER_TMPDIR, { recursive: true, force: true });
    } catch {
      // best-effort cleanup of stale temp files from previous runs
    }
  }

  async resolvePackage(
    appRegistration: ApplicationRegistrationEntity,
    options?: { targetVersion?: string },
  ): Promise<ResolvedPackage | null> {
    const resolvedPackage = await this.resolveFromSource(
      appRegistration,
      options,
    );

    if (!isDefined(resolvedPackage)) {
      return null;
    }

    const manifestUniversalIdentifier =
      resolvedPackage.manifest.application.universalIdentifier;

    if (manifestUniversalIdentifier !== appRegistration.universalIdentifier) {
      await this.cleanupExtractedDir(resolvedPackage.cleanupDir);

      throw new ApplicationException(
        `Resolved package declares application ${manifestUniversalIdentifier} but registration is for ${appRegistration.universalIdentifier}`,
        ApplicationExceptionCode.PACKAGE_RESOLUTION_FAILED,
      );
    }

    return resolvedPackage;
  }

  private async resolveFromSource(
    appRegistration: ApplicationRegistrationEntity,
    options?: { targetVersion?: string },
  ): Promise<ResolvedPackage | null> {
    switch (appRegistration.sourceType) {
      case ApplicationRegistrationSourceType.NPM:
        if (!appRegistration.sourcePackage) {
          throw new ApplicationException(
            `App registration ${appRegistration.id} has sourceType=npm but no sourcePackage`,
            ApplicationExceptionCode.PACKAGE_RESOLUTION_FAILED,
          );
        }

        return this.resolveFromNpm({
          applicationRegistrationId: appRegistration.id,
          sourcePackage: appRegistration.sourcePackage,
          targetVersion: options?.targetVersion,
        });
      case ApplicationRegistrationSourceType.TARBALL:
        return this.resolveFromTarball(appRegistration);
      case ApplicationRegistrationSourceType.BUNDLED:
        return this.resolveFromBundled({
          appRegistration,
          targetVersion: options?.targetVersion,
        });
      case ApplicationRegistrationSourceType.LOCAL:
      case ApplicationRegistrationSourceType.OAUTH_ONLY:
        return null;
    }
  }

  async findRegistryArtifact({
    packageName,
    version,
  }: {
    packageName: string;
    version: string;
  }): Promise<Pick<RegistryArtifact, 'tarballUrl' | 'integrity'> | null> {
    try {
      assertValidNpmPackageName(packageName);
      assertValidNpmVersionSpec(version);

      return await this.fetchRegistryArtifactOrThrow({
        registryUrl: this.twentyConfigService.get('APP_REGISTRY_URL'),
        sourcePackage: packageName,
        versionSpec: version,
        authToken: this.twentyConfigService.get('APP_REGISTRY_TOKEN'),
      });
    } catch (error) {
      if (!(error instanceof ApplicationException)) {
        throw error;
      }

      this.logger.warn(
        `No registry artifact for ${packageName}@${version}: ${error.message}`,
      );

      return null;
    }
  }

  async cleanupExtractedDir(extractedDir: string): Promise<void> {
    try {
      await fs.rm(extractedDir, { recursive: true, force: true });
    } catch (error) {
      this.logger.warn(`Failed to clean up ${extractedDir}: ${error}`);
    }
  }

  private async resolveFromNpm({
    applicationRegistrationId,
    sourcePackage,
    targetVersion,
  }: {
    applicationRegistrationId: string;
    sourcePackage: string;
    targetVersion?: string;
  }): Promise<ResolvedPackage> {
    const workDir = join(APP_FETCHER_TMPDIR, v4());

    await fs.mkdir(workDir, { recursive: true });

    try {
      const registryUrl = this.twentyConfigService.get('APP_REGISTRY_URL');
      const authToken = this.twentyConfigService.get('APP_REGISTRY_TOKEN');

      assertValidNpmPackageName(sourcePackage);

      const versionSpec = targetVersion ?? 'latest';

      assertValidNpmVersionSpec(versionSpec);

      const {
        version,
        tarballUrl,
        integrity: registryIntegrity,
        shasum: registryShasum,
      } = await this.fetchRegistryArtifactOrThrow({
        registryUrl,
        sourcePackage,
        versionSpec,
        authToken,
      });
      const packageReference = `${sourcePackage}@${version}`;

      const recordedVersion =
        await this.applicationRegistrationVersionService.findOneByApplicationRegistrationIdAndVersion(
          { applicationRegistrationId, version },
        );
      const expectedIntegrity = resolveExpectedTarballIntegrityOrThrow({
        recordedIntegrity:
          recordedVersion?.sourcePackage === sourcePackage
            ? recordedVersion.integrity
            : undefined,
        registryIntegrity,
        packageReference,
      });

      const tarballBuffer = await this.downloadTarball(
        tarballUrl,
        registryUrl,
        authToken,
      );

      if (isDefined(expectedIntegrity)) {
        assertTarballIntegrityOrThrow({
          tarball: tarballBuffer,
          expectedIntegrity,
          packageReference,
        });
      } else {
        // Some private registries announce no sha512: the first install pins what it downloaded
        this.logger.warn(
          `Registry gave no sha512 integrity for ${packageReference}, recording the one of the downloaded tarball`,
        );

        if (isDefined(registryShasum)) {
          assertTarballShasumOrThrow({
            tarball: tarballBuffer,
            expectedShasum: registryShasum,
            packageReference,
          });
        }
      }

      const tarballPath = join(workDir, 'package.tgz');

      await fs.writeFile(tarballPath, tarballBuffer);
      await extractTarballSecurely({ tarballPath, targetDir: workDir });
      await fs.rm(tarballPath);

      const contentDir = await resolvePackageContentDir(workDir);
      const manifest = await readJsonFileOrThrow<Manifest>(
        contentDir,
        'manifest.json',
      );
      const packageJson = await readJsonFileOrThrow<PackageJson>(
        contentDir,
        'package.json',
      );

      if (packageJson.name !== sourcePackage) {
        throw new ApplicationException(
          `Downloaded package is ${packageJson.name} but ${sourcePackage} was requested`,
          ApplicationExceptionCode.PACKAGE_RESOLUTION_FAILED,
        );
      }

      // The integrity was checked for the registry's version, the install records the declared one
      if (packageJson.version !== version) {
        throw new ApplicationException(
          `Downloaded package declares version ${packageJson.version} but the registry resolved ${packageReference}`,
          ApplicationExceptionCode.PACKAGE_RESOLUTION_FAILED,
        );
      }

      return {
        extractedDir: contentDir,
        cleanupDir: workDir,
        manifest,
        packageJson,
        registryTarballUrl: tarballUrl,
        tarballIntegrity:
          expectedIntegrity ?? computeTarballIntegrity(tarballBuffer),
      };
    } catch (error) {
      await this.cleanupExtractedDir(workDir);

      if (error instanceof ApplicationException) {
        throw error;
      }

      throw new ApplicationException(
        `Failed to resolve npm package ${sourcePackage}: ${error}`,
        ApplicationExceptionCode.PACKAGE_RESOLUTION_FAILED,
      );
    }
  }

  private async resolveFromTarball(
    appRegistration: ApplicationRegistrationEntity,
  ): Promise<ResolvedPackage> {
    if (!isDefined(appRegistration.tarballFileId)) {
      throw new ApplicationException(
        `App registration ${appRegistration.id} has sourceType=tarball but no tarball file`,
        ApplicationExceptionCode.TARBALL_EXTRACTION_FAILED,
      );
    }

    const workDir = join(APP_FETCHER_TMPDIR, v4());

    await fs.mkdir(workDir, { recursive: true });

    try {
      const file = await this.fileRepository.findOneOrFail({
        where: {
          id: appRegistration.tarballFileId,
          workspaceId: Not(IsNull()),
        },
      });

      if (!isDefined(file.workspaceId)) {
        throw new ApplicationException(
          `Tarball file ${file.id} for app registration ${appRegistration.id} has no workspaceId`,
          ApplicationExceptionCode.TARBALL_EXTRACTION_FAILED,
        );
      }

      const application = await this.applicationRepository.findOneOrFail(
        file.workspaceId,
        { where: { id: file.applicationId } },
      );

      const tarballStream = await this.fileStorageService.readFile({
        workspaceId: file.workspaceId,
        applicationUniversalIdentifier: application.universalIdentifier,
        fileFolder: FileFolder.AppTarball,
        resourcePath: removeFileFolderFromFileEntityPath(file.path),
      });

      const tarballBuffer = await streamToBuffer(tarballStream);
      const tarballPath = join(workDir, 'app.tar.gz');

      await fs.writeFile(tarballPath, tarballBuffer);
      await extractTarballSecurely({ tarballPath, targetDir: workDir });
      await fs.rm(tarballPath);

      const contentDir = await resolvePackageContentDir(workDir);
      const manifest = await readJsonFileOrThrow<Manifest>(
        contentDir,
        'manifest.json',
      );
      const packageJson = await readJsonFileOrThrow<PackageJson>(
        contentDir,
        'package.json',
      );

      return {
        extractedDir: contentDir,
        cleanupDir: workDir,
        manifest,
        packageJson,
      };
    } catch (error) {
      await this.cleanupExtractedDir(workDir);

      if (error instanceof ApplicationException) {
        throw error;
      }

      throw new ApplicationException(
        `Failed to resolve tarball for app ${appRegistration.universalIdentifier}: ${error}`,
        ApplicationExceptionCode.TARBALL_EXTRACTION_FAILED,
      );
    }
  }

  // Install reads package files from a directory, so the embedded manifest is written to one
  private async resolveFromBundled({
    appRegistration,
    targetVersion,
  }: {
    appRegistration: Pick<
      ApplicationRegistrationEntity,
      'id' | 'universalIdentifier'
    >;
    targetVersion?: string;
  }): Promise<ResolvedPackage> {
    const bundledApplication = findBundledApplication(
      appRegistration.universalIdentifier,
    );

    if (!isDefined(bundledApplication)) {
      throw new ApplicationException(
        `App registration ${appRegistration.id} has sourceType=bundled but this server ships no such application`,
        ApplicationExceptionCode.PACKAGE_RESOLUTION_FAILED,
      );
    }

    // During a rollout an older worker still ships the previous version
    if (
      isDefined(targetVersion) &&
      targetVersion !== bundledApplication.version
    ) {
      throw new ApplicationException(
        `Bundled application ${appRegistration.universalIdentifier}@${targetVersion} was requested but this server ships ${bundledApplication.version}`,
        ApplicationExceptionCode.PACKAGE_RESOLUTION_FAILED,
      );
    }

    const workDir = join(APP_FETCHER_TMPDIR, v4());
    const packageJson = buildBundledApplicationPackageJson({
      universalIdentifier: appRegistration.universalIdentifier,
      version: bundledApplication.version,
    });

    await fs.mkdir(workDir, { recursive: true });
    await fs.writeFile(
      join(workDir, 'manifest.json'),
      JSON.stringify(bundledApplication.manifest),
    );
    await fs.writeFile(
      join(workDir, 'package.json'),
      JSON.stringify(packageJson),
    );

    return {
      extractedDir: workDir,
      cleanupDir: workDir,
      manifest: bundledApplication.manifest,
      packageJson,
    };
  }

  private async fetchRegistryArtifactOrThrow({
    registryUrl,
    sourcePackage,
    versionSpec,
    authToken,
  }: {
    registryUrl: string;
    sourcePackage: string;
    versionSpec: string;
    authToken?: string;
  }): Promise<RegistryArtifact> {
    const encodedName = encodeURIComponent(sourcePackage);
    const encodedVersionSpec = encodeURIComponent(versionSpec);
    const baseUrl = registryUrl.replace(/\/$/, '');
    const metadataUrl = `${baseUrl}/${encodedName}/${encodedVersionSpec}`;

    const headers: Record<string, string> = {
      Accept: 'application/json',
    };

    const httpClient = this.secureHttpClientService.getHttpClient({
      timeout: RESOLUTION_TIMEOUT_MS,
      ...(isDefined(authToken)
        ? {
            headers: {
              Authorization: `Bearer ${authToken}`,
            },
          }
        : {}),
    });

    let response;

    try {
      response = await httpClient.get(metadataUrl, { headers });
    } catch (error) {
      throw new ApplicationException(
        `Registry returned ${isAxiosError(error) ? error.response?.status : 'unknown error'} for ${sourcePackage}@${versionSpec}`,
        ApplicationExceptionCode.PACKAGE_RESOLUTION_FAILED,
      );
    }

    const parsedMetadata = registryVersionMetadataSchema.safeParse(
      response.data,
    );

    if (!parsedMetadata.success) {
      throw new ApplicationException(
        `Unexpected registry metadata shape for ${sourcePackage}@${versionSpec}`,
        ApplicationExceptionCode.PACKAGE_RESOLUTION_FAILED,
      );
    }

    const metadata = parsedMetadata.data;

    if (metadata.name !== sourcePackage) {
      throw new ApplicationException(
        `Registry metadata for ${sourcePackage}@${versionSpec} describes ${metadata.name}`,
        ApplicationExceptionCode.PACKAGE_RESOLUTION_FAILED,
      );
    }

    const requestedVersion = semver.valid(versionSpec);

    if (
      isDefined(requestedVersion) &&
      requestedVersion !== semver.valid(metadata.version)
    ) {
      throw new ApplicationException(
        `Registry resolved ${sourcePackage}@${versionSpec} to version ${metadata.version}`,
        ApplicationExceptionCode.PACKAGE_RESOLUTION_FAILED,
      );
    }

    const tarballUrl = metadata.dist?.tarball;

    if (!tarballUrl) {
      throw new ApplicationException(
        `No tarball URL in registry metadata for ${sourcePackage}@${versionSpec}`,
        ApplicationExceptionCode.PACKAGE_RESOLUTION_FAILED,
      );
    }

    return {
      version: metadata.version,
      tarballUrl,
      integrity: pickSha512Integrity(metadata.dist?.integrity),
      shasum: metadata.dist?.shasum ?? null,
    };
  }

  private async downloadTarball(
    tarballUrl: string,
    registryUrl: string,
    authToken?: string,
  ): Promise<Buffer> {
    const headers: Record<string, string> = {};

    const isSameHost = new URL(tarballUrl).host === new URL(registryUrl).host;

    if (authToken && isSameHost) {
      headers['Authorization'] = `Bearer ${authToken}`;
    }

    const httpClient = this.secureHttpClientService.getHttpClient({
      timeout: RESOLUTION_TIMEOUT_MS,
      maxContentLength: bytes(MAX_REQUEST_BODY_SIZE) ?? undefined,
    });

    try {
      const response = await httpClient.get(tarballUrl, {
        headers,
        responseType: 'arraybuffer',
      });

      return Buffer.from(response.data);
    } catch (error) {
      throw new ApplicationException(
        `Failed to download tarball: ${isAxiosError(error) ? error.response?.status : error}`,
        ApplicationExceptionCode.PACKAGE_RESOLUTION_FAILED,
      );
    }
  }
}

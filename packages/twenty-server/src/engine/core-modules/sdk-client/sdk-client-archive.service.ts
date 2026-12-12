import { Injectable, Logger } from '@nestjs/common';

import * as fs from 'fs/promises';

import {
  decodeFrontComponentTypeReferences,
  encodeFrontComponentTypeReferencesOrThrow,
} from 'twenty-shared/front-component-build';
import { FileFolder } from 'twenty-shared/types';
import { isDefined, readLruEntry, writeLruEntry } from 'twenty-shared/utils';

import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import {
  FileStorageException,
  FileStorageExceptionCode,
} from 'src/engine/core-modules/file-storage/interfaces/file-storage-exception';
import { type SdkModuleName } from 'src/engine/core-modules/sdk-client/constants/allowed-sdk-modules';
import { SDK_CLIENT_ARCHIVE_NAME } from 'src/engine/core-modules/sdk-client/constants/sdk-client-archive-name';
import { SDK_CLIENT_GENERATION_LOCK_OPTIONS } from 'src/engine/core-modules/sdk-client/constants/sdk-client-generation-lock-options';
import { SDK_CLIENT_TYPES_ARCHIVE_NAME } from 'src/engine/core-modules/sdk-client/constants/sdk-client-types-archive-name';
import {
  SdkClientException,
  SdkClientExceptionCode,
} from 'src/engine/core-modules/sdk-client/exceptions/sdk-client.exception';
import { SdkClientGenerationService } from 'src/engine/core-modules/sdk-client/sdk-client-generation.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { streamToBuffer } from 'src/utils/stream-to-buffer';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';

const SDK_TYPE_REFERENCES_CACHE_MAX_ENTRIES = 8;
const SDK_TYPE_REFERENCES_CACHE_MAX_ENTRY_BYTES = 1024 * 1024;

@Injectable()
export class SdkClientArchiveService {
  private readonly typeReferencesCache = new Map<
    string,
    { checksum: string; content: Buffer }
  >();

  private readonly logger = new Logger(SdkClientArchiveService.name);

  constructor(
    private readonly fileStorageService: FileStorageService,
    @InjectWorkspaceScopedRepository(ApplicationEntity)
    private readonly applicationRepository: WorkspaceScopedRepository<ApplicationEntity>,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly sdkClientGenerationService: SdkClientGenerationService,
    private readonly cacheLockService: CacheLockService,
  ) {}

  async downloadAndExtractToPackage({
    workspaceId,
    applicationId,
    applicationUniversalIdentifier,
    targetPackagePath,
  }: {
    workspaceId: string;
    applicationId: string;
    applicationUniversalIdentifier: string;
    targetPackagePath: string;
  }): Promise<void> {
    const archiveBuffer = await this.downloadArchiveBufferOrGenerate({
      workspaceId,
      applicationId,
      applicationUniversalIdentifier,
    });

    await fs.rm(targetPackagePath, { recursive: true, force: true });
    await fs.mkdir(targetPackagePath, { recursive: true });

    const { default: unzipper } = await import('unzipper');
    const directory = await unzipper.Open.buffer(archiveBuffer);

    await directory.extract({ path: targetPackagePath });
  }

  async downloadArchiveBuffer({
    workspaceId,
    applicationId,
    applicationUniversalIdentifier,
  }: {
    workspaceId: string;
    applicationId: string;
    applicationUniversalIdentifier: string;
  }): Promise<Buffer> {
    return this.downloadArchiveBufferOrGenerate({
      workspaceId,
      applicationId,
      applicationUniversalIdentifier,
    });
  }

  async getClientModuleFromArchive({
    workspaceId,
    applicationId,
    applicationUniversalIdentifier,
    moduleName,
  }: {
    workspaceId: string;
    applicationId: string;
    applicationUniversalIdentifier: string;
    moduleName: SdkModuleName;
  }): Promise<Buffer> {
    const filePath = `dist/${moduleName}.mjs`;

    const archiveBuffer = await this.downloadArchiveBufferOrGenerate({
      workspaceId,
      applicationId,
      applicationUniversalIdentifier,
    });

    const { default: unzipper } = await import('unzipper');
    const directory = await unzipper.Open.buffer(archiveBuffer);

    const entry = directory.files.find(
      (file) => file.path === filePath || file.path === `./${filePath}`,
    );

    if (!entry) {
      throw new SdkClientException(
        `Module "${moduleName}" not found in SDK client archive for application "${applicationUniversalIdentifier}" in workspace "${workspaceId}"`,
        SdkClientExceptionCode.FILE_NOT_FOUND_IN_ARCHIVE,
      );
    }

    return entry.buffer();
  }

  async getClientTypeReferences(params: {
    workspaceId: string;
    applicationId: string;
    applicationUniversalIdentifier: string;
  }): Promise<Record<string, string>> {
    if (await this.isSdkClientOutdated(params)) {
      await this.downloadArchiveBufferOrGenerate(params);
    }

    const archiveIdentifier = {
      workspaceId: params.workspaceId,
      applicationUniversalIdentifier: params.applicationUniversalIdentifier,
      fileFolder: FileFolder.GeneratedSdkClient,
      resourcePath: SDK_CLIENT_TYPES_ARCHIVE_NAME,
    };
    const metadata =
      await this.fileStorageService.getFileMetadata(archiveIdentifier);
    const checksum = metadata?.checksum;
    const cacheKey = `${params.workspaceId}:${params.applicationUniversalIdentifier}`;
    const cached = readLruEntry({
      map: this.typeReferencesCache,
      key: cacheKey,
    });

    if (isDefined(checksum) && cached?.checksum === checksum) {
      return decodeFrontComponentTypeReferences(cached.content);
    }

    this.typeReferencesCache.delete(cacheKey);

    const archiveBuffer = await this.downloadTypesArchiveBufferOrThrow(params);
    const { default: unzipper } = await import('unzipper');
    const directory = await unzipper.Open.buffer(archiveBuffer);
    const archiveFiles = directory.files.map((file) => ({
      file,
      path: file.path.replace(/^\.\//, ''),
    }));
    const files = await Promise.all(
      archiveFiles
        .filter(({ file }) => file.type === 'File')
        .map(
          async ({ file, path }) =>
            [
              `/node_modules/twenty-client-sdk/${path}`,
              (await file.buffer()).toString(),
            ] as const,
        ),
    );
    const references = Object.fromEntries(files);

    if (!isDefined(checksum)) {
      return references;
    }

    const currentMetadata =
      await this.fileStorageService.getFileMetadata(archiveIdentifier);

    if (currentMetadata?.checksum !== checksum) {
      return references;
    }

    const content = encodeFrontComponentTypeReferencesOrThrow(references);

    if (content.length <= SDK_TYPE_REFERENCES_CACHE_MAX_ENTRY_BYTES) {
      writeLruEntry({
        map: this.typeReferencesCache,
        key: cacheKey,
        value: { checksum, content },
        maxEntries: SDK_TYPE_REFERENCES_CACHE_MAX_ENTRIES,
      });
    }

    return references;
  }

  async markSdkLayerFresh({
    applicationId,
    workspaceId,
  }: {
    applicationId: string;
    workspaceId: string;
  }): Promise<void> {
    await this.applicationRepository.update(
      workspaceId,
      { id: applicationId },
      { isSdkLayerStale: false },
    );

    await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
      'flatApplicationMaps',
    ]);
  }

  private async downloadArchiveBufferOrGenerate({
    workspaceId,
    applicationId,
    applicationUniversalIdentifier,
  }: {
    workspaceId: string;
    applicationId: string;
    applicationUniversalIdentifier: string;
  }): Promise<Buffer> {
    const storedArchiveBuffer = await this.readStoredArchiveBuffer({
      workspaceId,
      applicationUniversalIdentifier,
      resourcePath: SDK_CLIENT_ARCHIVE_NAME,
    });

    if (
      isDefined(storedArchiveBuffer) &&
      !(await this.isSdkClientOutdated({ workspaceId, applicationId }))
    ) {
      return storedArchiveBuffer;
    }

    const trigger = isDefined(storedArchiveBuffer)
      ? 'schema-change'
      : 'missing-archive';

    this.logger.warn(
      `SDK client archive missing or outdated for application "${applicationUniversalIdentifier}" in workspace "${workspaceId}" (${trigger}), generating on-the-fly`,
    );

    // Once the generation key changes every archive is missing at once:
    // concurrent first requests for one application wait for a single build.
    return this.cacheLockService.withLock(
      async () => {
        const isStillOutdated = await this.isSdkClientOutdated({
          workspaceId,
          applicationId,
          checkFreshness: true,
        });

        return (
          (isStillOutdated
            ? null
            : await this.readStoredArchiveBuffer({
                workspaceId,
                applicationUniversalIdentifier,
                resourcePath: SDK_CLIENT_ARCHIVE_NAME,
              })) ??
          this.sdkClientGenerationService.generateSdkClientForApplication({
            workspaceId,
            applicationId,
            applicationUniversalIdentifier,
            trigger,
          })
        );
      },
      `sdk-client-generation:${workspaceId}:${applicationId}`,
      SDK_CLIENT_GENERATION_LOCK_OPTIONS,
    );
  }

  // A schema change clears the checksum of a client built from the whole
  // workspace schema: see SdkClientInvalidationService.
  private async isSdkClientOutdated({
    workspaceId,
    applicationId,
    checkFreshness = false,
  }: {
    workspaceId: string;
    applicationId: string;
    checkFreshness?: boolean;
  }): Promise<boolean> {
    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(
        workspaceId,
        ['flatApplicationMaps'],
        { checkFreshness },
      );
    const flatApplication = flatApplicationMaps.byId[applicationId];

    return (
      isDefined(flatApplication) &&
      !isDefined(flatApplication.sdkClientCoreChecksum)
    );
  }

  private async downloadTypesArchiveBufferOrThrow(params: {
    workspaceId: string;
    applicationId: string;
    applicationUniversalIdentifier: string;
  }): Promise<Buffer> {
    const readStoredTypesArchiveBuffer = () =>
      this.readStoredArchiveBuffer({
        workspaceId: params.workspaceId,
        applicationUniversalIdentifier: params.applicationUniversalIdentifier,
        resourcePath: SDK_CLIENT_TYPES_ARCHIVE_NAME,
      });

    const storedTypesArchiveBuffer = await readStoredTypesArchiveBuffer();

    if (isDefined(storedTypesArchiveBuffer)) {
      return storedTypesArchiveBuffer;
    }

    await this.downloadArchiveBufferOrGenerate(params);

    const generatedTypesArchiveBuffer = await readStoredTypesArchiveBuffer();

    if (!isDefined(generatedTypesArchiveBuffer)) {
      throw new SdkClientException(
        `SDK client types not found for application "${params.applicationUniversalIdentifier}" in workspace "${params.workspaceId}"`,
        SdkClientExceptionCode.ARCHIVE_NOT_FOUND,
      );
    }

    return generatedTypesArchiveBuffer;
  }

  private async readStoredArchiveBuffer({
    workspaceId,
    applicationUniversalIdentifier,
    resourcePath,
  }: {
    workspaceId: string;
    applicationUniversalIdentifier: string;
    resourcePath: string;
  }): Promise<Buffer | null> {
    try {
      const stream = await this.fileStorageService.readFile({
        workspaceId,
        applicationUniversalIdentifier,
        fileFolder: FileFolder.GeneratedSdkClient,
        resourcePath,
      });

      return await streamToBuffer(stream);
    } catch (error) {
      if (
        error instanceof FileStorageException &&
        error.code === FileStorageExceptionCode.FILE_NOT_FOUND
      ) {
        return null;
      }

      throw error;
    }
  }
}

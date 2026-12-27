import { Injectable } from '@nestjs/common';

import crypto from 'crypto';
import { promises as fs } from 'fs';
import { dirname, join } from 'path';

import { LRUCache } from 'lru-cache';
import { EMPTY_YARN_LOCK_CONTENT } from 'twenty-shared/application';
import { FileFolder } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { type QueryRunner } from 'typeorm';

import { FileStorageExceptionCode } from 'src/engine/core-modules/file-storage/interfaces/file-storage-exception';

import { FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import {
  getLogicFunctionSeedProjectFiles,
  LogicFunctionSeedProjectFile,
} from 'src/engine/core-modules/logic-function/logic-function-resource/utils/get-logic-function-seed-project-files.util';
import { sanitizeApplicationPackageJson } from 'src/engine/core-modules/logic-function/logic-function-resource/utils/sanitize-application-package-json.util';
import {
  LogicFunctionException,
  LogicFunctionExceptionCode,
} from 'src/engine/metadata-modules/logic-function/logic-function.exception';
import { streamToBuffer } from 'src/utils/stream-to-buffer';

type Identifier = {
  workspaceId: string;
  applicationUniversalIdentifier: string;
};

type SeedSourceFilesParams = Identifier & {
  sourceHandlerPath: string;
  builtHandlerPath: string;
};

type SeedSourceFilesResult = {
  handlerName: string;
  checksum: string;
};

type UpdateSourceFilesParams = Omit<
  SeedSourceFilesParams,
  'builtHandlerPath'
> & {
  sourceHandlerCode: string;
  queryRunner?: QueryRunner;
};

type GetSourceCodeParams = Identifier & {
  sourceHandlerPath: string;
};

type GetBuiltCodeParams = Identifier & {
  builtHandlerPath: string;
};

type CopySourceParams = Identifier & {
  fromSourceHandlerPath: string;
  toSourceHandlerPath: string;
  fromBuiltHandlerPath: string;
  toBuiltHandlerPath: string;
};

const BUILT_CODE_CACHE_MAX_BYTES = 100 * 1024 * 1024;

@Injectable()
export class LogicFunctionResourceService {
  private readonly builtCodeCache = new LRUCache<string, string>({
    maxSize: BUILT_CODE_CACHE_MAX_BYTES,
  });

  constructor(private readonly fileStorageService: FileStorageService) {}

  async seedSourceFiles({
    workspaceId,
    applicationUniversalIdentifier,
    sourceHandlerPath,
    builtHandlerPath,
  }: SeedSourceFilesParams): Promise<SeedSourceFilesResult> {
    const seedProjectFiles = await getLogicFunctionSeedProjectFiles();

    const sourceFiles = seedProjectFiles.filter(
      (file: LogicFunctionSeedProjectFile) => file.name.endsWith('index.ts'),
    );
    const builtFiles = seedProjectFiles.filter(
      (file: LogicFunctionSeedProjectFile) => file.name.endsWith('.mjs'),
    );

    if (sourceFiles.length !== 1 || builtFiles.length !== 1) {
      throw new LogicFunctionException(
        'Logic function seed project should have one index.ts file and one index.mjs file',
        LogicFunctionExceptionCode.LOGIC_FUNCTION_INVALID_SEED_PROJECT,
      );
    }

    const sourceFile = sourceFiles[0];
    const builtFile = builtFiles[0];

    await this.fileStorageService.writeFile({
      workspaceId,
      applicationUniversalIdentifier,
      fileFolder: FileFolder.Source,
      resourcePath: sourceHandlerPath,
      sourceFile: sourceFile.content,
      settings: {
        isTemporaryFile: false,
        toDelete: false,
      },
    });

    await this.fileStorageService.writeFile({
      workspaceId,
      applicationUniversalIdentifier,
      fileFolder: FileFolder.BuiltLogicFunction,
      resourcePath: builtHandlerPath,
      sourceFile: builtFile.content,
      settings: {
        isTemporaryFile: false,
        toDelete: false,
      },
    });

    const checksum = crypto
      .createHash('md5')
      .update(builtFile.content)
      .digest('hex');

    return {
      handlerName: 'main',
      checksum,
    };
  }

  async uploadSourceFile({
    sourceHandlerPath,
    workspaceId,
    applicationUniversalIdentifier,
    sourceHandlerCode,
    queryRunner,
  }: UpdateSourceFilesParams): Promise<void> {
    await this.fileStorageService.writeFile({
      workspaceId,
      applicationUniversalIdentifier,
      fileFolder: FileFolder.Source,
      resourcePath: sourceHandlerPath,
      sourceFile: sourceHandlerCode,
      settings: { isTemporaryFile: false, toDelete: false },
      queryRunner,
    });
  }

  async deleteSourceFile({
    sourceHandlerPath,
    workspaceId,
    applicationUniversalIdentifier,
  }: GetSourceCodeParams): Promise<void> {
    await this.fileStorageService.deleteFile({
      workspaceId,
      applicationUniversalIdentifier,
      fileFolder: FileFolder.Source,
      resourcePath: sourceHandlerPath,
    });
  }

  async uploadBuiltFile({
    workspaceId,
    applicationUniversalIdentifier,
    builtHandlerPath,
    builtCode,
  }: Identifier & {
    builtHandlerPath: string;
    builtCode: string;
  }): Promise<void> {
    await this.fileStorageService.writeFile({
      workspaceId,
      applicationUniversalIdentifier,
      fileFolder: FileFolder.BuiltLogicFunction,
      resourcePath: builtHandlerPath,
      sourceFile: builtCode,
      settings: {
        isTemporaryFile: false,
        toDelete: false,
      },
    });
  }

  async builtFileExists({
    workspaceId,
    applicationUniversalIdentifier,
    builtHandlerPath,
  }: GetBuiltCodeParams): Promise<boolean> {
    return this.fileStorageService.checkFileExists({
      workspaceId,
      applicationUniversalIdentifier,
      fileFolder: FileFolder.BuiltLogicFunction,
      resourcePath: builtHandlerPath,
    });
  }

  async getSourceFile({
    sourceHandlerPath,
    workspaceId,
    applicationUniversalIdentifier,
  }: GetSourceCodeParams): Promise<string | null> {
    try {
      return (
        await streamToBuffer(
          await this.fileStorageService.readFile({
            workspaceId,
            applicationUniversalIdentifier,
            fileFolder: FileFolder.Source,
            resourcePath: sourceHandlerPath,
          }),
        )
      ).toString('utf-8');
    } catch (error) {
      if (
        isDefined(error) &&
        typeof error === 'object' &&
        'code' in error &&
        error.code === FileStorageExceptionCode.FILE_NOT_FOUND
      ) {
        return null;
      }
      throw error;
    }
  }

  async copyResources({
    fromSourceHandlerPath,
    toSourceHandlerPath,
    fromBuiltHandlerPath,
    toBuiltHandlerPath,
    workspaceId,
    applicationUniversalIdentifier,
  }: CopySourceParams): Promise<void> {
    await this.fileStorageService.copyFileByPath({
      from: {
        workspaceId,
        applicationUniversalIdentifier,
        fileFolder: FileFolder.Source,
        resourcePath: fromSourceHandlerPath,
      },
      to: {
        workspaceId,
        applicationUniversalIdentifier,
        fileFolder: FileFolder.Source,
        resourcePath: toSourceHandlerPath,
      },
    });

    const builtFileExists = await this.fileStorageService.checkFileExists({
      workspaceId,
      applicationUniversalIdentifier,
      fileFolder: FileFolder.BuiltLogicFunction,
      resourcePath: fromBuiltHandlerPath,
    });

    if (!builtFileExists) {
      return;
    }

    await this.fileStorageService.copyFileByPath({
      from: {
        workspaceId,
        applicationUniversalIdentifier,
        fileFolder: FileFolder.BuiltLogicFunction,
        resourcePath: fromBuiltHandlerPath,
      },
      to: {
        workspaceId,
        applicationUniversalIdentifier,
        fileFolder: FileFolder.BuiltLogicFunction,
        resourcePath: toBuiltHandlerPath,
      },
    });
  }

  async copyDependenciesInMemory({
    applicationUniversalIdentifier,
    workspaceId,
    inMemoryFolderPath,
  }: {
    applicationUniversalIdentifier: string;
    workspaceId: string;
    inMemoryFolderPath: string;
  }) {
    const yarnLockExists = await this.fileStorageService.checkFileExists({
      workspaceId,
      applicationUniversalIdentifier,
      fileFolder: FileFolder.Dependencies,
      resourcePath: 'yarn.lock',
    });

    const promises = [];

    promises.push(
      this.fileStorageService.downloadFile({
        workspaceId,
        applicationUniversalIdentifier,
        fileFolder: FileFolder.Dependencies,
        resourcePath: 'package.json',
        localPath: join(inMemoryFolderPath, 'package.json'),
      }),
    );

    if (yarnLockExists) {
      promises.push(
        this.fileStorageService.downloadFile({
          workspaceId,
          applicationUniversalIdentifier,
          fileFolder: FileFolder.Dependencies,
          resourcePath: 'yarn.lock',
          localPath: join(inMemoryFolderPath, 'yarn.lock'),
        }),
      );
    } else {
      const yarnLockPath = join(inMemoryFolderPath, 'yarn.lock');

      promises.push(
        fs
          .mkdir(dirname(yarnLockPath), { recursive: true })
          .then(() =>
            fs.writeFile(yarnLockPath, EMPTY_YARN_LOCK_CONTENT, 'utf-8'),
          ),
      );
    }

    await Promise.all(promises);

    const packageJsonPath = join(inMemoryFolderPath, 'package.json');

    await fs.writeFile(
      packageJsonPath,
      sanitizeApplicationPackageJson(
        await fs.readFile(packageJsonPath, 'utf-8'),
      ),
      'utf-8',
    );
  }

  async getBuiltCode({
    builtHandlerPath,
    workspaceId,
    applicationUniversalIdentifier,
    checksum,
  }: GetBuiltCodeParams & { checksum?: string | null }): Promise<string> {
    const cacheKey = `${workspaceId}:${checksum}`;
    const cachedBuiltCode = this.builtCodeCache.get(cacheKey);

    if (isDefined(cachedBuiltCode)) {
      return cachedBuiltCode;
    }

    const builtFile = await streamToBuffer(
      await this.fileStorageService.readFile({
        workspaceId,
        applicationUniversalIdentifier,
        fileFolder: FileFolder.BuiltLogicFunction,
        resourcePath: builtHandlerPath,
      }),
    );
    const builtCode = builtFile.toString('utf-8');

    if (crypto.createHash('md5').update(builtFile).digest('hex') === checksum) {
      this.builtCodeCache.set(cacheKey, builtCode, {
        size: Math.max(builtFile.byteLength, 1),
      });
    }

    return builtCode;
  }

  async copyBuiltCodeInMemory({
    builtHandlerPath,
    workspaceId,
    applicationUniversalIdentifier,
    inMemoryDestinationPath,
  }: GetBuiltCodeParams & {
    inMemoryDestinationPath: string;
  }): Promise<string> {
    const localPath = join(inMemoryDestinationPath, builtHandlerPath);

    await this.fileStorageService.downloadFile({
      workspaceId,
      applicationUniversalIdentifier,
      fileFolder: FileFolder.BuiltLogicFunction,
      resourcePath: builtHandlerPath,
      localPath,
    });

    return localPath;
  }
}

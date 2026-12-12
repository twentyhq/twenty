import { Logger } from '@nestjs/common';

import fs from 'fs';
import { dirname } from 'path';
import { Readable } from 'stream';
import { pipeline } from 'stream/promises';

import {
  CopyObjectCommand,
  type CopyObjectCommandInput,
  type CreateBucketCommandInput,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  type HeadBucketCommandInput,
  HeadObjectCommand,
  ListObjectsV2Command,
  NotFound,
  PutObjectCommand,
  S3,
  type S3ClientConfig,
} from '@aws-sdk/client-s3';
import { Upload } from '@aws-sdk/lib-storage';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import {
  FILE_STORAGE_S3_CONNECTION_TIMEOUT_MS,
  FILE_STORAGE_S3_MAX_SOCKETS,
  FILE_STORAGE_S3_METADATA_CONNECTION_TIMEOUT_MS,
  FILE_STORAGE_S3_METADATA_MAX_ATTEMPTS,
  FILE_STORAGE_S3_METADATA_MAX_SOCKETS,
  FILE_STORAGE_S3_METADATA_REQUEST_TIMEOUT_MS,
  FILE_STORAGE_S3_REQUEST_TIMEOUT_MS,
  FILE_STORAGE_S3_SLOW_REQUEST_THRESHOLD_MS,
} from 'src/engine/core-modules/file-storage/constants/s3-client-timeouts.constant';
import { type StorageDriver } from 'src/engine/core-modules/file-storage/drivers/interfaces/storage-driver.interface';
import { type FileStorageMetadata } from 'src/engine/core-modules/file-storage/types/file-storage-metadata.type';
import {
  FileStorageException,
  FileStorageExceptionCode,
} from 'src/engine/core-modules/file-storage/interfaces/file-storage-exception';
import { type ByteRange } from 'src/engine/core-modules/file-storage/types/byte-range.type';
import { addS3ContentMd5Middleware } from 'src/engine/core-modules/file-storage/utils/add-s3-content-md5-middleware.util';
import { buildAwsRequestHandlerOptions } from 'src/utils/aws-request-handler.util';
import { propagateDestroyToSource } from 'src/utils/propagate-destroy-to-source.util';

export interface S3DriverOptions extends S3ClientConfig {
  bucketName: string;
  endpoint?: string;
  region: string;
  presignEnabled?: boolean;
  presignEndpoint?: string;
}

export class S3Driver implements StorageDriver {
  private s3Client: S3;
  private metadataClient: S3;
  private presignClient: S3 | undefined;
  private presignEndpoint: string | undefined;
  private bucketName: string;
  private readonly logger = new Logger(S3Driver.name);
  private supportsConditionalCopy = true;
  private supportsCopyChecksum = true;

  constructor(options: S3DriverOptions) {
    const {
      bucketName,
      region,
      endpoint,
      presignEnabled,
      presignEndpoint,
      ...s3Options
    } = options;

    if (!bucketName || !region) {
      return;
    }

    const requestHandler = buildAwsRequestHandlerOptions({
      requestTimeoutMs: FILE_STORAGE_S3_REQUEST_TIMEOUT_MS,
      connectionTimeoutMs: FILE_STORAGE_S3_CONNECTION_TIMEOUT_MS,
      maxSockets: FILE_STORAGE_S3_MAX_SOCKETS,
    });

    this.s3Client = new S3({ ...s3Options, region, endpoint, requestHandler });
    addS3ContentMd5Middleware(this.s3Client);

    this.metadataClient = new S3({
      ...s3Options,
      region,
      endpoint,
      maxAttempts: FILE_STORAGE_S3_METADATA_MAX_ATTEMPTS,
      responseChecksumValidation: 'WHEN_REQUIRED',
      requestHandler: buildAwsRequestHandlerOptions({
        requestTimeoutMs: FILE_STORAGE_S3_METADATA_REQUEST_TIMEOUT_MS,
        connectionTimeoutMs: FILE_STORAGE_S3_METADATA_CONNECTION_TIMEOUT_MS,
        maxSockets: FILE_STORAGE_S3_METADATA_MAX_SOCKETS,
      }),
    });
    this.bucketName = bucketName;

    if (presignEnabled) {
      this.presignEndpoint = presignEndpoint ?? endpoint;
      this.presignClient = presignEndpoint
        ? new S3({
            ...s3Options,
            region,
            endpoint: presignEndpoint,
            requestHandler,
          })
        : this.s3Client;
    }
  }

  public get client(): S3 {
    return this.s3Client;
  }

  async readFile(params: {
    filePath: string;
    byteRange?: ByteRange;
  }): Promise<Readable> {
    const command = new GetObjectCommand({
      Key: params.filePath,
      Bucket: this.bucketName,
      Range: isDefined(params.byteRange)
        ? `bytes=${params.byteRange.startByte}-${params.byteRange.endByte}`
        : undefined,
    });

    try {
      const file = await this.s3Client.send(command);

      if (!file || !file.Body || !(file.Body instanceof Readable)) {
        throw new Error('Unable to get file stream');
      }

      return propagateDestroyToSource(file.Body);
    } catch (error) {
      if (error.name === 'NoSuchKey') {
        throw new FileStorageException(
          'File not found',
          FileStorageExceptionCode.FILE_NOT_FOUND,
        );
      }

      throw error;
    }
  }

  async readFilePrefix(params: {
    filePath: string;
    byteCount: number;
  }): Promise<Buffer> {
    const command = new GetObjectCommand({
      Key: params.filePath,
      Bucket: this.bucketName,
      Range: `bytes=0-${params.byteCount - 1}`,
    });

    try {
      return await this.measureRequest(
        { operation: 'GetObjectPrefix', key: params.filePath },
        async () => {
          try {
            const file = await this.metadataClient.send(command);

            if (!isDefined(file?.Body)) {
              throw new FileStorageException(
                'Unable to get file body',
                FileStorageExceptionCode.FILE_NOT_FOUND,
              );
            }

            return Buffer.from(await file.Body.transformToByteArray());
          } catch (error) {
            if (error.name === 'InvalidRange') {
              return Buffer.alloc(0);
            }

            throw error;
          }
        },
      );
    } catch (error) {
      if (error.name === 'NoSuchKey') {
        throw new FileStorageException(
          'File not found',
          FileStorageExceptionCode.FILE_NOT_FOUND,
        );
      }

      throw error;
    }
  }

  async writeFile(params: {
    filePath: string;
    sourceFile: Buffer | Uint8Array | string;
    mimeType: string | undefined;
  }): Promise<void> {
    const command = new PutObjectCommand({
      Key: params.filePath,
      Body: params.sourceFile,
      ContentType: params.mimeType,
      Bucket: this.bucketName,
    });

    await this.s3Client.send(command);
  }

  async writeFileStream(params: {
    filePath: string;
    stream: Readable;
    mimeType: string | undefined;
  }): Promise<void> {
    // Upload streams with bounded memory; PutObjectCommand needs the whole payload upfront.
    const upload = new Upload({
      client: this.s3Client,
      params: {
        Bucket: this.bucketName,
        Key: params.filePath,
        Body: params.stream,
        ContentType: params.mimeType,
      },
    });

    await upload.done();
  }

  async getFileMetadata(params: {
    filePath: string;
  }): Promise<FileStorageMetadata | null> {
    return this.measureRequest(
      { operation: 'HeadObject', key: params.filePath },
      async () => {
        try {
          const head = await this.metadataClient.send(
            new HeadObjectCommand({
              Bucket: this.bucketName,
              Key: params.filePath,
            }),
          );

          return { size: head.ContentLength ?? 0, checksum: head.ETag };
        } catch (error) {
          if (error instanceof NotFound) {
            return null;
          }

          throw error;
        }
      },
    );
  }

  async getContentSha256(params: { filePath: string }): Promise<string | null> {
    return this.measureRequest(
      { operation: 'HeadObject', key: params.filePath },
      async () => {
        try {
          const head = await this.metadataClient.send(
            new HeadObjectCommand({
              Bucket: this.bucketName,
              Key: params.filePath,
              ChecksumMode: 'ENABLED',
            }),
          );

          // A composite checksum is one of part checksums, not of the content.
          return isDefined(head.ChecksumSHA256) &&
            head.ChecksumType !== 'COMPOSITE'
            ? Buffer.from(head.ChecksumSHA256, 'base64').toString('hex')
            : null;
        } catch (error) {
          if (error instanceof NotFound) {
            return null;
          }

          throw error;
        }
      },
    );
  }

  private async measureRequest<TResult>(
    { operation, key }: { operation: string; key: string },
    request: () => Promise<TResult>,
  ): Promise<TResult> {
    const startedAt = Date.now();

    try {
      const result = await request();
      const durationMs = Date.now() - startedAt;
      const message = `S3 ${operation} ${key} succeeded in ${durationMs}ms`;

      if (durationMs >= FILE_STORAGE_S3_SLOW_REQUEST_THRESHOLD_MS) {
        this.logger.warn(message);
      } else {
        this.logger.debug(message);
      }

      return result;
    } catch (error) {
      const durationMs = Date.now() - startedAt;

      this.logger.warn(
        `S3 ${operation} ${key} failed after ${durationMs}ms: ${error?.name ?? 'Error'} ${error?.message ?? ''}`,
      );

      throw error;
    }
  }

  private async createFolder(path: string) {
    return fs.mkdirSync(path, { recursive: true });
  }

  async downloadFile(params: {
    onStoragePath: string;
    localPath: string;
  }): Promise<void> {
    await this.createFolder(dirname(params.localPath));

    const fileStream = await this.readFile({
      filePath: params.onStoragePath,
    });

    await pipeline(fileStream, fs.createWriteStream(params.localPath));
  }

  async delete(params: {
    folderPath: string;
    filename?: string;
  }): Promise<void> {
    if (params.filename) {
      const deleteCommand = new DeleteObjectCommand({
        Key: `${params.folderPath}/${params.filename}`,
        Bucket: this.bucketName,
      });

      await this.s3Client.send(deleteCommand);
    } else {
      await this.emptyS3Directory(params.folderPath);

      const deleteEmptyFolderCommand = new DeleteObjectCommand({
        Key: `${params.folderPath}`,
        Bucket: this.bucketName,
      });

      await this.s3Client.send(deleteEmptyFolderCommand);
    }
  }

  async move(params: {
    from: { folderPath: string; filename?: string };
    to: { folderPath: string; filename?: string };
    ifMatchChecksum?: string;
  }): Promise<void> {
    if (!params.from.filename || !params.to.filename) {
      await this.moveS3Folder(params);

      return;
    }

    const fromKey = `${params.from.folderPath}/${params.from.filename}`;
    const toKey = `${params.to.folderPath}/${params.to.filename}`;

    try {
      const head = await this.s3Client.send(
        new HeadObjectCommand({
          Bucket: this.bucketName,
          Key: fromKey,
        }),
      );

      // Backends without CopySourceIfMatch get an unconditional copy, so this is their only check.
      if (
        isDefined(params.ifMatchChecksum) &&
        head.ETag !== params.ifMatchChecksum
      ) {
        throw new FileStorageException(
          `Object at ${fromKey} changed since it was inspected`,
          FileStorageExceptionCode.PRECONDITION_FAILED,
        );
      }

      await this.copyObjectIfMatch({
        fromKey,
        toKey,
        ifMatchChecksum: params.ifMatchChecksum,
      });

      await this.s3Client.send(
        new DeleteObjectCommand({
          Bucket: this.bucketName,
          Key: fromKey,
        }),
      );
    } catch (error) {
      if (error.name === 'NotFound') {
        throw new FileStorageException(
          'File not found',
          FileStorageExceptionCode.FILE_NOT_FOUND,
        );
      }

      if (error.name === 'PreconditionFailed') {
        throw new FileStorageException(
          `Object at ${fromKey} changed since it was inspected`,
          FileStorageExceptionCode.PRECONDITION_FAILED,
        );
      }

      throw error;
    }
  }

  // Some S3-compatible backends (e.g. OVHcloud) reject CopySourceIfMatch with 501.
  private async copyObjectIfMatch({
    fromKey,
    toKey,
    ifMatchChecksum,
  }: {
    fromKey: string;
    toKey: string;
    ifMatchChecksum?: string;
  }): Promise<void> {
    const copyInput = {
      CopySource: `${this.bucketName}/${fromKey}`,
      Bucket: this.bucketName,
      Key: toKey,
    };

    if (isDefined(ifMatchChecksum) && this.supportsConditionalCopy) {
      try {
        await this.copyObjectWithContentSha256({
          ...copyInput,
          CopySourceIfMatch: ifMatchChecksum,
        });

        return;
      } catch (error) {
        const isNotImplemented =
          error.name === 'NotImplemented' ||
          error.$metadata?.httpStatusCode === 501;

        if (!isNotImplemented) {
          throw error;
        }

        this.supportsConditionalCopy = false;
        this.logger.warn(
          'S3 backend does not support CopySourceIfMatch, falling back to unconditional copies',
        );
      }
    }

    await this.copyObjectWithContentSha256(copyInput);
  }

  // S3 only keeps a SHA-256 of the copy when asked to. A backend that refuses the option gets a plain copy from then on.
  private async copyObjectWithContentSha256(
    copyInput: CopyObjectCommandInput,
  ): Promise<void> {
    if (!this.supportsCopyChecksum) {
      await this.s3Client.send(new CopyObjectCommand(copyInput));

      return;
    }

    try {
      await this.s3Client.send(
        new CopyObjectCommand({ ...copyInput, ChecksumAlgorithm: 'SHA256' }),
      );
    } catch (error) {
      const statusCode = error.$metadata?.httpStatusCode;

      if (statusCode !== 400 && statusCode !== 501) {
        throw error;
      }

      // Thrown again when the option was not what the backend refused.
      await this.s3Client.send(new CopyObjectCommand(copyInput));

      this.supportsCopyChecksum = false;
      this.logger.warn(
        'S3 backend does not support a checksum algorithm on CopyObject, copying without it',
      );
    }
  }

  async copy(params: {
    from: { folderPath: string; filename?: string };
    to: { folderPath: string; filename?: string };
  }): Promise<void> {
    if (!params.from.filename && params.to.filename) {
      throw new Error('Cannot copy folder to file');
    }

    const fromKey = `${params.from.folderPath}/${params.from.filename || ''}`;
    const toKey = `${params.to.folderPath}/${params.to.filename || ''}`;

    if (isDefined(params.from.filename)) {
      try {
        await this.s3Client.send(
          new HeadObjectCommand({
            Bucket: this.bucketName,
            Key: fromKey,
          }),
        );

        await this.s3Client.send(
          new CopyObjectCommand({
            CopySource: `${this.bucketName}/${fromKey}`,
            Bucket: this.bucketName,
            Key: toKey,
          }),
        );

        return;
      } catch (error) {
        if (error.name === 'NotFound') {
          throw new FileStorageException(
            'File not found',
            FileStorageExceptionCode.FILE_NOT_FOUND,
          );
        }
        throw error;
      }
    }

    const listedObjects = await this.s3Client.send(
      new ListObjectsV2Command({
        Bucket: this.bucketName,
        Prefix: fromKey,
      }),
    );

    if (!listedObjects.Contents || listedObjects.Contents.length === 0) {
      throw new Error(`No objects found in the source folder ${fromKey}.`);
    }

    for (const object of listedObjects.Contents) {
      const folderAndFilePaths = this.extractFolderAndFilePaths(object.Key);

      if (!isDefined(folderAndFilePaths)) {
        continue;
      }

      const { fromFolderPath, filename } = folderAndFilePaths;

      const toFolderPath = fromFolderPath.replace(
        params.from.folderPath,
        params.to.folderPath,
      );

      if (!isDefined(toFolderPath)) {
        continue;
      }

      await this.copy({
        from: { folderPath: fromFolderPath, filename },
        to: { folderPath: toFolderPath, filename },
      });
    }
  }

  async checkFileExists(params: { filePath: string }): Promise<boolean> {
    try {
      await this.s3Client.send(
        new HeadObjectCommand({
          Bucket: this.bucketName,
          Key: params.filePath,
        }),
      );
    } catch (error) {
      if (error instanceof NotFound) {
        return false;
      }

      throw error;
    }

    return true;
  }

  async checkFolderExists(params: { folderPath: string }): Promise<boolean> {
    try {
      const listCommand = new ListObjectsV2Command({
        Bucket: this.bucketName,
        Prefix: params.folderPath,
        MaxKeys: 1,
      });

      const result = await this.s3Client.send(listCommand);

      return (result.Contents && result.Contents.length > 0) || false;
    } catch (error) {
      if (error instanceof NotFound) {
        return false;
      }

      throw error;
    }
  }

  async getPresignedUrl(params: {
    filePath: string;
    expiresInSeconds?: number;
    responseContentType?: string;
    responseContentDisposition?: string;
    responseCacheControl?: string;
  }): Promise<string | null> {
    if (!this.presignClient) {
      return null;
    }

    const command = new GetObjectCommand({
      Bucket: this.bucketName,
      Key: params.filePath,
      ResponseContentType: params.responseContentType,
      ResponseContentDisposition: params.responseContentDisposition,
      ResponseCacheControl: params.responseCacheControl,
    });

    return getSignedUrl(this.presignClient, command, {
      expiresIn: params.expiresInSeconds ?? 900,
    });
  }

  async getPresignedUploadUrl(params: {
    filePath: string;
    contentType: string;
    contentLength: number;
    expiresInSeconds?: number;
  }): Promise<string | null> {
    if (!this.presignClient) {
      return null;
    }

    const command = new PutObjectCommand({
      Bucket: this.bucketName,
      Key: params.filePath,
      ContentType: params.contentType,
      ContentLength: params.contentLength,
    });

    // Signed so the client cannot upload a different type or size than declared.
    return getSignedUrl(this.presignClient, command, {
      expiresIn: params.expiresInSeconds ?? 900,
      signableHeaders: new Set(['content-type', 'content-length']),
    });
  }

  async getPresignedUrlHostname(): Promise<string | null> {
    if (!isDefined(this.presignClient)) {
      return null;
    }

    if (isDefined(this.presignEndpoint)) {
      return new URL(this.presignEndpoint).hostname;
    }

    // The SDK's own rules, so partitions, FIPS and dual-stack match the URLs it signs.
    const { config } = this.presignClient;
    const { url } = config.endpointProvider({
      Bucket: this.bucketName,
      Region: await config.region(),
      ForcePathStyle: config.forcePathStyle,
      UseFIPS: await config.useFipsEndpoint(),
      UseDualStack: await config.useDualstackEndpoint(),
    });

    return url.hostname;
  }

  async checkBucketExists(args: HeadBucketCommandInput) {
    try {
      await this.s3Client.headBucket(args);

      return true;
    } catch (error) {
      if (error instanceof NotFound) {
        return false;
      }

      throw error;
    }
  }

  async createBucket(args: CreateBucketCommandInput) {
    const exist = await this.checkBucketExists({
      Bucket: args.Bucket,
    });

    if (exist) {
      return;
    }

    return this.s3Client.createBucket(args);
  }

  private async fetchS3FolderContents(folderPath: string) {
    const listParams = {
      Bucket: this.bucketName,
      Prefix: folderPath,
    };

    const listObjectsCommand = new ListObjectsV2Command(listParams);
    const listedObjects = await this.s3Client.send(listObjectsCommand);

    return listedObjects;
  }

  private async emptyS3Directory(folderPath: string) {
    const listedObjects = await this.fetchS3FolderContents(folderPath);

    if (
      !isDefined(listedObjects.Contents) ||
      listedObjects.Contents.length === 0
    ) {
      return;
    }

    const deleteParams = {
      Bucket: this.bucketName,
      Delete: {
        Objects: listedObjects.Contents.map(({ Key }) => {
          return { Key };
        }),
      },
    };

    const deleteObjectCommand = new DeleteObjectsCommand(deleteParams);

    const { Errors: deleteErrors } =
      await this.s3Client.send(deleteObjectCommand);

    // DeleteObjects reports per-key failures in a 200 response.
    if (isNonEmptyArray(deleteErrors)) {
      const [firstError] = deleteErrors;

      throw new Error(
        `Failed to delete ${deleteErrors.length} object(s) in ${folderPath}: ${firstError.Code} ${firstError.Message} (${firstError.Key})`,
      );
    }

    if (listedObjects.IsTruncated) {
      await this.emptyS3Directory(folderPath);
    }
  }

  private extractFolderAndFilePaths(objectKey: string | undefined) {
    if (!isDefined(objectKey)) {
      return;
    }

    const result = /(?<folder>.*)\/(?<file>.*)/.exec(objectKey);

    if (!isDefined(result) || !isDefined(result.groups)) {
      return;
    }

    const fromFolderPath = result.groups.folder;
    const filename = result.groups.file;

    return { fromFolderPath, filename };
  }

  private async moveS3Folder(params: {
    from: { folderPath: string };
    to: { folderPath: string };
  }): Promise<void> {
    const fromKey = `${params.from.folderPath}`;

    const listedObjects = await this.fetchS3FolderContents(fromKey);

    if (!listedObjects.Contents || listedObjects.Contents.length === 0) {
      throw new Error(
        `No objects found in the source folder ${params.from.folderPath}.`,
      );
    }

    for (const object of listedObjects.Contents) {
      const folderAndFilePaths = this.extractFolderAndFilePaths(object.Key);

      if (!isDefined(folderAndFilePaths)) {
        continue;
      }

      const { fromFolderPath, filename } = folderAndFilePaths;

      const toFolderPath = fromFolderPath.replace(
        params.from.folderPath,
        params.to.folderPath,
      );

      if (!isDefined(toFolderPath)) {
        continue;
      }

      await this.move({
        from: { folderPath: fromFolderPath, filename },
        to: { folderPath: toFolderPath, filename },
      });
    }
  }
}

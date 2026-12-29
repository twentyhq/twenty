import { Inject, Injectable, Logger } from '@nestjs/common';

import { msg, t } from '@lingui/core/macro';
import { type Request } from 'express';
import { setTimeout } from 'node:timers/promises';
import { Readable } from 'stream';
import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { PermissionFlagType } from 'twenty-shared/constants';
import { FileFolder } from 'twenty-shared/types';
import { formatRecordExportHeader, isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';
import { z } from 'zod';

import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { isApiKeyActive } from 'src/engine/core-modules/api-key/utils/is-api-key-active.util';
import { isApiKeyAuthContext } from 'src/engine/core-modules/auth/guards/is-api-key-auth-context.guard';
import { buildApiKeyAuthContext } from 'src/engine/core-modules/auth/utils/build-api-key-auth-context.util';
import { type RecordExportRequester } from 'src/engine/core-modules/record-export/types/record-export-requester.type';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { JwtTokenTypeEnum } from 'src/engine/core-modules/auth/types/jwt-token-type.enum';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { buildUserAuthContext } from 'src/engine/core-modules/auth/utils/build-user-auth-context.util';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import { FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { FILE_STATUS } from 'src/engine/core-modules/file/types/file-status.type';
import { JwtWrapperService } from 'src/engine/core-modules/jwt/services/jwt-wrapper.service';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { buildApplicationQueueJobScope } from 'src/engine/core-modules/application/utils/build-application-queue-job-scope.util';
import {
  RECORD_EXPORT_CONNECTION_TTL_MS,
  RECORD_EXPORT_DOWNLOAD_TOKEN_TTL_SECONDS,
  RECORD_EXPORT_INLINE_MAX_RECORD_COUNT,
  RECORD_EXPORT_MAX_DURATION_MS,
  RECORD_EXPORT_MAX_FILE_BYTES,
  RECORD_EXPORT_PROGRESS_INTERVAL_MS,
} from 'src/engine/core-modules/record-export/constants/record-export.constants';
import { UPDATE_OWNED_KEY_LEASE_SCRIPT } from 'src/engine/core-modules/cache-storage/constants/update-owned-key-lease-script.constant';
import { type RecordExportDTO } from 'src/engine/core-modules/record-export/dtos/record-export.dto';
import { isApiKeyRecordExportRequester } from 'src/engine/core-modules/record-export/guards/is-api-key-record-export-requester.guard';
import { RecordExportException } from 'src/engine/core-modules/record-export/record-export.exception';
import { type RecordExportAuthContext } from 'src/engine/core-modules/record-export/types/record-export-auth-context.type';
import { type RecordExportDownloadRequest } from 'src/engine/core-modules/record-export/types/record-export-download-request.type';
import { type RecordExportSession } from 'src/engine/core-modules/record-export/types/record-export-session.type';
import { type RecordExportDownloadTokenJwtPayload } from 'src/engine/core-modules/record-export/types/record-export-download-token-jwt-payload.type';
import { type RecordExportQueryParameters } from 'src/engine/core-modules/record-export/types/record-export-parameters.type';
import { type RecordExportQueryContext } from 'src/engine/core-modules/record-export/types/record-export-query-context.type';
import { type RecordExport } from 'src/engine/core-modules/record-export/types/record-export.type';
import { RecordExportQueryService } from 'src/engine/core-modules/record-export/services/record-export-query.service';
import { computeRecordExportPermissionsHash } from 'src/engine/core-modules/record-export/utils/compute-record-export-permissions-hash.util';
import { UserSessionCookieService } from 'src/engine/core-modules/user-session/services/user-session-cookie.service';
import { hashUserSessionToken } from 'src/engine/core-modules/user-session/utils/hash-user-session-token.util';
import { UserWorkspaceService } from 'src/engine/core-modules/user-workspace/user-workspace.service';
import { fromUserEntityToFlat } from 'src/engine/core-modules/user/utils/from-user-entity-to-flat.util';
import { fromWorkspaceEntityToFlat } from 'src/engine/core-modules/workspace/utils/from-workspace-entity-to-flat.util';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { wrapAsyncIteratorWithLifecycle } from 'src/engine/subscriptions/utils/wrap-async-iterator-with-lifecycle';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { ApplicationGrantRoleLookupService } from 'src/engine/core-modules/application/application-grant-role-lookup/services/application-grant-role-lookup.service';
import { type WorkspaceCacheOrDerivedCacheKeyName } from 'src/engine/workspace-cache/types/workspace-cache-key.type';

const RECORD_EXPORT_PERMISSION_CACHE_KEYS: WorkspaceCacheOrDerivedCacheKeyName[] =
  [
    'rolesPermissions',
    'roleIdsByTarget',
    'flatRoleMaps',
    'flatRowLevelPermissionPredicateMaps',
    'flatRowLevelPermissionPredicateGroupMaps',
    'flatWorkspaceMemberMaps',
    'flatObjectMetadataMaps',
    'flatFieldMetadataMaps',
  ];

const recordExportProgressSchema = z.object({
  processedRecordCount: z.number().int().nonnegative(),
  totalRecordCount: z.number().int().nonnegative().nullable(),
  errorMessage: z.string().optional(),
});

@Injectable()
export class RecordExportWorkspaceService {
  private readonly logger = new Logger(RecordExportWorkspaceService.name);

  constructor(
    private readonly coreEntityCacheService: CoreEntityCacheService,
    private readonly applicationGrantRoleLookupService: ApplicationGrantRoleLookupService,
    private readonly userWorkspaceService: UserWorkspaceService,
    private readonly settingPermissionsService: SettingPermissionsService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly recordExportQueryService: RecordExportQueryService,
    private readonly userSessionCookieService: UserSessionCookieService,
    @Inject(CacheStorageNamespace.EngineRecordExport)
    private readonly cacheStorageService: CacheStorageService,
    @InjectWorkspaceScopedRepository(FileEntity)
    private readonly fileRepository: WorkspaceScopedRepository<FileEntity>,
    @InjectMessageQueue(MessageQueue.recordExportQueue)
    private readonly messageQueueService: MessageQueueService,
    private readonly fileStorageService: FileStorageService,
    private readonly jwtWrapperService: JwtWrapperService,
  ) {}

  async stream(input: {
    parameters: RecordExportQueryParameters;
    authContext: WorkspaceAuthContext;
    requestTokenHash: string;
  }): Promise<AsyncIterableIterator<RecordExportDTO>> {
    const service = this;
    const { recordExport, context } = await this.create(input);
    const firstPage = await this.recordExportQueryService.readPage({
      context,
      first: RECORD_EXPORT_INLINE_MAX_RECORD_COUNT,
    });

    if (!firstPage.results.pageInfo.hasNextPage) {
      const downloadPath = await this.writeInline({
        recordExport,
        csv: [
          formatRecordExportHeader(context.columns),
          ...context.formatPage(firstPage),
        ],
      });

      return (async function* () {
        yield {
          id: recordExport.id,
          filename: recordExport.filename,
          progress: 100,
          errorMessage: null,
          downloadPath,
        };
      })();
    }

    await this.acquireSlot(recordExport);
    let downloadReady = false;
    let jobId: string;

    async function* events(
      signal: AbortSignal,
    ): AsyncGenerator<RecordExportDTO> {
      while (!signal.aborted) {
        const updated = await service.getProgress(recordExport, jobId);
        if (signal.aborted) {
          return;
        }
        downloadReady = isDefined(updated.downloadPath);
        yield updated;
        if (downloadReady || isDefined(updated.errorMessage)) {
          return;
        }
        await setTimeout(RECORD_EXPORT_PROGRESS_INTERVAL_MS, undefined, {
          signal,
        });
      }
    }

    const stream = wrapAsyncIteratorWithLifecycle(events, {
      heartbeatStart: 'immediate',
      heartbeatErrorBehavior: 'close',
      heartbeatIntervalMs: RECORD_EXPORT_PROGRESS_INTERVAL_MS,
      onHeartbeat: async () => {
        if (downloadReady) {
          return false;
        }
        if (
          Date.now() - recordExport.createdAt > RECORD_EXPORT_MAX_DURATION_MS ||
          !(await this.updateLease(
            recordExport,
            RECORD_EXPORT_CONNECTION_TTL_MS,
          ))
        ) {
          throw new RecordExportException(
            'The export was interrupted. Please try again.',
            'CONNECTION_CLOSED',
            {
              userFriendlyMessage: msg`The export was interrupted. Please try again.`,
            },
          );
        }
        return true;
      },
      onCleanup: async () => {
        if (downloadReady) {
          await this.updateLease(recordExport, 0);
        } else {
          await this.cancel(recordExport);
        }
      },
    });
    try {
      jobId = await this.enqueue(recordExport);
    } catch (error) {
      await stream.return?.();
      throw error;
    }
    return stream;
  }

  async create({
    parameters,
    authContext,
    requestTokenHash,
  }: {
    parameters: RecordExportQueryParameters;
    authContext: WorkspaceAuthContext;
    requestTokenHash: string;
  }): Promise<{
    recordExport: RecordExport;
    context: RecordExportQueryContext;
  }> {
    const requester = await this.assertCanExport(authContext);
    const permissionsHash = await this.capturePermissionsHash({
      workspaceId: requester.workspace.id,
      applicationId: isUserAuthContext(requester)
        ? requester.application?.id
        : undefined,
    });
    const context = await this.recordExportQueryService.buildContext({
      parameters,
      authContext: requester,
    });
    const recordExport: RecordExport = {
      id: v4(),
      createdAt: Date.now(),
      workspaceId: requester.workspace.id,
      ...(isApiKeyAuthContext(requester)
        ? { apiKeyId: requester.apiKey.id }
        : {
            userWorkspaceId: requester.userWorkspaceId,
            workspaceMemberId: requester.workspaceMemberId,
            applicationId: requester.application?.id,
          }),
      requestTokenHash,
      permissionsHash,
      parameters,
      filename: `${context.queryRunnerContext.flatObjectMetadata.nameSingular}.csv`,
    };

    return { recordExport, context };
  }

  async acquireSlot(recordExport: RecordExport): Promise<void> {
    const acquired = await this.cacheStorageService.setIfAbsent(
      `{${recordExport.workspaceId}}:active`,
      recordExport.id,
      RECORD_EXPORT_CONNECTION_TTL_MS,
    );
    if (!acquired) {
      throw new RecordExportException(
        'An export is already running in this workspace. Please wait for it to finish.',
        'EXPORT_ALREADY_RUNNING',
        {
          userFriendlyMessage: msg`An export is already running in this workspace. Please wait for it to finish.`,
        },
      );
    }
  }

  private async writeInline({
    recordExport,
    csv,
  }: {
    recordExport: RecordExport;
    csv: string[];
  }): Promise<string> {
    try {
      await this.writeFile({
        recordExport,
        csv,
        signal: AbortSignal.timeout(RECORD_EXPORT_MAX_DURATION_MS),
      });

      return await this.getDownloadPath(recordExport);
    } catch (error) {
      await this.removeFile(recordExport);
      throw error;
    }
  }

  async writeFile({
    recordExport,
    csv,
    signal,
  }: {
    recordExport: Pick<RecordExport, 'workspaceId' | 'id'>;
    csv: Iterable<string> | AsyncIterable<string>;
    signal: AbortSignal;
  }): Promise<void> {
    const resource = this.getFileResource(recordExport);
    const file = await this.fileStorageService.createPendingFile({
      ...resource,
      fileId: recordExport.id,
      size: 0,
      mimeType: 'application/octet-stream',
      settings: { isTemporaryFile: true, toDelete: false },
    });
    let size = 0;
    const stream = Readable.from(
      (async function* () {
        for await (const chunk of csv) {
          size += Buffer.byteLength(chunk);
          if (size > RECORD_EXPORT_MAX_FILE_BYTES) {
            throw new RecordExportException(
              'Export file size limit exceeded',
              'FILE_SIZE_LIMIT_EXCEEDED',
              {
                userFriendlyMessage: msg`The export file is too large. Please export fewer records.`,
              },
            );
          }
          yield chunk;
        }
      })(),
      { signal },
    );
    try {
      await this.fileStorageService.writeFileStream({
        ...resource,
        stream,
        mimeType: 'text/csv',
      });
      await this.fileRepository.update(
        recordExport.workspaceId,
        { id: file.id },
        { status: FILE_STATUS.UPLOADED, size, mimeType: 'text/csv' },
      );
    } finally {
      stream.destroy();
    }
  }

  async removeFile(
    recordExport: Pick<RecordExport, 'workspaceId' | 'id'>,
  ): Promise<void> {
    await this.fileStorageService
      .deleteFile(this.getFileResource(recordExport))
      .catch(() =>
        this.logger.warn(`Failed to remove partial export ${recordExport.id}`),
      );
  }

  async enqueue(recordExport: RecordExport): Promise<string> {
    const { workspaceId, applicationId } = recordExport;
    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatApplicationMaps',
      ]);
    const jobId = await this.messageQueueService.add(
      'GenerateRecordExportJob',
      recordExport,
      {
        id: recordExport.id,
        ...buildApplicationQueueJobScope({
          workspaceId,
          applicationId,
          flatApplicationMaps,
        }),
      },
    );
    if (!isDefined(jobId)) {
      throw new RecordExportException(
        'The export could not be queued',
        'QUEUE_UNAVAILABLE',
      );
    }
    return jobId;
  }

  async getProgress(
    recordExport: RecordExport,
    jobId: string,
  ): Promise<RecordExportDTO> {
    const jobs = await this.messageQueueService.getJobs<RecordExport>([jobId]);
    const job = jobs[jobId];
    const progress = recordExportProgressSchema.safeParse(job?.progress).data;
    const update: RecordExportDTO = {
      id: recordExport.id,
      filename: recordExport.filename,
      progress: progress?.totalRecordCount
        ? Math.min(
            99,
            Math.floor(
              (100 * progress.processedRecordCount) / progress.totalRecordCount,
            ),
          )
        : 0,
      errorMessage: null,
    };
    if (
      !isDefined(job) ||
      job.state === 'failed' ||
      Date.now() - recordExport.createdAt > RECORD_EXPORT_MAX_DURATION_MS
    ) {
      return {
        ...update,
        errorMessage:
          progress?.errorMessage ??
          t`The export was interrupted. Please try again.`,
      };
    }
    if (job.state === 'completed') {
      return {
        ...update,
        progress: 100,
        downloadPath: await this.getDownloadPath(recordExport),
      };
    }
    return update;
  }

  async cancel({
    workspaceId,
    id,
  }: Pick<RecordExport, 'workspaceId' | 'id'>): Promise<void> {
    await this.updateLease({ workspaceId, id }, 0);
    // Keep pending rows until their writer stops, so failed cleanup remains retryable.
    const file = await this.fileRepository.findOne(workspaceId, {
      where: {
        id,
        path: `${FileFolder.RecordExport}/${id}.csv`,
        status: FILE_STATUS.UPLOADED,
      },
    });
    if (isDefined(file)) {
      await this.fileStorageService.deleteFile({
        ...this.getFileResource({ workspaceId, id }),
        applicationId: file.applicationId,
      });
    }
  }

  async findOrThrow({
    workspaceId,
    id,
  }: Pick<RecordExport, 'workspaceId' | 'id'>): Promise<FileEntity> {
    const file = await this.fileRepository.findOne(workspaceId, {
      where: {
        id,
        path: `${FileFolder.RecordExport}/${id}.csv`,
        status: FILE_STATUS.UPLOADED,
      },
    });
    if (!isDefined(file)) {
      throw new RecordExportException('Export not found.', 'EXPORT_NOT_FOUND', {
        userFriendlyMessage: msg`Export not found.`,
      });
    }
    return file;
  }

  async getDownloadPath(
    recordExport: RecordExportSession &
      Pick<RecordExport, 'id' | 'permissionsHash' | 'filename'>,
  ): Promise<string> {
    await this.resolveRequester(recordExport);
    await this.assertPermissionsUnchanged(recordExport);
    await this.findOrThrow(recordExport);
    const payload: RecordExportDownloadTokenJwtPayload = {
      type: JwtTokenTypeEnum.FILE,
      purpose: 'record-export',
      sub: recordExport.workspaceId,
      workspaceId: recordExport.workspaceId,
      fileId: recordExport.id,
      ...(isApiKeyRecordExportRequester(recordExport)
        ? { apiKeyId: recordExport.apiKeyId }
        : {
            userWorkspaceId: recordExport.userWorkspaceId,
            workspaceMemberId: recordExport.workspaceMemberId,
            applicationId: recordExport.applicationId,
          }),
      requestTokenHash: recordExport.requestTokenHash,
      permissionsHash: recordExport.permissionsHash,
      filename: recordExport.filename,
    };
    const token = await this.jwtWrapperService.signAsyncOrThrow(payload, {
      expiresIn: RECORD_EXPORT_DOWNLOAD_TOKEN_TTL_SECONDS,
    });
    await this.assertPermissionsUnchanged(recordExport);
    return `/file/record-export/${recordExport.id}?token=${token}`;
  }

  async openDownload({
    id,
    token,
    request,
  }: {
    id: string;
    token: string;
    request: Request;
  }): Promise<{
    stream: Readable;
    filename: string;
    cleanup: () => Promise<void>;
  }> {
    const payload = await this.verifyDownloadToken(id, token);
    const recordExport = { ...payload, id };
    this.assertDownloader({
      request: {
        workspaceId: request.workspace?.id,
        apiKeyId: request.apiKey?.id,
        userWorkspaceId: request.userWorkspaceId,
        workspaceMemberId: request.workspaceMemberId,
        applicationId: request.application?.id,
        requestTokenHash: this.getRequestTokenHashOrThrow(request),
      },
      recordExport,
    });
    await this.findOrThrow(recordExport);
    const cleanup = () =>
      this.cancel(recordExport).catch(() => {
        this.logger.warn(`Failed to remove export ${id}`);
      });
    try {
      await this.assertPermissionsUnchanged(recordExport);
      await this.resolveRequester(recordExport);
    } catch (error) {
      await cleanup();
      throw error;
    }
    const claimed = await this.cacheStorageService.setIfAbsent(
      `{${payload.workspaceId}}:download:${id}:claimed`,
      true,
      RECORD_EXPORT_DOWNLOAD_TOKEN_TTL_SECONDS * 1000,
    );
    if (!claimed) {
      throw new RecordExportException(
        'This export download has already started or expired.',
        'DOWNLOAD_ALREADY_STARTED',
        {
          userFriendlyMessage: msg`This export download has already started or expired.`,
        },
      );
    }
    let stream: Readable | undefined;
    try {
      stream = await this.fileStorageService.readFile(
        this.getFileResource(recordExport),
      );
      await this.assertPermissionsUnchanged(recordExport);
      return { stream, filename: payload.filename, cleanup };
    } catch (error) {
      stream?.destroy();
      await cleanup();
      throw error;
    }
  }

  private async verifyDownloadToken(
    id: string,
    token: string,
  ): Promise<RecordExportDownloadTokenJwtPayload> {
    try {
      const payload: RecordExportDownloadTokenJwtPayload =
        await this.jwtWrapperService.verifyJwtToken(token);
      if (
        payload.type !== JwtTokenTypeEnum.FILE ||
        payload.purpose !== 'record-export' ||
        payload.fileId !== id ||
        !isDefined(payload.workspaceId)
      ) {
        throw new RecordExportException(
          'Invalid or expired export download link.',
          'FORBIDDEN',
          {
            userFriendlyMessage: msg`Invalid or expired export download link.`,
          },
        );
      }
      return payload;
    } catch {
      throw new RecordExportException(
        'Invalid or expired export download link.',
        'FORBIDDEN',
        { userFriendlyMessage: msg`Invalid or expired export download link.` },
      );
    }
  }

  getFileResource({
    workspaceId,
    id,
  }: Pick<RecordExport, 'workspaceId' | 'id'>) {
    return {
      workspaceId,
      applicationUniversalIdentifier:
        TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
      fileFolder: FileFolder.RecordExport,
      resourcePath: `${id}.csv`,
    };
  }

  async assertConnected(
    recordExport: Pick<RecordExport, 'workspaceId' | 'id'>,
    signal: AbortSignal,
  ): Promise<void> {
    signal.throwIfAborted();
    if (
      (await this.cacheStorageService.get<string>(
        `{${recordExport.workspaceId}}:active`,
      )) !== recordExport.id
    ) {
      throw new RecordExportException(
        'Export connection closed',
        'CONNECTION_CLOSED',
      );
    }
  }

  private async updateLease(
    { workspaceId, id }: Pick<RecordExport, 'workspaceId' | 'id'>,
    ttl: number,
  ): Promise<boolean> {
    return (
      (await this.cacheStorageService.runScript<number>({
        script: UPDATE_OWNED_KEY_LEASE_SCRIPT,
        keys: [`{${workspaceId}}:active`],
        args: [JSON.stringify(id), String(ttl)],
      })) === 1
    );
  }
  async assertCanExport(
    authContext: WorkspaceAuthContext,
  ): Promise<RecordExportAuthContext> {
    if (
      !isApiKeyAuthContext(authContext) &&
      (!isUserAuthContext(authContext) ||
        isDefined(authContext.agentId) ||
        // The export runs with the requester's application, so only that limit still applies to it
        authContext.limits?.some(
          (limit) =>
            limit.type !== 'application' ||
            limit.applicationId !== authContext.application?.id,
        ))
    ) {
      throw new RecordExportException(
        'Sign in to export records.',
        'FORBIDDEN',
        { userFriendlyMessage: msg`Sign in to export records.` },
      );
    }

    if (
      isApiKeyAuthContext(authContext) &&
      !isApiKeyActive(authContext.apiKey)
    ) {
      throw new RecordExportException(
        'You do not have permission to export records.',
        'FORBIDDEN',
        {
          userFriendlyMessage: msg`You do not have permission to export records.`,
        },
      );
    }

    if (
      !(await this.settingPermissionsService.hasPermissionFlag({
        authContext,
        permissionFlag: PermissionFlagType.EXPORT_CSV,
      }))
    ) {
      throw new RecordExportException(
        'You do not have permission to export records.',
        'FORBIDDEN',
        {
          userFriendlyMessage: msg`You do not have permission to export records.`,
        },
      );
    }

    return authContext;
  }

  async resolveRequester(
    recordExport: RecordExportRequester,
  ): Promise<RecordExportAuthContext> {
    if (isApiKeyRecordExportRequester(recordExport)) {
      const workspace = await this.coreEntityCacheService.get(
        'workspaceEntity',
        recordExport.workspaceId,
      );
      const { apiKeyMap } = await this.workspaceCacheService.getOrRecompute(
        recordExport.workspaceId,
        ['apiKeyMap'],
      );
      const apiKey = apiKeyMap[recordExport.apiKeyId];

      if (!isDefined(workspace) || !isDefined(apiKey)) {
        throw new RecordExportException(
          'You do not have permission to export records.',
          'FORBIDDEN',
          {
            userFriendlyMessage: msg`You do not have permission to export records.`,
          },
        );
      }

      return this.assertCanExport(
        buildApiKeyAuthContext({ workspace, apiKey }),
      );
    }

    const workspaceMember = await this.userWorkspaceService.getWorkspaceMember({
      workspaceId: recordExport.workspaceId,
      workspaceMemberId: recordExport.workspaceMemberId,
    });

    if (!isDefined(workspaceMember)) {
      throw new RecordExportException(
        'The export requester is no longer a workspace member.',
        'FORBIDDEN',
        {
          userFriendlyMessage: msg`The export requester is no longer a workspace member.`,
        },
      );
    }

    const userWorkspace =
      await this.userWorkspaceService.getUserWorkspaceForUser({
        userId: workspaceMember.userId,
        workspaceId: recordExport.workspaceId,
        relations: ['user', 'workspace'],
      });

    if (
      !isDefined(userWorkspace) ||
      userWorkspace.id !== recordExport.userWorkspaceId
    ) {
      throw new RecordExportException(
        'The export requester is no longer a workspace member.',
        'FORBIDDEN',
        {
          userFriendlyMessage: msg`The export requester is no longer a workspace member.`,
        },
      );
    }

    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(
        recordExport.workspaceId,
        ['flatApplicationMaps'],
      );
    const application = isDefined(recordExport.applicationId)
      ? flatApplicationMaps.byId[recordExport.applicationId]
      : undefined;

    if (
      isDefined(recordExport.applicationId) &&
      (!isDefined(application) || isDefined(application.deletedAt))
    ) {
      throw new RecordExportException(
        'You do not have permission to export records.',
        'FORBIDDEN',
        {
          userFriendlyMessage: msg`You do not have permission to export records.`,
        },
      );
    }

    return this.assertCanExport(
      buildUserAuthContext({
        workspace: fromWorkspaceEntityToFlat(userWorkspace.workspace),
        user: fromUserEntityToFlat(userWorkspace.user),
        userWorkspaceId: userWorkspace.id,
        workspaceMember,
        workspaceMemberId: workspaceMember.id,
        userSessionVariant: 'standard',
        application,
      }),
    );
  }

  getRequestTokenHashOrThrow(request: Request): string {
    const token =
      this.jwtWrapperService.extractJwtFromRequest()(request) ??
      this.userSessionCookieService.extractSessionTokenFromRequest(request);

    if (!isDefined(token)) {
      throw new RecordExportException(
        'Sign in to export records.',
        'FORBIDDEN',
        { userFriendlyMessage: msg`Sign in to export records.` },
      );
    }

    return hashUserSessionToken(token);
  }

  assertDownloader({
    request,
    recordExport,
  }: {
    request: RecordExportDownloadRequest;
    recordExport: RecordExportSession;
  }): void {
    if (
      request.workspaceId !== recordExport.workspaceId ||
      (isApiKeyRecordExportRequester(recordExport)
        ? request.apiKeyId !== recordExport.apiKeyId
        : isDefined(request.apiKeyId) ||
          request.userWorkspaceId !== recordExport.userWorkspaceId ||
          request.workspaceMemberId !== recordExport.workspaceMemberId ||
          request.applicationId !== recordExport.applicationId) ||
      request.requestTokenHash !== recordExport.requestTokenHash
    ) {
      throw new RecordExportException(
        'This export belongs to another session. Please create a new export.',
        'FORBIDDEN',
        {
          userFriendlyMessage: msg`This export belongs to another session. Please create a new export.`,
        },
      );
    }
  }

  async capturePermissionsHash({
    workspaceId,
    applicationId,
  }: Pick<
    RecordExportRequester,
    'workspaceId' | 'applicationId'
  >): Promise<string> {
    const permissionsHash =
      await this.workspaceCacheService.getOrRecomputeCombinedHash(
        workspaceId,
        RECORD_EXPORT_PERMISSION_CACHE_KEYS,
      );

    const { flatApplication, grantRoleId } =
      await this.applicationGrantRoleLookupService.findApplicationAndGrantRoleIdOrThrow(
        { workspaceId, applicationId },
      );

    return computeRecordExportPermissionsHash({
      permissionsHash,
      application: flatApplication,
      grantRoleId,
    });
  }

  async assertPermissionsUnchanged(
    recordExport: Pick<
      RecordExport,
      'workspaceId' | 'applicationId' | 'permissionsHash'
    >,
  ): Promise<void> {
    if (
      recordExport.permissionsHash !==
      (await this.capturePermissionsHash(recordExport))
    ) {
      throw new RecordExportException(
        'Access permissions have changed. Please create a new export.',
        'FORBIDDEN',
        {
          userFriendlyMessage: msg`Access permissions have changed. Please create a new export.`,
        },
      );
    }
  }
}

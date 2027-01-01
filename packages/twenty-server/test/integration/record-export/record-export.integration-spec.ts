import { type ApplicationService } from 'src/engine/core-modules/application/application.service';
import { findApplicationGrantRole } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-grant-role.util';
import { loginAsTwentyCli } from 'test/integration/metadata/suites/application/utils/login-as-twenty-cli.util';
import { findOneApplication } from 'test/integration/metadata/suites/application/utils/find-one-application.util';
import { uninstallApplication } from 'test/integration/metadata/suites/application/utils/uninstall-application.util';
import { generateApplicationAccessToken } from 'test/integration/utils/generate-application-access-token.util';
import { generateApplicationTokenPair } from 'test/integration/utils/generate-application-token-pair.util';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { TWENTY_CLI_APPLICATION_REGISTRATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-cli-application-registration.constant';
import { USER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-users.util';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { type ApiKeyRoleService } from 'src/engine/core-modules/api-key/services/api-key-role.service';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { type ApiKeyService } from 'src/engine/core-modules/api-key/services/api-key.service';
import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import {
  PermissionFlagType,
  SESSION_COOKIE_OPT_IN_HEADER_NAME,
  SystemPermissionFlag,
} from 'twenty-shared/constants';
import { type RecordExportDownloadTokenJwtPayload } from 'src/engine/core-modules/record-export/types/record-export-download-token-jwt-payload.type';
import { type PendingFileCleanupCronJob } from 'src/engine/core-modules/file/file-upload/crons/jobs/pending-file-cleanup.cron.job';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { type CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { type AccessTokenService } from 'src/engine/core-modules/auth/token/services/access-token.service';
import { JwtTokenTypeEnum } from 'src/engine/core-modules/auth/types/jwt-token-type.enum';
import { type JwtWrapperService } from 'src/engine/core-modules/jwt/services/jwt-wrapper.service';
import { type UserSessionService } from 'src/engine/core-modules/user-session/services/user-session.service';
import { USER_SESSION_COOKIE_NAME } from 'src/engine/core-modules/user-session/constants/user-session-cookie-name.constant';
import { UserSessionRevokedReason } from 'src/engine/core-modules/user-session/types/user-session-revoked-reason.type';
import { hashUserSessionToken } from 'src/engine/core-modules/user-session/utils/hash-user-session-token.util';
import { isUserSessionToken } from 'src/engine/core-modules/user-session/utils/is-user-session-token.util';
import { AuthProviderEnum } from 'src/engine/core-modules/workspace/types/workspace.type';
import { upsertRowLevelPermissionRules } from 'test/integration/metadata/suites/row-level-permission-predicate/utils/upsert-row-level-permission-rules.util';
import { createClient } from 'graphql-sse';
import { setTimeout } from 'node:timers/promises';
import { Readable } from 'node:stream';
import request from 'supertest';
import { createManyOperation } from 'test/integration/graphql/utils/create-many-operation.util';
import { destroyManyOperationFactory } from 'test/integration/graphql/utils/destroy-many-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { setUserWorkspaceSuspendedAt } from 'test/integration/graphql/utils/set-user-workspace-suspended-at.util';
import { upsertContainsRlsPredicate } from 'test/integration/graphql/utils/upsert-contains-rls-predicate.util';
import { findManyObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/find-many-object-metadata.util';
import { revokeObjectRecordsPermissions } from 'test/integration/metadata/suites/object-permission/utils/revoke-object-records-permissions.util';
import { upsertObjectPermissions } from 'test/integration/metadata/suites/object-permission/utils/upsert-object-permissions.util';
import { createOneRole } from 'test/integration/metadata/suites/role/utils/create-one-role.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { findOneRoleByLabel } from 'test/integration/metadata/suites/role/utils/find-one-role-by-label.util';
import { updateOneRole } from 'test/integration/metadata/suites/role/utils/update-one-role.util';
import { updateWorkspaceMemberRole } from 'test/integration/metadata/suites/role/utils/update-workspace-member-role.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import {
  FileFolder,
  OrderByDirection,
  type RecordGqlOperationFilter,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { type MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { getQueueToken } from 'src/engine/core-modules/message-queue/utils/get-queue-token.util';
import { type FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import { type ExportQueryResultsInput } from 'src/engine/core-modules/record-export/dtos/export-query-results.input';
import { buildSystemAuthContext } from 'src/engine/core-modules/auth/utils/build-system-auth-context.util';
import { type CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { type RecordExportDTO } from 'src/engine/core-modules/record-export/dtos/record-export.dto';
import { type RecordExportQueryService } from 'src/engine/core-modules/record-export/services/record-export-query.service';
import { type RecordExportWorkspaceService } from 'src/engine/core-modules/record-export/services/record-export.workspace-service';
import { type RecordExport } from 'src/engine/core-modules/record-export/types/record-export.type';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const client = request(`http://localhost:${APP_PORT}`);
const companies = Array.from({ length: 1005 }, (_, index) => ({
  id: v4(),
  name: `Export ${String(index).padStart(4, '0')} ${v4()}`,
}));

const companyIdsFilter = { id: { in: companies.map(({ id }) => id) } };
const exportCompanies = (
  filter: RecordGqlOperationFilter = companyIdsFilter,
): ExportQueryResultsInput => ({
  query:
    'query ExportCompanies($filter: CompanyFilterInput, $orderBy: [CompanyOrderByInput]) { companies(filter: $filter, orderBy: $orderBy) { edges { node { name id } } } }',
  variables: { filter, orderBy: [{ name: OrderByDirection.AscNullsLast }] },
});
const input = exportCompanies();

const waitUntil = async (condition: () => Promise<boolean>) => {
  const deadline = Date.now() + 10_000;
  while (!(await condition())) {
    if (Date.now() > deadline) {
      throw new Error('Export did not settle');
    }
    await setTimeout(25);
  }
};

describe('record export lifecycle (integration)', () => {
  let cliToken: string;
  let cliApplicationId: string;
  const applicationCache = () =>
    getAppProviderByClassName<WorkspaceCacheService>('WorkspaceCacheService');
  let cliGrantRoleId: string;
  const setApplicationRole = async (applicationRoleId: string) => {
    await globalThis.testDataSource.query(
      'UPDATE core."roleTarget" SET "roleId" = $1 WHERE "targetApplicationId" = $2',
      [applicationRoleId, cliApplicationId],
    );
    await globalThis.testDataSource.query(
      'UPDATE core.application SET "deletedAt" = NULL WHERE id = $1',
      [cliApplicationId],
    );
    await applicationCache().invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, [
      'flatApplicationMaps',
      'flatRoleTargetMaps',
    ]);
  };
  let companyObjectMetadataId: string;
  let exports: RecordExportWorkspaceService;
  let cache: CacheStorageService;
  let storage: FileStorageService;
  let query: RecordExportWorkspaceService;
  let reader: RecordExportQueryService;
  let originalRoleId: string;
  let roleId: string;
  const connections: ReturnType<typeof createClient>[] = [];
  const exportIds = new Set<string>();
  const downloadTokens = new Map<string, string>();
  const sessionTokens = new Set<string>();
  const apiKeyIds = new Set<string>();
  const apiKeys = () =>
    getAppProviderByClassName<ApiKeyService>('ApiKeyService');
  const createApiKey = async () => {
    const apiKey = await apiKeys().create({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      name: `Record export ${v4()}`,
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
      roleId,
    });
    apiKeyIds.add(apiKey.id);
    const credentials = await apiKeys().generateApiKeyToken(
      SEED_APPLE_WORKSPACE_ID,
      apiKey.id,
    );
    if (!isDefined(credentials)) {
      throw new Error('API key token missing');
    }
    return { id: apiKey.id, token: credentials.token };
  };
  const authenticationHeaders = (token: string): Record<string, string> =>
    isUserSessionToken(token)
      ? {
          Cookie: `${USER_SESSION_COOKIE_NAME}=${token}`,
          Origin: `http://localhost:${APP_PORT}`,
          [SESSION_COOKIE_OPT_IN_HEADER_NAME]: '1',
        }
      : { Authorization: `Bearer ${token}` };

  const subscribe = (
    parameters: ExportQueryResultsInput = input,
    token = APPLE_JANE_ADMIN_ACCESS_TOKEN,
  ) => {
    const connection = createClient({
      url: `http://localhost:${APP_PORT}/metadata`,
      headers: authenticationHeaders(token),
      retryAttempts: 0,
    });
    connections.push(connection);
    const events = connection.iterate<{ exportQueryResults: RecordExportDTO }>({
      query: `subscription ExportQueryResults($input: ExportQueryResultsInput!) {
        exportQueryResults(input: $input) {
          id filename progress downloadPath errorMessage
        }
      }`,
      variables: { input: parameters },
    });
    return { connection, events };
  };

  const nextExport = async (events: ReturnType<typeof subscribe>['events']) => {
    const event = await events.next();
    if (event.done || !isDefined(event.value.data?.exportQueryResults)) {
      throw new Error(JSON.stringify(event.value?.errors ?? 'Export ended'));
    }
    const recordExport = event.value.data.exportQueryResults;
    exportIds.add(recordExport.id);
    return recordExport;
  };

  const subscribeError = async (
    parameters: ExportQueryResultsInput = input,
  ) => {
    const event = await subscribe(parameters).events.next();
    return event.value?.errors?.[0];
  };

  const exportToCompletion = async (
    parameters: ExportQueryResultsInput = input,
    token = APPLE_JANE_ADMIN_ACCESS_TOKEN,
  ) => {
    const { connection, events } = subscribe(parameters, token);
    try {
      while (true) {
        const recordExport = await nextExport(events);
        if (isDefined(recordExport.errorMessage)) {
          throw new Error(recordExport.errorMessage ?? 'Export failed');
        }
        if (isDefined(recordExport.downloadPath)) {
          expect(recordExport.downloadPath).toMatch(
            new RegExp(`^/file/record-export/${recordExport.id}\\?token=.+$`),
          );
          downloadTokens.set(recordExport.id, token);
          return recordExport;
        }
      }
    } finally {
      connection.dispose();
    }
  };

  const download = (
    recordExport: RecordExportDTO,
    token = downloadTokens.get(recordExport.id) ??
      APPLE_JANE_ADMIN_ACCESS_TOKEN,
  ) => {
    return client
      .get(recordExport.downloadPath!)
      .set(authenticationHeaders(token));
  };
  const getExport = (id: string) =>
    exports.findOrThrow({ workspaceId: SEED_APPLE_WORKSPACE_ID, id });
  const fileResource = (resourcePath: string) => ({
    workspaceId: SEED_APPLE_WORKSPACE_ID,
    applicationUniversalIdentifier:
      TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
    fileFolder: FileFolder.RecordExport,
    resourcePath,
  });
  const fileExists = (file: { id: string }) =>
    storage.checkFileExists(fileResource(`${file.id}.csv`));
  const fileRowExists = async (file: { id: string }): Promise<boolean> => {
    const rows = await globalThis.testDataSource.query(
      'SELECT id FROM core.file WHERE id = $1',
      [file.id],
    );

    return rows.length > 0;
  };
  const authorization = (
    recordExport: RecordExportDTO,
  ): Promise<RecordExportDownloadTokenJwtPayload> =>
    getAppProviderByClassName<JwtWrapperService>(
      'JwtWrapperService',
    ).verifyJwtToken(
      new URL(
        recordExport.downloadPath!,
        `http://localhost:${APP_PORT}`,
      ).searchParams.get('token')!,
    );
  const isConnected = async ({
    workspaceId,
    id,
  }: {
    workspaceId: string;
    id: string;
  }) => (await cache.get<string>(`{${workspaceId}}:active`)) === id;

  const changeRole = async (updatePayload: { canAccessAllTools?: boolean }) => {
    const result = await updateOneRole({
      input: { idToUpdate: roleId, updatePayload },
      expectToFail: false,
    });
    expect(result.errors).toBeUndefined();
  };

  beforeAll(async () => {
    exports = getAppProviderByClassName('RecordExportWorkspaceService');
    cache = global.app.get<CacheStorageService>(
      CacheStorageNamespace.EngineRecordExport,
    );
    storage = getAppProviderByClassName('FileStorageService');
    query = getAppProviderByClassName('RecordExportWorkspaceService');
    reader = getAppProviderByClassName('RecordExportQueryService');
    const { objects } = await findManyObjectMetadata({
      input: { filter: {}, paging: { first: 1000 } },
      gqlFields: 'id nameSingular',
      expectToFail: false,
    });
    const company = objects.find(
      (object) => object.nameSingular === 'company',
    )!;
    companyObjectMetadataId = company.id;
    for (let offset = 0; offset < companies.length; offset += 100) {
      const result = await createManyOperation({
        objectMetadataSingularName: 'company',
        objectMetadataPluralName: 'companies',
        data: companies.slice(offset, offset + 100),
      });
      expect(result.errors).toBeUndefined();
    }
    originalRoleId = (await findOneRoleByLabel({ label: 'Member' })).id;
    const result = await createOneRole({
      input: {
        label: `Export test ${v4()}`,
        canUpdateAllSettings: false,
        canAccessAllTools: true,
        canAccessAllApplications: true,
        canReadAllObjectRecords: true,
        canBeAssignedToUsers: true,
        canBeAssignedToApiKeys: true,
      },
      expectToFail: false,
    });
    expect(result.errors).toBeUndefined();
    roleId = result.data.createOneRole.id;
    cliToken = await loginAsTwentyCli();
    const applicationResult = await findOneApplication({
      input: {
        universalIdentifier:
          TWENTY_CLI_APPLICATION_REGISTRATION.universalIdentifier,
      },
      gqlFields: 'id',
    });
    cliApplicationId = applicationResult.data.findOneApplication.id;
    cliGrantRoleId = (await findApplicationGrantRole({
      applicationId: cliApplicationId,
      workspaceId: SEED_APPLE_WORKSPACE_ID,
    }))!.role.id;
    await updateWorkspaceMemberRole({
      input: { roleId, workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY },
    });
    await waitForAllJobsToFinish();
  }, 60_000);

  afterEach(async () => {
    for (const connection of connections.splice(0)) {
      connection.dispose();
    }
    jest.restoreAllMocks();
    for (const id of exportIds) {
      await exports.cancel({ workspaceId: SEED_APPLE_WORKSPACE_ID, id });
    }
    exportIds.clear();
    downloadTokens.clear();
    const sessions =
      getAppProviderByClassName<UserSessionService>('UserSessionService');
    for (const token of sessionTokens) {
      await sessions.revokeSessionByToken(
        token,
        UserSessionRevokedReason.UserSignOut,
      );
    }
    sessionTokens.clear();
    for (const id of apiKeyIds) {
      await apiKeys().revoke(id, SEED_APPLE_WORKSPACE_ID);
    }
    apiKeyIds.clear();
    if (isDefined(cliGrantRoleId)) {
      await setApplicationRole(cliGrantRoleId);
    }
    if (isDefined(roleId)) {
      await upsertRowLevelPermissionRules({
        input: {
          roleId,
          objectMetadataId: companyObjectMetadataId,
          rules: [],
        },
      });
      await upsertObjectPermissions({
        input: {
          roleId,
          objectPermissions: [
            {
              objectMetadataId: companyObjectMetadataId,
              canReadObjectRecords: true,
            },
          ],
        },
        expectToFail: false,
      });
      await changeRole({ canAccessAllTools: true });
    }
  });

  afterAll(async () => {
    if (isDefined(cliApplicationId)) {
      await uninstallApplication({
        universalIdentifier:
          TWENTY_CLI_APPLICATION_REGISTRATION.universalIdentifier,
        expectToFail: false,
      });
    }
    if (isDefined(originalRoleId)) {
      await updateWorkspaceMemberRole({
        input: {
          roleId: originalRoleId,
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
        },
      });
    }
    if (isDefined(roleId)) {
      await deleteOneRole({ input: { idToDelete: roleId } });
    }
    for (let offset = 0; offset < companies.length; offset += 100) {
      await makeGraphqlApiRequest(
        destroyManyOperationFactory({
          objectMetadataSingularName: 'company',
          objectMetadataPluralName: 'companies',
          gqlFields: 'id',
          filter: {
            id: {
              in: companies.slice(offset, offset + 100).map(({ id }) => id),
            },
          },
        }),
      );
    }
  }, 60_000);

  it('exports every selected page in column and record order, then deletes the download', async () => {
    const recordExport = await exportToCompletion(
      exportCompanies({
        and: [companyIdsFilter, { not: { id: { eq: companies[0].id } } }],
      }),
    );
    expect(recordExport.progress).toBe(100);
    const stored = await getExport(recordExport.id);
    expect(await fileExists(stored)).toBe(true);
    const [file] = await globalThis.testDataSource.query(
      'SELECT id, status, size, "mimeType" FROM core.file WHERE "workspaceId" = $1 AND path = $2',
      [SEED_APPLE_WORKSPACE_ID, `${FileFolder.RecordExport}/${stored.id}.csv`],
    );
    expect(file).toMatchObject({ status: 'UPLOADED', mimeType: 'text/csv' });
    const response = await download(recordExport).expect(200);
    expect(Number(file.size)).toBe(Buffer.byteLength(response.text));
    await waitUntil(async () => {
      const rows = await globalThis.testDataSource.query(
        'SELECT id FROM core.file WHERE id = $1',
        [file.id],
      );
      return rows.length === 0;
    });
    expect(response.headers['content-disposition']).toBe(
      'attachment; filename=company.csv',
    );
    expect(response.headers['cache-control']).toBe('private, no-store');
    expect(response.text.replace(/^\uFEFF/, '')).toBe(
      'Id,Name\n' +
        companies
          .slice(1)
          .map(({ id, name }) => `${id},${name}\n`)
          .join(''),
    );
    await waitUntil(async () => !(await fileExists(stored)));
    await expect(getExport(recordExport.id)).rejects.toThrow(
      'Export not found',
    );
    await download(recordExport).expect(404);
  });

  it('exports with API key row permissions and only allows the requesting key to download', async () => {
    const requester = await createApiKey();
    const otherKey = await createApiKey();
    await upsertContainsRlsPredicate({
      roleId,
      objectNameSingular: 'company',
      fieldName: 'name',
      value: companies[0].name,
      ruleGrants: { canReadRecords: true },
    });
    await waitForAllJobsToFinish();
    const ready = await exportToCompletion(input, requester.token);
    expect(await authorization(ready)).toMatchObject({
      apiKeyId: requester.id,
    });
    await download(ready, otherKey.token).expect(403);
    await download(ready, APPLE_JANE_ADMIN_ACCESS_TOKEN).expect(403);
    const response = await download(ready).expect(200);
    expect(response.text.replace(/^\uFEFF/, '')).toBe(
      `Id,Name\n${companies[0].id},${companies[0].name}\n`,
    );
  });

  it('exports and downloads with the real CLI OAuth login', async () => {
    const ready = await exportToCompletion(
      exportCompanies({ id: { eq: companies[0].id } }),
      cliToken,
    );
    const payload = await authorization(ready);
    expect(payload).toMatchObject({ applicationId: cliApplicationId });
    const requester = await exports.resolveRequester(payload);
    expect(requester).toMatchObject({
      type: 'user',
      application: { id: cliApplicationId },
    });
    for (const applicationId of [undefined, v4()]) {
      expect(() =>
        exports.assertDownloader({
          recordExport: payload,
          request: {
            workspaceId: payload.workspaceId,
            userWorkspaceId: payload.userWorkspaceId,
            workspaceMemberId: payload.workspaceMemberId,
            applicationId,
            requestTokenHash: payload.requestTokenHash,
          },
        }),
      ).toThrow('This export belongs to another session');
    }
    await download(ready, APPLE_JANE_ADMIN_ACCESS_TOKEN).expect(403);
    const response = await download(ready).expect(200);
    expect(response.text.replace(/^\uFEFF/, '')).toBe(
      `Id,Name\n${companies[0].id},${companies[0].name}\n`,
    );
  });

  it('exports only the records the row level rule of the OAuth application matches', async () => {
    await setApplicationRole(roleId);
    await upsertContainsRlsPredicate({
      roleId,
      objectNameSingular: 'company',
      fieldName: 'name',
      value: companies[0].name,
      ruleGrants: { canReadRecords: true },
    });
    const response = await download(
      await exportToCompletion(input, cliToken),
    ).expect(200);
    expect(response.text.replace(/^\uFEFF/, '')).toBe(
      `Id,Name\n${companies[0].id},${companies[0].name}\n`,
    );
  });

  it('rejects an OAuth export when its application cannot read the object', async () => {
    await setApplicationRole(roleId);
    await revokeObjectRecordsPermissions({
      roleId,
      objectMetadataId: companyObjectMetadataId,
    });
    await expect(exportToCompletion(input, cliToken)).rejects.toThrow(
      'does not have permission',
    );
  });

  it.each(['user', 'application'] as const)(
    'rejects an OAuth export when the %s lacks export permission',
    async (principal) => {
      const { applicationAccessToken } = await generateApplicationTokenPair({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        applicationId: cliApplicationId,
        userId: USER_DATA_SEED_IDS[principal === 'user' ? 'JONY' : 'JANE'],
        userWorkspaceId:
          USER_WORKSPACE_DATA_SEED_IDS[principal === 'user' ? 'JONY' : 'JANE'],
      });
      if (principal === 'application') {
        await setApplicationRole(roleId);
      }
      await changeRole({ canAccessAllTools: false });
      const { events } = subscribe(input, applicationAccessToken.token);
      await expect(nextExport(events)).rejects.toThrow(/permission/i);
    },
  );

  it('rejects an application token that carries limits', async () => {
    const limitedToken = await generateApplicationAccessToken({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      applicationId: cliApplicationId,
      userId: USER_DATA_SEED_IDS.JANE,
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
      limits: [
        {
          type: 'scope',
          scope: {
            recordsPermissions: { canReadAllRecords: true },
            permissionFlagUniversalIdentifiers: [
              SystemPermissionFlag[PermissionFlagType.EXPORT_CSV],
            ],
          },
        },
      ],
    });
    const { events } = subscribe(input, limitedToken);
    await expect(nextExport(events)).rejects.toThrow('Sign in to export');
  });

  it('still rejects an application token without a user', async () => {
    const { applicationAccessToken } = await generateApplicationTokenPair({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      applicationId: cliApplicationId,
    });
    const { events } = subscribe(input, applicationAccessToken.token);
    await expect(nextExport(events)).rejects.toThrow();
  });

  it.each(['user', 'apiKey', 'oauth'] as const)(
    'keeps a completed %s export after an application setting changes',
    async (principal) => {
      const token =
        principal === 'oauth'
          ? cliToken
          : principal === 'apiKey'
            ? (await createApiKey()).token
            : APPLE_JANE_ADMIN_ACCESS_TOKEN;
      const ready = await exportToCompletion(input, token);
      const { flatApplicationMaps } = await applicationCache().getOrRecompute(
        SEED_APPLE_WORKSPACE_ID,
        ['flatApplicationMaps'],
      );
      const application = flatApplicationMaps.byId[cliApplicationId];
      if (!isDefined(application)) {
        throw new Error('CLI application not found');
      }
      const applications =
        getAppProviderByClassName<ApplicationService>('ApplicationService');
      await applications.update(cliApplicationId, {
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        autoUpgrade: !application.autoUpgrade,
      });
      await download(ready).expect(200);
    },
  );

  it('keeps an OAuth export after another application changes its role', async () => {
    const { flatApplicationMaps } = await applicationCache().getOrRecompute(
      SEED_APPLE_WORKSPACE_ID,
      ['flatApplicationMaps'],
    );
    const otherApplication = Object.values(flatApplicationMaps.byId).find(
      (application) =>
        application?.universalIdentifier ===
        TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
    );
    if (!isDefined(otherApplication)) {
      throw new Error('Standard application not found');
    }
    const ready = await exportToCompletion(input, cliToken);
    const applications =
      getAppProviderByClassName<ApplicationService>('ApplicationService');
    try {
      await applications.update(otherApplication.id, {
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        requestedRoleId: roleId,
      });
      await download(ready).expect(200);
    } finally {
      await applications.update(otherApplication.id, {
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        requestedRoleId: otherApplication.requestedRoleId,
      });
    }
  });

  it('invalidates an OAuth export when its application role changes', async () => {
    const ready = await exportToCompletion(input, cliToken);
    await setApplicationRole(roleId);
    await download(ready).expect(403);
  });

  it('rejects a deleted OAuth application when reconstructing the export requester', async () => {
    const ready = await exportToCompletion(input, cliToken);
    const payload = await authorization(ready);
    await globalThis.testDataSource.query(
      'UPDATE core.application SET "deletedAt" = NOW() WHERE id = $1',
      [cliApplicationId],
    );
    await applicationCache().invalidateAndRecompute(SEED_APPLE_WORKSPACE_ID, [
      'flatApplicationMaps',
    ]);
    await expect(exports.assertPermissionsUnchanged(payload)).rejects.toThrow(
      'Access permissions have changed.',
    );
    await expect(exports.resolveRequester(payload)).rejects.toThrow(
      /permission/i,
    );
    await download(ready).expect(403);
  });

  it('rejects an API key without export permission', async () => {
    const requester = await createApiKey();
    await changeRole({ canAccessAllTools: false });
    const { events } = subscribe(input, requester.token);
    await expect(nextExport(events)).rejects.toThrow(/permission/i);
  });

  it.each(['revoked', 'expired'])(
    'rejects a completed export when its API key is %s',
    async (state) => {
      const requester = await createApiKey();
      const ready = await exportToCompletion(input, requester.token);
      const payload = await authorization(ready);
      await apiKeys().update(
        requester.id,
        SEED_APPLE_WORKSPACE_ID,
        state === 'revoked'
          ? { revokedAt: new Date() }
          : { expiresAt: new Date(Date.now() - 1000) },
      );
      await expect(exports.resolveRequester(payload)).rejects.toThrow(
        /permission/i,
      );
      await download(ready).expect(403);
    },
  );

  it('invalidates an API key export when its role permissions change', async () => {
    const requester = await createApiKey();
    const ready = await exportToCompletion(input, requester.token);
    await changeRole({ canAccessAllTools: false });
    await download(ready).expect(403);
  });

  it('invalidates an API key export when reassigned to a role that can still export', async () => {
    const requester = await createApiKey();
    const adminRole = await findOneRoleByLabel({ label: 'Admin' });
    const ready = await exportToCompletion(input, requester.token);
    const payload = await authorization(ready);
    await expect(
      exports.assertPermissionsUnchanged(payload),
    ).resolves.toBeUndefined();

    await getAppProviderByClassName<ApiKeyRoleService>(
      'ApiKeyRoleService',
    ).assignRoleToApiKey({
      apiKeyId: requester.id,
      roleId: adminRole.id,
      workspaceId: SEED_APPLE_WORKSPACE_ID,
    });

    await expect(exports.resolveRequester(payload)).resolves.toMatchObject({
      apiKey: { id: requester.id },
    });
    await expect(exports.assertPermissionsUnchanged(payload)).rejects.toThrow(
      'Access permissions have changed.',
    );
    await download(ready).expect(403);
  });

  it('exports headers when the selection is empty', async () => {
    const recordExport = await exportToCompletion(
      exportCompanies({ id: { eq: v4() } }),
    );
    expect(recordExport.progress).toBe(100);
    const response = await download(recordExport).expect(200);
    expect(response.text.replace(/^\uFEFF/, '')).toBe('Id,Name\n');
  });

  it('writes a single page without queueing a job or holding the workspace slot', async () => {
    const queue = global.app.get<MessageQueueService>(
      getQueueToken(MessageQueue.recordExportQueue),
    );
    const add = jest.spyOn(queue, 'add');
    const { connection, events } = subscribe(
      exportCompanies({
        id: { in: companies.slice(0, 2).map(({ id }) => id) },
      }),
    );
    try {
      const recordExport = await nextExport(events);
      downloadTokens.set(recordExport.id, APPLE_JANE_ADMIN_ACCESS_TOKEN);
      expect(recordExport).toMatchObject({ progress: 100, errorMessage: null });
      expect(add).not.toHaveBeenCalled();
      expect(
        await cache.get<string>(`{${SEED_APPLE_WORKSPACE_ID}}:active`),
      ).toBeFalsy();
      const response = await download(recordExport).expect(200);
      expect(response.text.replace(/^\uFEFF/, '').split('\n')).toHaveLength(4);
    } finally {
      connection.dispose();
    }
  });

  describe('from a findMany query', () => {
    const token = v4();
    const people = [
      {
        id: v4(),
        jobTitle: `${token} Buyer`,
        companyId: companies[0].id,
        linkedinLink: {
          primaryLinkUrl: 'https://linkedin.com/in/buyer',
          secondaryLinks: [{ url: 'https://buyer.dev', label: 'Blog' }],
        },
      },
      { id: v4(), jobTitle: `${token} CEO`, companyId: companies[1].id },
      { id: v4(), jobTitle: `${token} Advisor`, companyId: null },
      { id: v4(), jobTitle: `Elsewhere ${v4()}`, companyId: companies[2].id },
    ];
    const peopleQuery = `query ExportPeople($filter: PersonFilterInput) {
      people(filter: $filter, orderBy: [{ jobTitle: DescNullsLast }], first: 1) {
        edges { node { __typename jobTitle company { name } name { lastName } } }
        totalCount
      }
    }`;

    beforeAll(async () => {
      const result = await createManyOperation({
        objectMetadataSingularName: 'person',
        objectMetadataPluralName: 'people',
        data: people,
      });
      expect(result.errors).toBeUndefined();
    });

    afterAll(async () => {
      await makeGraphqlApiRequest(
        destroyManyOperationFactory({
          objectMetadataSingularName: 'person',
          objectMetadataPluralName: 'people',
          gqlFields: 'id',
          filter: { id: { in: people.map(({ id }) => id) } },
        }),
      );
    });

    it('exports the fields it selects, through its filter and order, ignoring its page size', async () => {
      const recordExport = await exportToCompletion({
        query: peopleQuery,
        variables: {
          filter: {
            id: { in: people.map(({ id }) => id) },
            jobTitle: { like: `${token}%` },
          },
        },
      });
      const response = await download(recordExport).expect(200);

      expect(response.text.replace(/^\uFEFF/, '')).toBe(
        'Id,Job Title,Company › Name,Name / Last Name\n' +
          `${people[1].id},${people[1].jobTitle},${companies[1].name},\n` +
          `${people[0].id},${people[0].jobTitle},${companies[0].name},\n` +
          `${people[2].id},${people[2].jobTitle},,\n`,
      );
    });

    const buildContext = async ({
      query,
      variables,
    }: {
      query: string;
      variables?: Record<string, unknown>;
    }) => {
      const workspace = await getAppProviderByClassName<CoreEntityCacheService>(
        'CoreEntityCacheService',
      ).get('workspaceEntity', SEED_APPLE_WORKSPACE_ID);

      return reader.buildContext({
        parameters: { query, variables },
        authContext: buildSystemAuthContext({ workspace: workspace! }),
      });
    };

    it('exports what findMany returns for a nested selection', async () => {
      const recordExport = await exportToCompletion({
        query:
          'query ($filter: PersonFilterInput) { people(filter: $filter) { edges { node { linkedinLink { secondaryLinks { label } } } } } }',
        variables: { filter: { id: { eq: people[0].id } } },
      });
      const response = await download(recordExport).expect(200);

      expect(response.text.replace(/^\uFEFF/, '')).toBe(
        `Id,Linkedin / Secondary Links\n${people[0].id},"[{""label"":""Blog""}]"\n`,
      );
    });

    it.each([
      ['not GraphQL', 'people {', 'must be a single findMany query'],
      [
        'a mutation',
        'mutation { createPerson(data: {}) { id } }',
        'must be a single findMany query',
      ],
      [
        'two queries at once',
        'query { people { edges { node { id } } } companies { edges { node { id } } } }',
        'must be a single findMany query',
      ],
      [
        'a single record query',
        'query { person(filter: {}) { id } }',
        'must be a single findMany query',
      ],
      [
        'a relation of related records',
        'query { companies { edges { node { people { edges { node { company { name } } } } } } } }',
        'not their relations',
      ],
      [
        'an aggregate related records do not have',
        'query { companies { edges { node { people { sumJobTitle } } } } }',
        'is not an aggregate of',
      ],
      [
        'a skipped query',
        'query { people @skip(if: true) { edges { node { id } } } }',
        'cannot use fragments or directives',
      ],
      [
        'a query excluded through its root fragment',
        'query { ...Root @include(if: false) } fragment Root on Query { people { edges { node { id } } } }',
        'cannot use fragments or directives',
      ],
      [
        'a nested fragment',
        'query { people { edges { node { ...Person } } } } fragment Person on Person { id }',
        'cannot use fragments or directives',
      ],
      [
        'an argument findMany does not take',
        'query { people(where: {}) { edges { node { id } } } }',
        'Argument not allowed: where',
      ],
      [
        'a query using a variable it does not declare',
        'query ($filter: PersonFilterInput) { people(filter: $fliter) { edges { node { id } } } }',
        'uses fliter without declaring it',
      ],
      [
        'a query without a required variable',
        'query ($filter: PersonFilterInput!) { people(filter: $filter) { edges { node { id } } } }',
        'needs a value for filter',
      ],
    ])('rejects %s', async (_case, query, message) => {
      expect(await subscribeError({ query })).toMatchObject({
        message: expect.stringContaining(message),
        extensions: { code: 'BAD_USER_INPUT', subCode: 'INVALID_QUERY' },
      });
    });

    it('rejects a filter the query runner refuses', async () => {
      expect(
        await subscribeError({
          query:
            'query ($filter: PersonFilterInput) { people(filter: $filter) { edges { node { id } } } }',
          variables: { filter: { id: { eq: 'not-a-uuid' } } },
        }),
      ).toMatchObject({
        message: 'Invalid UUID value \'not-a-uuid\' for field "id"',
        extensions: { code: 'BAD_USER_INPUT', subCode: 'INVALID_ARGS_FILTER' },
      });
    });

    describe('with related records', () => {
      const relatedToken = v4();
      const [companyWithPeople, companyWithoutPeople] = companies.slice(3, 5);
      const relatedPeople = ['Lead A', 'Analyst', 'Lead B'].map((jobTitle) => ({
        id: v4(),
        jobTitle: `${relatedToken} ${jobTitle}`,
        companyId: companyWithPeople.id,
      }));

      beforeAll(async () => {
        const result = await createManyOperation({
          objectMetadataSingularName: 'person',
          objectMetadataPluralName: 'people',
          data: relatedPeople,
        });
        expect(result.errors).toBeUndefined();
      });

      afterAll(async () => {
        await makeGraphqlApiRequest(
          destroyManyOperationFactory({
            objectMetadataSingularName: 'person',
            objectMetadataPluralName: 'people',
            gqlFields: 'id',
            filter: { id: { in: relatedPeople.map(({ id }) => id) } },
          }),
        );
      });

      it('exports a filtered count as a summary column and capped related records as a list column', async () => {
        const recordExport = await exportToCompletion({
          query: `query ExportCompanies($filter: CompanyFilterInput, $leads: PersonFilterInput) {
            companies(filter: $filter, orderBy: [{ name: AscNullsFirst }]) {
              edges { node {
                name
                leads: people(filter: $leads) { totalCount }
                people(orderBy: [{ jobTitle: AscNullsFirst }], first: 2) { edges { node { jobTitle } } }
              } }
            }
          }`,
          variables: {
            filter: {
              id: { in: [companyWithPeople.id, companyWithoutPeople.id] },
            },
            leads: { jobTitle: { like: '%Lead%' } },
          },
        });
        const response = await download(recordExport).expect(200);

        expect(response.text.replace(/^\uFEFF/, '')).toBe(
          'Id,Name,People › Count all,People › Job Title\n' +
            `${companyWithPeople.id},${companyWithPeople.name},2,${relatedToken} Analyst; ${relatedToken} Lead A; +1\n` +
            `${companyWithoutPeople.id},${companyWithoutPeople.name},0,\n`,
        );
      });
    });

    it('exports the fields of every aliased node selection', async () => {
      const { columns } = await buildContext({
        query:
          'query { people { edges { first: node { jobTitle } second: node { name { lastName } } } } }',
      });

      expect(columns.map(({ label }) => label)).toEqual([
        'Id',
        'Job Title',
        'Name / Last Name',
      ]);
    });
  });

  it('cancels on a lost SSE connection and allows the next export', async () => {
    const { connection, events } = subscribe();
    const recordExport = await nextExport(events);
    expect(recordExport.downloadPath).toBeNull();
    connection.dispose();
    await waitUntil(
      async () =>
        !(await isConnected({
          workspaceId: SEED_APPLE_WORKSPACE_ID,
          id: recordExport.id,
        })),
    );
    const next = await exportToCompletion();
    await download(next).expect(200);
  });

  it('reports progress between pages and rejects a second active export', async () => {
    const readPage = reader.readPage.bind(reader);
    let releasePage = () => {};
    const pageGate = new Promise<void>((resolve) => {
      releasePage = resolve;
    });
    jest.spyOn(reader, 'readPage').mockImplementation(async (...args) => {
      if (isDefined(args[0].after)) {
        await pageGate;
      }
      return readPage(...args);
    });
    const first = subscribe();
    try {
      let progress = await nextExport(first.events);
      while (progress.progress < 99) {
        progress = await nextExport(first.events);
      }
      expect(progress.progress).toBe(99);
      expect(progress.downloadPath).toBeNull();
      expect(await subscribeError()).toMatchObject({
        message: expect.stringContaining('already running'),
        extensions: { code: 'CONFLICT', subCode: 'EXPORT_ALREADY_RUNNING' },
      });
    } finally {
      first.connection.dispose();
      releasePage();
    }
  });

  it('releases the workspace slot when the export queue cannot accept a job', async () => {
    const completed = await exportToCompletion();
    const requester = await query.resolveRequester(
      await authorization(completed),
    );
    const queue = global.app.get<MessageQueueService>(
      getQueueToken(MessageQueue.recordExportQueue),
    );
    const create = exports.create.bind(exports);
    let failed: RecordExport | undefined;
    jest.spyOn(exports, 'create').mockImplementation(async (parameters) => {
      const result = await create(parameters);
      exportIds.add(result.recordExport.id);
      failed = result.recordExport;
      return result;
    });
    jest
      .spyOn(queue, 'add')
      .mockRejectedValueOnce(new Error('Queue unavailable'));
    await expect(
      exports.stream({
        parameters: input,
        authContext: requester,
        requestTokenHash: hashUserSessionToken(APPLE_JANE_ADMIN_ACCESS_TOKEN),
      }),
    ).rejects.toThrow('Queue unavailable');
    expect(await isConnected(failed!)).toBe(false);
    await expect(getExport(failed!.id)).rejects.toThrow('Export not found');
    const next = await exportToCompletion();
    await download(next).expect(200);
  });

  it('renews the lease during queue handoff and paused event consumption', async () => {
    const ready = await exportToCompletion();
    const requester = await query.resolveRequester(await authorization(ready));
    const storageCache = global.app.get<CacheStorageService>(
      CacheStorageNamespace.EngineRecordExport,
    );
    const enqueue = exports.enqueue.bind(exports);
    let releaseEnqueue = () => {};
    let notifyEnqueue = (recordExport: RecordExport) => {
      void recordExport;
    };
    const enqueueGate = new Promise<void>((resolve) => {
      releaseEnqueue = resolve;
    });
    const enqueueStarted = new Promise<RecordExport>((resolve) => {
      notifyEnqueue = resolve;
    });
    jest.spyOn(exports, 'enqueue').mockImplementation(async (recordExport) => {
      exportIds.add(recordExport.id);
      notifyEnqueue(recordExport);
      await enqueueGate;
      return enqueue(recordExport);
    });
    const readPage = reader.readPage.bind(reader);
    let releasePage = () => {};
    const pageGate = new Promise<void>((resolve) => {
      releasePage = resolve;
    });
    // The first read decides the export is too large to write inline, the worker's reads wait
    jest
      .spyOn(reader, 'readPage')
      .mockImplementationOnce(readPage)
      .mockImplementation(async (args) => {
        await pageGate;
        return readPage(args);
      });
    const subscription = exports.stream({
      parameters: input,
      authContext: requester,
      requestTokenHash: hashUserSessionToken(APPLE_JANE_ADMIN_ACCESS_TOKEN),
    });
    try {
      const recordExport = await enqueueStarted;
      const assertLeaseSurvives = async () => {
        await storageCache.runScript({
          script: {
            name: 'shorten-export-test-lease',
            source: "return redis.call('PEXPIRE', KEYS[1], 2000)",
          },
          keys: [`{${SEED_APPLE_WORKSPACE_ID}}:active`],
          args: [],
        });
        await setTimeout(2500);
        expect(await isConnected(recordExport)).toBe(true);
      };
      await assertLeaseSurvives();
      releaseEnqueue();
      const events = await subscription;
      expect((await events.next()).done).toBe(false);
      await assertLeaseSurvives();
      await events.return?.();
      expect(await isConnected(recordExport)).toBe(false);
    } finally {
      releaseEnqueue();
      releasePage();
      const events = await subscription;
      await events.return?.();
    }
  });

  it('retrieves completed worker output when the SSE consumer missed all progress', async () => {
    const ready = await exportToCompletion();
    const requester = await query.resolveRequester(await authorization(ready));
    const enqueue = exports.enqueue.bind(exports);
    let recordExport: RecordExport;
    let jobId: string;
    jest.spyOn(exports, 'enqueue').mockImplementation(async (created) => {
      recordExport = created;
      exportIds.add(created.id);
      jobId = await enqueue(created);
      return jobId;
    });
    const events = await exports.stream({
      parameters: input,
      authContext: requester,
      requestTokenHash: hashUserSessionToken(APPLE_JANE_ADMIN_ACCESS_TOKEN),
    });
    try {
      const queue = global.app.get<MessageQueueService>(
        getQueueToken(MessageQueue.recordExportQueue),
      );
      await waitUntil(
        async () =>
          (await queue.getJobs([jobId]))[jobId]?.state === 'completed',
      );
      expect(await fileExists(await getExport(recordExport!.id))).toBe(true);
      const completed = await events.next();
      expect(completed.value).toMatchObject({
        progress: 100,
      });
      await download(completed.value).expect(200);
    } finally {
      await events.return?.();
    }
  });

  it.each([
    {
      progress: {
        processedRecordCount: companies.length,
        totalRecordCount: companies.length,
      },
      expectedProgress: 99,
    },
    {
      progress: {
        processedRecordCount: 'invalid',
        totalRecordCount: companies.length,
        errorMessage: 42,
      },
      expectedProgress: 0,
    },
    { progress: undefined, expectedProgress: 0 },
  ])(
    'does not offer an uploaded file when its worker failed with progress $progress',
    async ({ progress, expectedProgress }) => {
      const ready = await exportToCompletion();
      const queue = global.app.get<MessageQueueService>(
        getQueueToken(MessageQueue.recordExportQueue),
      );
      const claims = await authorization(ready);
      const recordExport: RecordExport = {
        ...claims,
        id: ready.id,
        parameters: input,
        createdAt: Date.now(),
      };
      jest.spyOn(queue, 'getJobs').mockResolvedValue({
        job: {
          id: 'job',
          data: recordExport,
          state: 'failed',
          attemptsMade: 1,
          timestamp: Date.now(),
          scheduledAt: Date.now(),
          progress,
        },
      });
      const update = await exports.getProgress(recordExport, 'job');
      expect(await fileExists(await getExport(ready.id))).toBe(true);
      expect(update.downloadPath).toBeUndefined();
      expect(update.errorMessage).toContain('interrupted');
      expect(update.progress).toBe(expectedProgress);
    },
  );

  it('allows concurrent cleanup of the same completed export', async () => {
    const ready = await exportToCompletion();
    const identity = { workspaceId: SEED_APPLE_WORKSPACE_ID, id: ready.id };
    await Promise.all([exports.cancel(identity), exports.cancel(identity)]);
    expect(await fileExists(ready)).toBe(false);
    await expect(getExport(ready.id)).rejects.toThrow('Export not found');
    await expect(exports.cancel(identity)).resolves.toBeUndefined();
  });

  it('does not let cancellation of an older export release a newer connection', async () => {
    const ready = await exportToCompletion();
    const requester = await query.resolveRequester(await authorization(ready));
    const { recordExport: current } = await exports.create({
      parameters: input,
      authContext: requester,
      requestTokenHash: hashUserSessionToken(APPLE_JANE_ADMIN_ACCESS_TOKEN),
    });
    await exports.acquireSlot(current);
    exportIds.add(current.id);
    await exports.cancel({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      id: ready.id,
    });
    expect(await isConnected(current)).toBe(true);
    await exports.cancel(current);
    expect(await isConnected(current)).toBe(false);
  });

  it('closes the subscription when its connection lease expires', async () => {
    const ready = await exportToCompletion();
    const requester = await query.resolveRequester(await authorization(ready));
    const create = exports.create.bind(exports);
    let created: RecordExport;
    jest.spyOn(exports, 'create').mockImplementation(async (args) => {
      const result = await create(args);
      created = result.recordExport;
      exportIds.add(created.id);
      return result;
    });
    jest.spyOn(exports, 'enqueue').mockResolvedValue('not-started');
    const events = await exports.stream({
      parameters: input,
      authContext: requester,
      requestTokenHash: hashUserSessionToken(APPLE_JANE_ADMIN_ACCESS_TOKEN),
    });
    try {
      await cache.runScript({
        script: {
          name: 'expire-export-test-lease',
          source: "return redis.call('PEXPIRE', KEYS[1], 1)",
        },
        keys: [`{${SEED_APPLE_WORKSPACE_ID}}:active`],
        args: [],
      });
      await setTimeout(1500);
      expect(await isConnected(created!)).toBe(false);
      await expect(events.next()).rejects.toThrow('export was interrupted');
    } finally {
      await events.return?.();
    }
  });

  it('allows only one download while the file is being opened', async () => {
    const recordExport = await exportToCompletion();
    const stored = await getExport(recordExport.id);
    const readFile = storage.readFile.bind(storage);
    let releaseRead = () => {};
    let notifyRead = () => {};
    const readGate = new Promise<void>((resolve) => {
      releaseRead = resolve;
    });
    const readStarted = new Promise<void>((resolve) => {
      notifyRead = resolve;
    });
    jest.spyOn(storage, 'readFile').mockImplementationOnce(async (resource) => {
      notifyRead();
      await readGate;
      return readFile(resource);
    });
    const first = download(recordExport)
      .expect(200)
      .then((response) => response);
    try {
      await readStarted;
      await download(recordExport).expect(409);
      expect(await fileExists(stored)).toBe(true);
    } finally {
      releaseRead();
      expect((await first).text).toContain(companies[0].name);
    }
    await waitUntil(async () => !(await fileExists(stored)));
  });

  it('cleans up when storage cannot open the download', async () => {
    const recordExport = await exportToCompletion();
    const stored = await getExport(recordExport.id);
    jest
      .spyOn(storage, 'readFile')
      .mockRejectedValueOnce(new Error('Storage unavailable'));
    await download(recordExport).expect(500);
    await expect(getExport(stored.id)).rejects.toThrow('Export not found');
    expect(await fileExists(stored)).toBe(false);
  });

  it('rejects a download token used for another export and an invalid signature', async () => {
    const recordExport = await exportToCompletion();
    const url = new URL(
      recordExport.downloadPath!,
      `http://localhost:${APP_PORT}`,
    );
    await client
      .get(`/file/record-export/${v4()}${url.search}`)
      .set(authenticationHeaders(APPLE_JANE_ADMIN_ACCESS_TOKEN))
      .expect(403);
    await client
      .get(`${url.pathname}?token=invalid`)
      .set(authenticationHeaders(APPLE_JANE_ADMIN_ACCESS_TOKEN))
      .expect(403);
    await download(recordExport).expect(200);
  });

  it('rejects an export without export permission', async () => {
    await changeRole({ canAccessAllTools: false });
    const { events } = subscribe(input, APPLE_JONY_MEMBER_ACCESS_TOKEN);
    await expect(nextExport(events)).rejects.toThrow(/permission/i);
  });

  it('rechecks export permission before serving a completed file', async () => {
    const recordExport = await exportToCompletion(
      input,
      APPLE_JONY_MEMBER_ACCESS_TOKEN,
    );
    await changeRole({ canAccessAllTools: false });
    await download(recordExport).expect(403);
  });

  it('no longer resolves a requester who was suspended after starting the export', async () => {
    const payload = await authorization(
      await exportToCompletion(input, APPLE_JONY_MEMBER_ACCESS_TOKEN),
    );
    await expect(exports.resolveRequester(payload)).resolves.toBeDefined();
    await setUserWorkspaceSuspendedAt({
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
      suspendedAt: new Date(),
    });
    try {
      await expect(exports.resolveRequester(payload)).rejects.toThrow(
        /no longer a workspace member/i,
      );
    } finally {
      await setUserWorkspaceSuspendedAt({
        userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
        suspendedAt: null,
      });
    }
  });

  it('rechecks object read permission before serving a completed file', async () => {
    const recordExport = await exportToCompletion(
      input,
      APPLE_JONY_MEMBER_ACCESS_TOKEN,
    );
    try {
      const result = await upsertObjectPermissions({
        input: {
          roleId,
          objectPermissions: [
            {
              objectMetadataId: companyObjectMetadataId,
              canReadObjectRecords: false,
            },
          ],
        },
        expectToFail: false,
      });
      expect(result.errors).toBeUndefined();
      await download(recordExport).expect(403);
    } finally {
      await upsertObjectPermissions({
        input: {
          roleId,
          objectPermissions: [
            {
              objectMetadataId: companyObjectMetadataId,
              canReadObjectRecords: true,
            },
          ],
        },
      });
    }
  });

  it.each(['export', 'row', 'application'])(
    'stops generation when %s permission changes between pages',
    async (permission) => {
      const readPage = reader.readPage.bind(reader);
      let releasePage = () => {};
      let notifyPage = () => {};
      const pageGate = new Promise<void>((resolve) => {
        releasePage = resolve;
      });
      const pageStarted = new Promise<void>((resolve) => {
        notifyPage = resolve;
      });
      jest.spyOn(reader, 'readPage').mockImplementation(async (...args) => {
        if (isDefined(args[0].after)) {
          notifyPage();
          await pageGate;
        }
        return readPage(...args);
      });
      const { events } = subscribe(
        input,
        permission === 'application'
          ? cliToken
          : APPLE_JONY_MEMBER_ACCESS_TOKEN,
      );
      try {
        let recordExport = await nextExport(events);
        await pageStarted;
        if (permission === 'export') {
          await changeRole({ canAccessAllTools: false });
        } else if (permission === 'application') {
          await setApplicationRole(roleId);
        } else {
          await upsertContainsRlsPredicate({
            roleId,
            objectNameSingular: 'company',
            fieldName: 'name',
            value: companies[0].name,
            ruleGrants: { canReadRecords: true },
          });
        }
        releasePage();
        while (!isDefined(recordExport.errorMessage)) {
          recordExport = await nextExport(events);
        }
        expect(recordExport.downloadPath).toBeNull();
        expect(recordExport.progress).toBeLessThan(100);
      } finally {
        releasePage();
      }
    },
  );

  it('applies row permissions to both the count and the exported records', async () => {
    await upsertContainsRlsPredicate({
      roleId,
      objectNameSingular: 'company',
      fieldName: 'name',
      value: companies[0].name,
      ruleGrants: { canReadRecords: true },
    });
    await waitForAllJobsToFinish();
    const recordExport = await exportToCompletion(
      input,
      APPLE_JONY_MEMBER_ACCESS_TOKEN,
    );
    expect(recordExport.progress).toBe(100);
    const response = await download(recordExport).expect(200);
    expect(response.text.replace(/^\uFEFF/, '')).toBe(
      `Id,Name\n${companies[0].id},${companies[0].name}\n`,
    );
  });

  it('removes a partial file when generation fails', async () => {
    let partialFilePath: string | undefined;
    let pendingFile: { id: string; status: string } | undefined;
    const writeFileStream = storage.writeFileStream.bind(storage);
    jest
      .spyOn(storage, 'writeFileStream')
      .mockImplementation(async (resource) => {
        partialFilePath = resource.resourcePath;
        [pendingFile] = await globalThis.testDataSource.query(
          'SELECT id, status FROM core.file WHERE "workspaceId" = $1 AND path = $2',
          [
            SEED_APPLE_WORKSPACE_ID,
            `${FileFolder.RecordExport}/${partialFilePath}`,
          ],
        );
        return writeFileStream(resource);
      });
    const readPage = reader.readPage.bind(reader);
    jest.spyOn(reader, 'readPage').mockImplementation(async (...args) => {
      if (isDefined(args[0].after)) {
        throw new Error('Interrupted database read');
      }
      return readPage(...args);
    });
    const { events } = subscribe();
    let recordExport = await nextExport(events);
    while (!isDefined(recordExport.errorMessage)) {
      recordExport = await nextExport(events);
    }
    expect(recordExport.downloadPath).toBeNull();
    expect(partialFilePath).toBeDefined();
    expect(pendingFile).toMatchObject({ status: 'PENDING' });
    expect(await fileRowExists(pendingFile!)).toBe(false);
    expect(await storage.checkFileExists(fileResource(partialFilePath!))).toBe(
      false,
    );
  });

  it('cleans up a download when the storage stream fails', async () => {
    const recordExport = await exportToCompletion();
    const stored = await getExport(recordExport.id);
    jest.spyOn(storage, 'readFile').mockResolvedValue(
      Readable.from(
        (async function* () {
          yield 'Id,Name\n';
          throw new Error('Interrupted storage read');
        })(),
      ),
    );
    await expect(download(recordExport)).rejects.toThrow();
    await waitUntil(async () => !(await fileExists(stored)));
    await waitUntil(async () => !(await fileRowExists(stored)));
    await expect(getExport(stored.id)).rejects.toThrow('Export not found');
  });

  it('requires the exact requesting token without consuming the file on denied requests', async () => {
    const recordExport = await exportToCompletion();
    const stored = await getExport(recordExport.id);
    const url = new URL(
      recordExport.downloadPath!,
      `http://localhost:${APP_PORT}`,
    );
    const requester = await query.resolveRequester(
      await authorization(recordExport),
    );
    if (!isUserAuthContext(requester)) {
      throw new Error('Expected user requester');
    }
    const tokens =
      getAppProviderByClassName<AccessTokenService>('AccessTokenService');
    const otherToken = await tokens.generateAccessToken({
      userId: requester.user.id,
      workspaceId: requester.workspace.id,
      authProvider: AuthProviderEnum.Password,
    });

    await client.get(url.pathname + url.search).expect(403);
    await download(recordExport, APPLE_JONY_MEMBER_ACCESS_TOKEN).expect(403);
    await download(recordExport, otherToken.token).expect(403);
    expect(await getExport(recordExport.id)).toEqual(stored);
    expect(await fileExists(stored)).toBe(true);
    await download(recordExport).expect(200);
  });

  it.each([false, true])(
    'requires the originating cookie session, revoked: %s',
    async (isRevoked) => {
      const ready = await exportToCompletion();
      const requester = await query.resolveRequester(
        await authorization(ready),
      );
      if (!isUserAuthContext(requester)) {
        throw new Error('Expected user requester');
      }
      const sessions =
        getAppProviderByClassName<UserSessionService>('UserSessionService');
      const createSession = async () => {
        const { sessionToken } = await sessions.createSession({
          userId: requester.user.id,
          workspaceId: requester.workspace.id,
          userWorkspaceId: requester.userWorkspaceId,
          authProvider: AuthProviderEnum.Password,
        });
        sessionTokens.add(sessionToken);
        return sessionToken;
      };
      const sessionToken = await createSession();
      const otherSessionToken = await createSession();
      const recordExport = await exportToCompletion(input, sessionToken);

      await download(recordExport, otherSessionToken).expect(403);
      await download(recordExport, APPLE_JANE_ADMIN_ACCESS_TOKEN).expect(403);
      if (isRevoked) {
        await sessions.revokeSessionByToken(
          sessionToken,
          UserSessionRevokedReason.UserSignOut,
        );
      }
      await download(recordExport).expect(isRevoked ? 403 : 200);
    },
  );

  it.each(['file-token', 'expired-export-token'])(
    'rejects a signed %s',
    async (tokenKind) => {
      const recordExport = await exportToCompletion();
      const stored = await getExport(recordExport.id);
      const jwt =
        getAppProviderByClassName<JwtWrapperService>('JwtWrapperService');
      const payload = {
        type: JwtTokenTypeEnum.FILE as const,
        sub: SEED_APPLE_WORKSPACE_ID,
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        fileId: stored.id,
        ...(tokenKind === 'expired-export-token'
          ? {
              purpose: 'record-export',
              userWorkspaceId: (await authorization(recordExport))
                .userWorkspaceId,
            }
          : {}),
      };
      const token = await jwt.signAsyncOrThrow(payload, {
        expiresIn: tokenKind === 'expired-export-token' ? -1 : 60,
      });
      const url = new URL(
        recordExport.downloadPath!,
        `http://localhost:${APP_PORT}`,
      );
      await client
        .get(`${url.pathname}?token=${token}`)
        .set(authenticationHeaders(APPLE_JANE_ADMIN_ACCESS_TOKEN))
        .expect(403);
      await download(recordExport).expect(200);
    },
  );

  it.each([
    ['before-download', false],
    ['during-storage-open', false],
    ['before-download', true],
    ['during-storage-open', true],
  ] as const)(
    'invalidates the file when row permissions change %s, cleanup fails: %s',
    async (when, cleanupFails) => {
      const recordExport = await exportToCompletion(
        exportCompanies({
          id: { in: companies.slice(0, 2).map(({ id }) => id) },
        }),
        APPLE_JONY_MEMBER_ACCESS_TOKEN,
      );
      const stored = await getExport(recordExport.id);
      expect(recordExport.progress).toBe(100);
      const restrictRows = () =>
        upsertContainsRlsPredicate({
          roleId,
          objectNameSingular: 'company',
          fieldName: 'name',
          value: companies[0].name,
          ruleGrants: { canReadRecords: true },
        });
      if (when === 'during-storage-open') {
        const readFile = storage.readFile.bind(storage);
        jest
          .spyOn(storage, 'readFile')
          .mockImplementationOnce(async (resource) => {
            await restrictRows();
            return readFile(resource);
          });
      } else {
        await restrictRows();
      }
      if (cleanupFails) {
        jest
          .spyOn(storage, 'deleteFile')
          .mockRejectedValueOnce(new Error('Storage deletion unavailable'));
      }
      const response = await download(recordExport).expect(403);
      expect(response.text).not.toContain(companies[1].id);
      if (cleanupFails) {
        expect(await fileExists(stored)).toBe(true);
        await globalThis.testDataSource.query(
          'UPDATE core.file SET "createdAt" = $3 WHERE "workspaceId" = $1 AND path = $2',
          [
            stored.workspaceId,
            `${FileFolder.RecordExport}/${stored.id}.csv`,
            new Date(Date.now() - 61 * 60_000),
          ],
        );
        const cleanup = getAppProviderByClassName<PendingFileCleanupCronJob>(
          'PendingFileCleanupCronJob',
        );
        await cleanup.handle();
      }
      expect(await fileExists(stored)).toBe(false);
    },
  );

  it.each(['access-check', 'token-signing'])(
    'rejects download path issuance when row permissions change during %s',
    async (when) => {
      const ready = await exportToCompletion(
        input,
        APPLE_JONY_MEMBER_ACCESS_TOKEN,
      );
      const stored = await getExport(ready.id);
      const claims = await authorization(ready);
      const restrictRows = () =>
        upsertContainsRlsPredicate({
          roleId,
          objectNameSingular: 'company',
          fieldName: 'name',
          value: companies[0].name,
          ruleGrants: { canReadRecords: true },
        });
      if (when === 'access-check') {
        const resolveRequester = query.resolveRequester.bind(query);
        jest
          .spyOn(query, 'resolveRequester')
          .mockImplementationOnce(async (args) => {
            const result = await resolveRequester(args);
            await restrictRows();
            return result;
          });
      } else {
        const jwt =
          getAppProviderByClassName<JwtWrapperService>('JwtWrapperService');
        const sign = jwt.signAsyncOrThrow.bind(jwt);
        jest
          .spyOn(jwt, 'signAsyncOrThrow')
          .mockImplementationOnce(async (...args) => {
            const result = await sign(...args);
            await restrictRows();
            return result;
          });
      }
      await expect(
        exports.getDownloadPath({ ...claims, id: stored.id }),
      ).rejects.toThrow('Access permissions have changed');
      await download(ready).expect(403);
      await expect(getExport(stored.id)).rejects.toThrow('Export not found');
      expect(await fileExists(stored)).toBe(false);
    },
  );
});

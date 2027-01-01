import { buildPermissionTestAuthContext } from 'test/integration/permissions/utils/build-permission-test-auth-context.util';
import { describePermissionTestWorkspace } from 'test/integration/permissions/utils/describe-permission-test-workspace.util';
import {
  type PermissionTestExpectedAnswers,
  type PermissionTestPrincipals,
  type PermissionTestRoleGrant,
} from 'test/integration/permissions/utils/permission-test-workspace.type';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { v4 } from 'uuid';

import { type PrincipalPermissionsReadService } from 'src/engine/permissions/principal-permissions-read.service';
import { type RecordAccessService } from 'src/engine/permissions/internal/record-access/services/record-access.service';
import { type RecordPermissionsReadService } from 'src/engine/permissions/record-permissions-read.service';

const REACHES_EVERY_OPERATION: PermissionTestExpectedAnswers = {
  findRecordsPermissions: {
    canRead: true,
    canUpdate: true,
    canSoftDelete: true,
    canDelete: true,
  },
  canReadRecords: true,
  canUpdateRecords: true,
};

const REACHES_NOTHING: PermissionTestExpectedAnswers = {
  findRecordsPermissions: {
    canRead: false,
    canUpdate: false,
    canSoftDelete: false,
    canDelete: false,
  },
  canReadRecords: false,
  canUpdateRecords: false,
};

const REACHES_READ_AND_UPDATE: PermissionTestExpectedAnswers = {
  findRecordsPermissions: {
    canRead: true,
    canUpdate: true,
    canSoftDelete: false,
    canDelete: false,
  },
  canReadRecords: true,
  canUpdateRecords: true,
};

const NO_LIMITING_PRINCIPAL: PermissionTestPrincipals['limitingPrincipal'] = {
  type: 'none',
};
const CUSTOM_APPLICATION: PermissionTestPrincipals['applicationPrincipal'] = {
  type: 'customApplication',
};

describePermissionTestWorkspace({
  name: 'record access by role',
  defineTests: ({ findWorkspace, describeRecordAccess }) => {
    describeRecordAccess({
      name: 'a main role',
      mainPrincipal: { type: 'workspaceMember', role: 'allRecords' },
      limitingPrincipal: NO_LIMITING_PRINCIPAL,
      applicationPrincipal: CUSTOM_APPLICATION,
      cases: [
        {
          it: 'with all records reaches a record',
          record: 'insideEveryFilter',
          expected: REACHES_EVERY_OPERATION,
        },
        {
          it: 'with no access reaches nothing',
          mainPrincipal: { type: 'workspaceMember', role: 'none' },
          record: 'insideEveryFilter',
          expected: REACHES_NOTHING,
        },
        {
          it: 'with row level keeps a matching record',
          mainPrincipal: { type: 'workspaceMember', role: 'rowLevel' },
          record: 'insideEveryFilter',
          expected: REACHES_EVERY_OPERATION,
        },
        {
          it: 'with row level drops a record outside its filter',
          mainPrincipal: { type: 'workspaceMember', role: 'rowLevel' },
          record: 'outsideStatusFilter',
          expected: REACHES_NOTHING,
        },
      ],
    });

    describeRecordAccess({
      name: 'a limiting principal',
      mainPrincipal: { type: 'workspaceMember', role: 'allRecords' },
      limitingPrincipal: { type: 'agent', role: 'allRecords' },
      applicationPrincipal: CUSTOM_APPLICATION,
      cases: [
        {
          it: 'that lost its role blocks the main role',
          limitingPrincipal: { type: 'agentWithoutRole' },
          record: 'insideEveryFilter',
          expected: REACHES_NOTHING,
        },
        {
          it: 'with all records keeps the main role',
          record: 'insideEveryFilter',
          expected: REACHES_EVERY_OPERATION,
        },
        {
          it: 'with no access blocks the main role',
          limitingPrincipal: { type: 'agent', role: 'none' },
          record: 'insideEveryFilter',
          expected: REACHES_NOTHING,
        },
        {
          it: 'with row level keeps a record matching its filter',
          limitingPrincipal: { type: 'agent', role: 'rowLevel' },
          record: 'insideEveryFilter',
          expected: REACHES_EVERY_OPERATION,
        },
        {
          it: 'with row level drops a record outside its filter',
          limitingPrincipal: { type: 'agent', role: 'rowLevel' },
          record: 'outsideCategoryFilter',
          expected: REACHES_NOTHING,
        },
        {
          it: 'does not widen a row level main role',
          mainPrincipal: { type: 'workspaceMember', role: 'rowLevel' },
          record: 'outsideStatusFilter',
          expected: REACHES_NOTHING,
        },
      ],
    });

    describeRecordAccess({
      name: 'a row level limiting principal beside a row level main role',
      mainPrincipal: { type: 'workspaceMember', role: 'rowLevel' },
      limitingPrincipal: { type: 'agent', role: 'rowLevel' },
      applicationPrincipal: CUSTOM_APPLICATION,
      cases: [
        {
          it: 'keeps a record matching both filters',
          record: 'insideEveryFilter',
          expected: REACHES_EVERY_OPERATION,
        },
        {
          it: 'blocks a record outside the main filter',
          record: 'outsideStatusFilter',
          expected: REACHES_NOTHING,
        },
        {
          it: 'blocks a record outside the limiting filter',
          record: 'outsideCategoryFilter',
          expected: REACHES_NOTHING,
        },
      ],
    });

    describeRecordAccess({
      name: 'a record shared with a member whose role has no access',
      mainPrincipal: { type: 'workspaceMember', role: 'none' },
      limitingPrincipal: NO_LIMITING_PRINCIPAL,
      applicationPrincipal: CUSTOM_APPLICATION,
      cases: [
        {
          it: 'is reached at the shared level',
          record: 'sharedWithMemberWithoutAccess',
          expected: REACHES_READ_AND_UPDATE,
        },
        {
          it: 'is reached through a limiting principal with all records',
          limitingPrincipal: { type: 'agent', role: 'allRecords' },
          record: 'sharedWithMemberWithoutAccess',
          expected: REACHES_READ_AND_UPDATE,
        },
        {
          it: 'is blocked by a limiting principal with no access',
          limitingPrincipal: { type: 'agent', role: 'none' },
          record: 'sharedWithMemberWithoutAccess',
          expected: REACHES_NOTHING,
        },
        {
          it: 'is reached through a limiting principal whose filter it matches',
          limitingPrincipal: { type: 'agent', role: 'rowLevel' },
          record: 'sharedWithMemberWithoutAccess',
          expected: REACHES_READ_AND_UPDATE,
        },
        {
          it: 'is blocked by a limiting principal whose filter it does not match',
          limitingPrincipal: { type: 'agent', role: 'rowLevel' },
          record: 'sharedOutsideCategoryFilter',
          expected: REACHES_NOTHING,
        },
        {
          it: 'is blocked by an application principal with no access',
          applicationPrincipal: { type: 'application', role: 'none' },
          record: 'sharedWithMemberWithoutAccess',
          expected: REACHES_NOTHING,
        },
      ],
    });

    describeRecordAccess({
      name: 'an application principal',
      mainPrincipal: { type: 'workspaceMember', role: 'allRecords' },
      limitingPrincipal: NO_LIMITING_PRINCIPAL,
      applicationPrincipal: { type: 'application', role: 'allRecords' },
      cases: [
        {
          it: 'with all records keeps the main role',
          record: 'insideEveryFilter',
          expected: REACHES_EVERY_OPERATION,
        },
        {
          it: 'with no access blocks the main role',
          applicationPrincipal: { type: 'application', role: 'none' },
          record: 'insideEveryFilter',
          expected: REACHES_NOTHING,
        },
        {
          it: 'with a row level rule keeps a record matching its filter',
          applicationPrincipal: { type: 'application', role: 'rowLevel' },
          record: 'insideEveryFilter',
          expected: REACHES_EVERY_OPERATION,
        },
        {
          it: 'with a row level rule drops a record outside its filter',
          applicationPrincipal: { type: 'application', role: 'rowLevel' },
          record: 'outsideRegionFilter',
          expected: REACHES_NOTHING,
        },
      ],
    });

    describeRecordAccess({
      name: 'an OAuth application has no role of its own',
      mainPrincipal: { type: 'workspaceMember', role: 'allRecords' },
      limitingPrincipal: NO_LIMITING_PRINCIPAL,
      applicationPrincipal: { type: 'oauthApplication' },
      cases: [
        {
          it: 'so it acts with the member role',
          record: 'insideEveryFilter',
          expected: REACHES_EVERY_OPERATION,
        },
        {
          it: 'so it lends nothing to an API key',
          mainPrincipal: { type: 'apiKey', role: 'allRecords' },
          record: 'insideEveryFilter',
          expected: REACHES_NOTHING,
        },
        {
          it: 'so it is held to the member filter',
          mainPrincipal: { type: 'workspaceMember', role: 'rowLevel' },
          record: 'outsideStatusFilter',
          expected: REACHES_NOTHING,
        },
      ],
    });

    describeRecordAccess({
      name: 'all three principals with a role',
      mainPrincipal: { type: 'workspaceMember', role: 'allRecords' },
      limitingPrincipal: { type: 'agent', role: 'allRecords' },
      applicationPrincipal: { type: 'application', role: 'allRecords' },
      cases: [
        {
          it: 'reach a record when all grant it',
          record: 'insideEveryFilter',
          expected: REACHES_EVERY_OPERATION,
        },
        {
          it: 'are blocked by the limiting principal alone',
          limitingPrincipal: { type: 'agent', role: 'none' },
          record: 'insideEveryFilter',
          expected: REACHES_NOTHING,
        },
        {
          it: 'are blocked by the application principal alone',
          applicationPrincipal: { type: 'application', role: 'none' },
          record: 'insideEveryFilter',
          expected: REACHES_NOTHING,
        },
        {
          it: 'keep a record matching the filter of each',
          mainPrincipal: { type: 'workspaceMember', role: 'rowLevel' },
          limitingPrincipal: { type: 'agent', role: 'rowLevel' },
          applicationPrincipal: { type: 'application', role: 'rowLevel' },
          record: 'insideEveryFilter',
          expected: REACHES_EVERY_OPERATION,
        },
        {
          it: 'are held to the filter of the application principal',
          applicationPrincipal: { type: 'application', role: 'rowLevel' },
          record: 'outsideRegionFilter',
          expected: REACHES_NOTHING,
        },
      ],
    });

    describeRecordAccess({
      name: 'every kind of main principal holds its role',
      mainPrincipal: { type: 'apiKey', role: 'allRecords' },
      limitingPrincipal: NO_LIMITING_PRINCIPAL,
      applicationPrincipal: CUSTOM_APPLICATION,
      cases: [
        {
          it: 'an API key',
          record: 'insideEveryFilter',
          expected: REACHES_EVERY_OPERATION,
        },
        {
          it: 'an API key with no access',
          mainPrincipal: { type: 'apiKey', role: 'none' },
          record: 'insideEveryFilter',
          expected: REACHES_NOTHING,
        },
        {
          it: 'an application',
          mainPrincipal: { type: 'application', role: 'allRecords' },
          applicationPrincipal: { type: 'sameApplicationAsMain' },
          record: 'insideEveryFilter',
          expected: REACHES_EVERY_OPERATION,
        },
        {
          it: 'an agent inside an application',
          mainPrincipal: { type: 'agent', role: 'allRecords' },
          applicationPrincipal: { type: 'application', role: 'allRecords' },
          record: 'insideEveryFilter',
          expected: REACHES_EVERY_OPERATION,
        },
      ],
    });

    describe('a webhook', () => {
      it('holds its role', async () => {
        const { workspaceId, webhookId, objectMetadataId, recordIds } =
          findWorkspace();
        const recordsQuestion = {
          principals:
            await getAppProviderByClassName<PrincipalPermissionsReadService>(
              'PrincipalPermissionsReadService',
            ).resolvePermissionsPrincipals({
              authContext: {
                type: 'webhook',
                workspace: { id: workspaceId },
                webhook: { id: webhookId },
              },
            }),
          objectMetadataId,
          recordIds: [recordIds.insideEveryFilter],
        };
        const recordAccessService =
          getAppProviderByClassName<RecordAccessService>('RecordAccessService');

        expect(
          await recordAccessService.canAccessRecords({
            ...recordsQuestion,
            operationType: 'read',
          }),
        ).toBe(true);
        expect(
          await recordAccessService.canAccessRecords({
            ...recordsQuestion,
            operationType: 'update',
          }),
        ).toBe(true);
      });
    });

    describe('a bare role', () => {
      it('answers from the role alone', async () => {
        const { workspaceId, roleIds, objectMetadataId } = findWorkspace();

        const roleIdsUnableToRead =
          await getAppProviderByClassName<RecordAccessService>(
            'RecordAccessService',
          ).filterRoleIdsWithoutReadAccess({
            workspaceId,
            roleIds: [roleIds.none, roleIds.rowLevel, roleIds.allRecords],
            objectMetadataId,
          });

        expect([...roleIdsUnableToRead]).toEqual([roleIds.none]);
      });
    });

    describe('a write that sets a relation', () => {
      const RELATION_TARGET_NOT_READABLE =
        'Relation target record is not readable by your current role';

      const buildNoteTargetWriteQuestion = async (
        role: PermissionTestRoleGrant,
      ) => {
        const workspace = findWorkspace();
        const [{ noteTargetObjectMetadataId, joinColumnName }]: {
          noteTargetObjectMetadataId: string;
          joinColumnName: string;
        }[] = await global.testDataSource.query(
          `SELECT "field"."objectMetadataId" AS "noteTargetObjectMetadataId", COALESCE("field"."settings"->>'joinColumnName', "field"."name" || 'Id') AS "joinColumnName"
             FROM core."fieldMetadata" "field"
             JOIN core."objectMetadata" "object" ON "object"."id" = "field"."objectMetadataId"
             WHERE "object"."workspaceId" = $1 AND "object"."nameSingular" = 'noteTarget' AND "field"."relationTargetObjectMetadataId" = $2`,
          [workspace.workspaceId, workspace.objectMetadataId],
        );

        return {
          recordPermissionsReadService:
            getAppProviderByClassName<RecordPermissionsReadService>(
              'RecordPermissionsReadService',
            ),
          principals:
            await getAppProviderByClassName<PrincipalPermissionsReadService>(
              'PrincipalPermissionsReadService',
            ).resolvePermissionsPrincipalsOrThrow({
              authContext: await buildPermissionTestAuthContext({
                principals: {
                  mainPrincipal: { type: 'workspaceMember', role },
                  limitingPrincipal: NO_LIMITING_PRINCIPAL,
                  applicationPrincipal: CUSTOM_APPLICATION,
                },
                workspace,
              }),
            }),
          objectMetadataId: noteTargetObjectMetadataId,
          joinColumnName,
          recordIds: workspace.recordIds,
          transactionScope: {
            workspaceId: workspace.workspaceId,
            executeRawQuery: (sql: string, parameters?: unknown[]) =>
              global.testDataSource.query(sql, parameters),
          },
        };
      };

      const assertNoteTargetCreated = async ({
        role,
        targetRecord,
      }: {
        role: PermissionTestRoleGrant;
        targetRecord: 'insideEveryFilter' | 'outsideStatusFilter';
      }) => {
        const {
          recordPermissionsReadService,
          joinColumnName,
          recordIds,
          ...question
        } = await buildNoteTargetWriteQuestion(role);

        return recordPermissionsReadService.assertCreatedRecordsMatchRowLevelPermissionsOrThrow(
          {
            ...question,
            records: [{ id: v4(), [joinColumnName]: recordIds[targetRecord] }],
          },
        );
      };

      const assertNoteTargetUpdated = async ({
        targetRecordBefore,
        targetRecordAfter,
      }: {
        targetRecordBefore: 'insideEveryFilter' | 'outsideStatusFilter';
        targetRecordAfter: 'insideEveryFilter' | 'outsideStatusFilter';
      }) => {
        const {
          recordPermissionsReadService,
          joinColumnName,
          recordIds,
          ...question
        } = await buildNoteTargetWriteQuestion('rowLevel');

        return recordPermissionsReadService.assertUpdatesKeepRecordAccessOrThrow(
          {
            ...question,
            updates: [
              {
                rawRecordBefore: {
                  id: v4(),
                  [joinColumnName]: recordIds[targetRecordBefore],
                },
                setColumns: { [joinColumnName]: recordIds[targetRecordAfter] },
              },
            ],
            formatRecords: (rawRecords) => rawRecords,
          },
        );
      };

      it('lets a row level role target a record it can read', async () => {
        await expect(
          assertNoteTargetCreated({
            role: 'rowLevel',
            targetRecord: 'insideEveryFilter',
          }),
        ).resolves.toBeUndefined();
      });

      it('refuses a row level role targeting a record it cannot read', async () => {
        await expect(
          assertNoteTargetCreated({
            role: 'rowLevel',
            targetRecord: 'outsideStatusFilter',
          }),
        ).rejects.toThrow(RELATION_TARGET_NOT_READABLE);
      });

      it('refuses a role without a row level rule targeting a record it cannot read', async () => {
        await expect(
          assertNoteTargetCreated({
            role: 'none',
            targetRecord: 'insideEveryFilter',
          }),
        ).rejects.toThrow(RELATION_TARGET_NOT_READABLE);
      });

      it('lets a role with all records target any record', async () => {
        await expect(
          assertNoteTargetCreated({
            role: 'allRecords',
            targetRecord: 'outsideStatusFilter',
          }),
        ).resolves.toBeUndefined();
      });

      it('refuses an update that retargets a record the role cannot read', async () => {
        await expect(
          assertNoteTargetUpdated({
            targetRecordBefore: 'insideEveryFilter',
            targetRecordAfter: 'outsideStatusFilter',
          }),
        ).rejects.toThrow(RELATION_TARGET_NOT_READABLE);
      });

      it('keeps an update that leaves an unreadable target unchanged', async () => {
        await expect(
          assertNoteTargetUpdated({
            targetRecordBefore: 'outsideStatusFilter',
            targetRecordAfter: 'outsideStatusFilter',
          }),
        ).resolves.toBeUndefined();
      });
    });
  },
});

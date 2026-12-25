import { ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { buildObjectIdByNameMaps } from 'src/engine/metadata-modules/flat-object-metadata/utils/build-object-id-by-name-maps.util';
import { ROLE_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/role/constants/role-read-access-policy.constant';
import { AccessGroupPropagationProgressReadService } from 'src/engine/permissions/access-group-propagation-progress-read.service';
import { RolePermissionsService } from 'src/engine/permissions/role-permissions.service';
import { PrincipalPermissionsReadService } from 'src/engine/permissions/principal-permissions-read.service';
import { type PermissionsAuthContext } from 'src/engine/permissions/principal/types/permissions-auth-context.type';
import { RecordFieldPermissionsReadService } from 'src/engine/permissions/record-field-permissions-read.service';
import { RecordPermissionsReadService } from 'src/engine/permissions/record-permissions-read.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const MAX_RECORD_IDS = 50;

const checkRecordAccessInputSchema = z.strictObject({
  workspaceMemberId: z
    .uuid()
    .describe('Id of the workspace member whose access is checked'),
  objectName: z
    .string()
    .describe('Singular name of the object, e.g. "opportunity"'),
  recordIds: z
    .array(z.uuid())
    .min(1)
    .max(MAX_RECORD_IDS)
    .describe(`Ids of the records to check, at most ${MAX_RECORD_IDS}`),
});

@DefineTool({
  name: 'check_record_access',
  isReadOnly: true,
  category: ToolCategory.ROLE,
  accessPolicy: ROLE_READ_ACCESS_POLICY,
  description: `Check what one workspace member can do on given records, as Twenty enforces it for that member: their roles, row-level rules, related-record paths, shares and field permissions combined.

Returns the member's roles, the fields hidden or locked for them on the whole object, and for each record whether they can read, update, soft delete and delete it, plus the fields hidden on that record by row-level rules.
Use it after changing roles or row-level rules to verify the result without logging in as the member. Record access is recomputed in the background after a change: when accessGroupPropagation.isInProgress is true, check again once it is done.`,
})
export class CheckRecordAccessTool extends BaseTool<
  typeof checkRecordAccessInputSchema
> {
  readonly inputSchema = checkRecordAccessInputSchema;

  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly principalPermissionsReadService: PrincipalPermissionsReadService,
    private readonly rolePermissionsService: RolePermissionsService,
    private readonly recordPermissionsReadService: RecordPermissionsReadService,
    private readonly recordFieldPermissionsReadService: RecordFieldPermissionsReadService,
    private readonly accessGroupPropagationProgressReadService: AccessGroupPropagationProgressReadService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId },
  }: ToolExecuteArgs<
    typeof checkRecordAccessInputSchema
  >): Promise<ToolOutput> {
    const { workspaceMemberId, objectName } = input;
    const recordIds = [...new Set(input.recordIds)];

    const {
      flatWorkspaceMemberMaps,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      flatRoleMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatWorkspaceMemberMaps',
      'flatObjectMetadataMaps',
      'flatFieldMetadataMaps',
      'flatRoleMaps',
    ]);

    const workspaceMember = flatWorkspaceMemberMaps.byId[workspaceMemberId];

    const userWorkspaceId = isDefined(workspaceMember)
      ? flatWorkspaceMemberMaps.userWorkspaceIdByUserId[workspaceMember.userId]
      : undefined;

    if (!isDefined(workspaceMember) || !isDefined(userWorkspaceId)) {
      return {
        success: false,
        message: `No workspace member with id ${workspaceMemberId}`,
      };
    }

    const objectMetadataId = buildObjectIdByNameMaps(flatObjectMetadataMaps)
      .idByNameSingular[objectName];

    if (!isDefined(objectMetadataId)) {
      return {
        success: false,
        message: `No object named ${objectName}`,
      };
    }

    const authContext: PermissionsAuthContext = {
      type: 'user',
      userWorkspaceId,
      workspaceMemberId,
      workspace: { id: workspaceId },
    };
    const principals =
      await this.principalPermissionsReadService.resolvePermissionsPrincipals({
        authContext,
      });

    const [
      recordsActions,
      unreadableFieldMetadataIds,
      uneditableFieldMetadataIds,
      recordUnreadableFieldMetadataIdsByRecordId,
      accessGroupPropagation,
      roleIds,
    ] = await Promise.all([
      this.recordPermissionsReadService.findRecordsActions({
        authContext,
        objectNameSingular: objectName,
        recordIds,
      }),
      this.recordFieldPermissionsReadService.findUnreadableFields({
        principals,
        objectMetadataId,
      }),
      this.recordFieldPermissionsReadService.findUneditableFields({
        principals,
        objectMetadataId,
      }),
      this.recordFieldPermissionsReadService.findRecordUnreadableFieldMetadataIdsByRecordId(
        { principals, objectMetadataId, recordIds },
      ),
      this.accessGroupPropagationProgressReadService.findProgress(workspaceId),
      this.rolePermissionsService.findRoleIds({ authContext }),
    ]);

    const toFieldNames = (fieldMetadataIds: Iterable<string>) =>
      [...fieldMetadataIds]
        .map(
          (fieldMetadataId) =>
            findFlatEntityByIdInFlatEntityMaps({
              flatEntityId: fieldMetadataId,
              flatEntityMaps: flatFieldMetadataMaps,
            })?.name,
        )
        .filter(isDefined);

    const records = recordIds.map((recordId) => {
      const actions = recordsActions.get(recordId);

      return {
        recordId,
        canRead: actions?.canRead ?? false,
        canUpdate: actions?.canUpdate ?? false,
        canSoftDelete: actions?.canSoftDelete ?? false,
        canDelete: actions?.canDelete ?? false,
        hiddenFieldNames: toFieldNames(
          recordUnreadableFieldMetadataIdsByRecordId.get(recordId) ?? [],
        ),
      };
    });

    const readableRecordCount = records.filter(({ canRead }) => canRead).length;
    const updatableRecordCount = records.filter(
      ({ canUpdate }) => canUpdate,
    ).length;
    const readOnlyRecordCount = records.filter(
      ({ canRead, canUpdate }) => canRead && !canUpdate,
    ).length;

    const getUpdateGuidance = () => {
      if (accessGroupPropagation.isInProgress) {
        return 'Access is being recomputed. Recheck after it finishes before recommending changes.';
      }

      if (readOnlyRecordCount < records.length) {
        return 'Only some records are confirmed read-only. Check row rules and shares. For blocked edits, suggest a READ_WRITE share only on the affected records if supported. Avoid expanding the whole role. Get confirmation before changing access.';
      }

      return `Explain how to unblock edits. Suggest a READ_WRITE share with this member for specific records if supported. For ongoing access, check row rules and consider a dedicated role granting Update on ${objectName} while preserving existing permissions. Changing a shared role affects all holders. Get confirmation before changing access.`;
    };

    return {
      success: true,
      message: `${readableRecordCount} of ${records.length} record${records.length === 1 ? '' : 's'} readable by this member, ${updatableRecordCount} updatable`,
      result: {
        workspaceMember: {
          id: workspaceMember.id,
          name: [
            workspaceMember.name?.firstName,
            workspaceMember.name?.lastName,
          ]
            .filter(isDefined)
            .join(' '),
        },
        roles: roleIds.map((roleId) => ({
          id: roleId,
          label: findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: roleId,
            flatEntityMaps: flatRoleMaps,
          })?.label,
        })),
        objectName,
        recordAccessSummary: {
          checkedRecordCount: records.length,
          readableRecordCount,
          updatableRecordCount,
          ...(readOnlyRecordCount > 0
            ? { updateGuidance: getUpdateGuidance() }
            : {}),
        },
        fieldsHiddenOnEveryRecord: toFieldNames(unreadableFieldMetadataIds),
        fieldsLockedOnEveryRecord: toFieldNames(uneditableFieldMetadataIds),
        records,
        accessGroupPropagation,
      },
    };
  }
}

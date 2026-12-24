import { ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { DataloaderService } from 'src/engine/dataloaders/dataloader.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FieldPermissionDTO } from 'src/engine/metadata-modules/object-permission/dtos/field-permission.dto';
import { ROLE_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/role/constants/role-read-access-policy.constant';
import { RoleService } from 'src/engine/metadata-modules/role/role.service';
import { toRoleAssignments } from 'src/engine/metadata-modules/role/tools/utils/to-role-assignments.util';
import { toRoleSummary } from 'src/engine/metadata-modules/role/tools/utils/to-role-summary.util';
import { toRowLevelPermissionRuleTrees } from 'src/engine/metadata-modules/role/tools/utils/to-row-level-permission-rule-trees.util';
import { AccessGroupPropagationProgressReadService } from 'src/engine/permissions/access-group-propagation-progress-read.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const listRolesInputSchema = z.strictObject({
  roleId: z
    .uuid()
    .optional()
    .describe('Only return this role. Both filters must match when combined.'),
  workspaceMemberId: z
    .uuid()
    .optional()
    .describe(
      'Only return roles held by this workspace member. Suppresses assignment lists even if includeAssignments is true.',
    ),
  includeRowLevelPermissionRules: z
    .boolean()
    .optional()
    .describe(
      "When true, include each role's row-level permission rules, in the shape set_row_level_permission_rules takes, and the progress of the background recompute of record access (enterprise feature; empty when disabled).",
    ),
  includeAssignments: z
    .boolean()
    .optional()
    .describe(
      'When true, include the workspace members, agents and API keys holding each role.',
    ),
});

@DefineTool({
  name: 'list_roles',
  isReadOnly: true,
  category: ToolCategory.ROLE,
  accessPolicy: ROLE_READ_ACCESS_POLICY,
  description: `List the roles of this workspace with their permissions.
For a person, resolve their workspace member ID first and pass workspaceMemberId. Returns their assigned roles and the distinct active workspaceMemberCount for each, without exposing other holders. Editing a shared role affects all holders.

Returns for each role: global record permissions (canReadAllObjectRecords, ...), settings access (canUpdateAllSettings), per-object permission overrides, fields hidden or locked for the whole object, permission flags, and assignability (users, agents, API keys).
With includeRowLevelPermissionRules: the row-level rules of each role, with their predicates and groups in the shape set_row_level_permission_rules takes, and the fields each rule hides or locks (fieldPermissions, written with upsert_field_permissions), plus accessGroupPropagation (record access is recomputed in the background after a permission change; isInProgress stays true until it is done).
With includeAssignments and no workspaceMemberId: who holds each role.
Roles with isEditable=false (like Admin) are system-managed and cannot be changed.`,
})
export class ListRolesTool extends BaseTool<typeof listRolesInputSchema> {
  readonly inputSchema = listRolesInputSchema;

  constructor(
    private readonly roleService: RoleService,
    private readonly dataloaderService: DataloaderService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly accessGroupPropagationProgressReadService: AccessGroupPropagationProgressReadService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId },
  }: ToolExecuteArgs<typeof listRolesInputSchema>): Promise<ToolOutput> {
    const [workspaceRoles, { flatObjectMetadataMaps, flatFieldMetadataMaps }] =
      await Promise.all([
        this.roleService.getWorkspaceRoles(workspaceId),
        this.workspaceCacheService.getOrRecompute(workspaceId, [
          'flatObjectMetadataMaps',
          'flatFieldMetadataMaps',
        ]),
      ]);
    const { workspaceMemberId } = input;
    const includeAssignments =
      input.includeAssignments && !isDefined(workspaceMemberId);
    const loaders = this.dataloaderService.createLoaders();
    const workspaceMemberCountByRoleId = new Map<string, number>();
    let roles = isDefined(input.roleId)
      ? workspaceRoles.filter((role) => role.id === input.roleId)
      : workspaceRoles;

    if (isDefined(workspaceMemberId)) {
      await Promise.all(
        roles
          .filter((role) => role.canBeAssignedToUsers)
          .map(async (role) => {
            const members = await loaders.workspaceMembersByRoleIdLoader.load({
              workspaceId,
              roleId: role.id,
            });
            const memberIds = new Set(
              members
                .filter((member) => !isDefined(member.deletedAt))
                .map((member) => member.id),
            );

            if (memberIds.has(workspaceMemberId)) {
              workspaceMemberCountByRoleId.set(role.id, memberIds.size);
            }
          }),
      );

      roles = roles.filter((role) => workspaceMemberCountByRoleId.has(role.id));

      if (roles.length === 0) {
        return {
          success: false,
          message:
            'No matching role assignment. Check the workspace member ID and any roleId filter before proposing a change.',
        };
      }
    }

    const findObjectName = (objectMetadataId: string) =>
      findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: objectMetadataId,
        flatEntityMaps: flatObjectMetadataMaps,
      })?.nameSingular;
    const findFieldName = (fieldMetadataId: string) =>
      findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: fieldMetadataId,
        flatEntityMaps: flatFieldMetadataMaps,
      })?.name;
    const toFieldPermissionSummary = (fieldPermission: FieldPermissionDTO) => ({
      objectMetadataId: fieldPermission.objectMetadataId,
      objectName: findObjectName(fieldPermission.objectMetadataId),
      fieldMetadataId: fieldPermission.fieldMetadataId,
      fieldName: findFieldName(fieldPermission.fieldMetadataId),
      canReadFieldValue: fieldPermission.canReadFieldValue,
      canUpdateFieldValue: fieldPermission.canUpdateFieldValue,
    });

    const roleSummaries = await Promise.all(
      roles.map(async (role) => {
        const loaderKey = { workspaceId, roleId: role.id };
        const [rowLevelPermissions, workspaceMembers, agents, apiKeys] =
          await Promise.all([
            input.includeRowLevelPermissionRules
              ? loaders.rowLevelPermissionsByRoleIdLoader.load(loaderKey)
              : undefined,
            includeAssignments
              ? loaders.workspaceMembersByRoleIdLoader.load(loaderKey)
              : undefined,
            includeAssignments
              ? loaders.agentsByRoleIdLoader.load(loaderKey)
              : undefined,
            includeAssignments
              ? loaders.apiKeysByRoleIdLoader.load(loaderKey)
              : undefined,
          ]);

        return {
          ...toRoleSummary(role),
          ...(isDefined(workspaceMemberId)
            ? {
                workspaceMemberCount: workspaceMemberCountByRoleId.get(role.id),
              }
            : {}),
          fieldPermissions: role.fieldPermissions?.map(
            toFieldPermissionSummary,
          ),
          ...(isDefined(rowLevelPermissions)
            ? {
                rowLevelPermissionRules: toRowLevelPermissionRuleTrees({
                  rules: rowLevelPermissions.rowLevelPermissionRules,
                  predicateGroups:
                    rowLevelPermissions.rowLevelPermissionPredicateGroups,
                  predicates: rowLevelPermissions.rowLevelPermissionPredicates,
                  ruleFieldPermissions:
                    role.rowLevelPermissionFieldPermissions ?? [],
                  findObjectName,
                  findFieldName,
                }),
              }
            : {}),
          ...(includeAssignments
            ? {
                assignments: toRoleAssignments({
                  workspaceMembers: workspaceMembers ?? [],
                  agents: agents ?? [],
                  apiKeys: apiKeys ?? [],
                }),
              }
            : {}),
        };
      }),
    );

    const accessGroupPropagation = input.includeRowLevelPermissionRules
      ? await this.accessGroupPropagationProgressReadService.findProgress(
          workspaceId,
        )
      : undefined;

    return {
      success: true,
      message: `Found ${roles.length} role${roles.length === 1 ? '' : 's'}`,
      result: {
        roles: roleSummaries,
        ...(isDefined(workspaceMemberId) ? { workspaceMemberId } : {}),
        ...(isDefined(accessGroupPropagation)
          ? { accessGroupPropagation }
          : {}),
      },
    };
  }
}

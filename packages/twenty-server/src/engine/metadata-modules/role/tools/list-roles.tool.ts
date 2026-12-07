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
import { toRoleSummary } from 'src/engine/metadata-modules/role/tools/utils/to-role-summary.util';
import { toRowLevelPermissionRuleTrees } from 'src/engine/metadata-modules/role/tools/utils/to-row-level-permission-rule-trees.util';
import { AccessGroupPropagationProgressReadService } from 'src/engine/permissions/access-group-propagation-progress-read.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { isPrivatableEntityVisibleToCaller } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-entity-visible-to-caller.util';

const listRolesInputSchema = z.object({
  roleId: z
    .uuid()
    .optional()
    .describe('Only return this role. Omit to list every role.'),
  includeRowLevelPermissionRules: z
    .boolean()
    .optional()
    .describe(
      "When true, include each role's row-level permission rules, in the shape upsert_row_level_permission_rules takes, and the progress of the background recompute of record access (enterprise feature; empty when disabled).",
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

Returns for each role: global record permissions (canReadAllObjectRecords, ...), settings access (canUpdateAllSettings), per-object permission overrides, fields hidden or locked for the whole object, permission flags, and assignability (users, agents, API keys).
With includeRowLevelPermissionRules: the row-level rules of each role, with their predicates, groups and the fields they hide or lock, in the shape upsert_row_level_permission_rules takes, plus accessGroupPropagation (record access is recomputed in the background after a permission change; isInProgress stays true until it is done).
With includeAssignments: who holds each role.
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
    const roles = isDefined(input.roleId)
      ? workspaceRoles.filter((role) => role.id === input.roleId)
      : workspaceRoles;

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

    const loaders = this.dataloaderService.createLoaders();

    const roleSummaries = await Promise.all(
      roles.map(async (role) => {
        const loaderKey = { workspaceId, roleId: role.id };
        const [rowLevelPermissions, workspaceMembers, agents, apiKeys] =
          await Promise.all([
            input.includeRowLevelPermissionRules
              ? loaders.rowLevelPermissionsByRoleIdLoader.load(loaderKey)
              : undefined,
            input.includeAssignments
              ? loaders.workspaceMembersByRoleIdLoader.load(loaderKey)
              : undefined,
            input.includeAssignments
              ? loaders.agentsByRoleIdLoader.load(loaderKey)
              : undefined,
            input.includeAssignments
              ? loaders.apiKeysByRoleIdLoader.load(loaderKey)
              : undefined,
          ]);

        return {
          ...toRoleSummary(role),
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
          ...(input.includeAssignments
            ? {
                assignments: {
                  workspaceMembers: (workspaceMembers ?? []).map(
                    (workspaceMember) => ({
                      id: workspaceMember.id,
                      name: [
                        workspaceMember.name?.firstName,
                        workspaceMember.name?.lastName,
                      ]
                        .filter(isDefined)
                        .join(' '),
                      userEmail: workspaceMember.userEmail,
                    }),
                  ),
                  agents: (agents ?? [])
                    .filter((agent) =>
                      isPrivatableEntityVisibleToCaller({
                        privatableEntity: agent,
                      }),
                    )
                    .map((agent) => ({
                      id: agent.id,
                      name: agent.name,
                      label: agent.label,
                    })),
                  apiKeys: (apiKeys ?? []).map((apiKey) => ({
                    id: apiKey.id,
                    name: apiKey.name,
                  })),
                },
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
        ...(isDefined(accessGroupPropagation)
          ? { accessGroupPropagation }
          : {}),
      },
    };
  }
}

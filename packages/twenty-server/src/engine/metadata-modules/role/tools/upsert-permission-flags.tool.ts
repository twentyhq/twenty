import { ToolCategory } from 'twenty-shared/ai';
import { PermissionFlagType } from 'twenty-shared/constants';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { RolePermissionFlagService } from 'src/engine/metadata-modules/role-permission-flag/role-permission-flag.service';
import { ROLE_WRITE_ACCESS_POLICY } from 'src/engine/metadata-modules/role/constants/role-write-access-policy.constant';
import { RolePermissionsService } from 'src/engine/permissions/role-permissions.service';

const upsertPermissionFlagsInputSchema = z.object({
  roleId: z.uuid().describe('Id of the role'),
  permissionFlagKeys: z
    .array(z.string())
    .describe(
      `The complete set of permission flags to keep on the role. Flags omitted are removed; an empty list removes them all. Standard flags: ${Object.values(PermissionFlagType).join(', ')}. Applications can add their own.`,
    ),
});

@DefineTool({
  name: 'upsert_permission_flags',
  isDestructive: true,
  category: ToolCategory.ROLE,
  accessPolicy: ROLE_WRITE_ACCESS_POLICY,
  description: `Set which settings pages and tools a role can use, as permission flags (e.g. WORKFLOWS, DATA_MODEL, SEND_EMAIL_TOOL).

Flags only matter for what the role-wide switches leave closed: canUpdateAllSettings opens every settings flag and canAccessAllTools every tool flag (set those with update_role).
IMPORTANT: this replaces the role's full flag set. Read the current flags with list_roles and include every flag to keep. System-managed roles (like Admin) cannot be changed. Updates that would remove your own access to role management are rejected.`,
})
export class UpsertPermissionFlagsTool extends BaseTool<
  typeof upsertPermissionFlagsInputSchema
> {
  readonly inputSchema = upsertPermissionFlagsInputSchema;

  constructor(
    private readonly rolePermissionFlagService: RolePermissionFlagService,
    private readonly workspaceManyOrAllFlatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly rolePermissionsService: RolePermissionsService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId, authContext },
  }: ToolExecuteArgs<
    typeof upsertPermissionFlagsInputSchema
  >): Promise<ToolOutput> {
    const rolePermissionFlags =
      await this.rolePermissionFlagService.upsertPermissionFlags({
        workspaceId,
        input,
        actingRoleIds: await this.rolePermissionsService.findRoleIds({
          authContext,
        }),
      });
    const { flatPermissionFlagMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        { workspaceId, flatMapsKeys: ['flatPermissionFlagMaps'] },
      );
    const permissionFlagKeyByUniversalIdentifier = new Map(
      Object.values(flatPermissionFlagMaps.byUniversalIdentifier).map(
        (permissionFlag) => [
          permissionFlag?.universalIdentifier,
          permissionFlag?.key,
        ],
      ),
    );

    return {
      success: true,
      message: 'Permission flags updated',
      result: {
        roleId: input.roleId,
        permissionFlags: rolePermissionFlags.map((rolePermissionFlag) =>
          permissionFlagKeyByUniversalIdentifier.get(
            rolePermissionFlag.permissionFlagUniversalIdentifier,
          ),
        ),
      },
    };
  }
}

import { ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { DataloaderService } from 'src/engine/dataloaders/dataloader.service';
import { ROLE_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/role/constants/role-read-access-policy.constant';
import { RoleToolDocumentService } from 'src/engine/metadata-modules/role/tools/services/role-tool-document.service';
import { describeRoles } from 'src/engine/metadata-modules/role/tools/utils/describe-roles.util';
import { toRoleAssignmentCounts } from 'src/engine/metadata-modules/role/tools/utils/to-role-assignment-counts.util';
import { toRoleAssignments } from 'src/engine/metadata-modules/role/tools/utils/to-role-assignments.util';
import { toRoleOverview } from 'src/engine/metadata-modules/role/tools/utils/to-role-overview.util';
import { AccessGroupPropagationProgressReadService } from 'src/engine/permissions/access-group-propagation-progress-read.service';
import {
  PermissionsException,
  PermissionsExceptionCode,
} from 'src/engine/permissions/permissions.exception';

const listRolesInputSchema = z.strictObject({
  roleId: z
    .uuid()
    .optional()
    .describe(
      'Return this role only, with its full access. Leave out for an overview of every role.',
    ),
  includeAssignments: z
    .boolean()
    .optional()
    .describe(
      'With roleId, also return the workspace members, agents and API keys that have the role. Without it, how many of each every role has.',
    ),
});

@DefineTool({
  name: 'list_roles',
  isReadOnly: true,
  category: ToolCategory.ROLE,
  accessPolicy: ROLE_READ_ACCESS_POLICY,
  description: `List the roles of this workspace, or read one role in full.

Without roleId: every role with its role-wide access, plus the names of the objects, permission flags and apps it has its own settings for.
With roleId: everything the role can do, in the shape save_role takes: access per object, hidden and locked fields, row-level rules, permission flags and apps. An object, field or app that is not listed follows the role-wide access.
To change a role you only need its id: save_role keeps what you do not send. Read the role in full first to answer what it can do, or to change its row-level rules.
Roles with isEditable=false, like Admin, are managed by the system.`,
})
export class ListRolesTool extends BaseTool<typeof listRolesInputSchema> {
  readonly inputSchema = listRolesInputSchema;

  constructor(
    private readonly roleToolDocumentService: RoleToolDocumentService,
    private readonly dataloaderService: DataloaderService,
    private readonly accessGroupPropagationProgressReadService: AccessGroupPropagationProgressReadService,
  ) {
    super();
  }

  async execute({
    input: { roleId, includeAssignments },
    context: { workspaceId },
  }: ToolExecuteArgs<typeof listRolesInputSchema>): Promise<ToolOutput> {
    const [{ flatRoles, toDetails }, accessGroupPropagation] =
      await Promise.all([
        this.roleToolDocumentService.load(workspaceId),
        this.accessGroupPropagationProgressReadService.findProgress(
          workspaceId,
        ),
      ]);
    const listedFlatRoles = isDefined(roleId)
      ? flatRoles.filter(({ id }) => id === roleId)
      : flatRoles;

    if (listedFlatRoles.length === 0) {
      throw new PermissionsException(
        `No role has the id ${roleId}. Roles: ${describeRoles(flatRoles)}.`,
        PermissionsExceptionCode.ROLE_NOT_FOUND,
      );
    }

    const loaders = this.dataloaderService.createLoaders();
    const findAssignments = async (id: string) => {
      const loaderKey = { workspaceId, roleId: id };
      const [workspaceMembers, agents, apiKeys] = await Promise.all([
        loaders.workspaceMembersByRoleIdLoader.load(loaderKey),
        loaders.agentsByRoleIdLoader.load(loaderKey),
        loaders.apiKeysByRoleIdLoader.load(loaderKey),
      ]);

      return toRoleAssignments({
        workspaceMembers: workspaceMembers ?? [],
        agents: agents ?? [],
        apiKeys: apiKeys ?? [],
      });
    };

    const roles = await Promise.all(
      listedFlatRoles.map(async (flatRole) => {
        const details = toDetails(flatRole);
        const assignments = includeAssignments
          ? await findAssignments(flatRole.id)
          : undefined;

        if (isDefined(roleId)) {
          return { ...details, assignments };
        }

        return {
          ...toRoleOverview(details),
          assignmentCounts: isDefined(assignments)
            ? toRoleAssignmentCounts(assignments)
            : undefined,
        };
      }),
    );

    return {
      success: true,
      message: `Found ${roles.length} role${roles.length === 1 ? '' : 's'}`,
      result: {
        roles,
        ...(accessGroupPropagation.isInProgress
          ? { accessGroupPropagation }
          : {}),
      },
    };
  }
}

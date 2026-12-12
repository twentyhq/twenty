import { ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { getToolExecutionErrorMessage } from 'src/engine/core-modules/tool-provider/utils/build-tool-execution-failure.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { DASHBOARD_DUPLICATE_ACCESS_POLICY } from 'src/modules/dashboard/constants/dashboard-duplicate-access-policy.constant';
import { type DashboardWorkspaceEntity } from 'src/modules/dashboard/standard-objects/dashboard.workspace-entity';

const updateDashboardSchema = z.strictObject({
  id: z.uuid().describe('Dashboard ID from list_dashboards'),
  title: z.string().trim().min(1).describe('New dashboard title'),
});

@DefineTool({
  name: 'update_dashboard',
  description:
    'Rename a dashboard. Edit its tabs and widgets with the page layout tools.',
  category: ToolCategory.PAGE_LAYOUT,
  accessPolicy: DASHBOARD_DUPLICATE_ACCESS_POLICY,
  icon: 'IconPencil',
})
export class UpdateDashboardTool extends BaseTool<
  typeof updateDashboardSchema
> {
  readonly inputSchema = updateDashboardSchema;

  constructor(private readonly workspaceOrmManager: WorkspaceOrmManager) {
    super();
  }

  async execute({
    input: { id, title },
    context: { authContext },
  }: ToolExecuteArgs<typeof updateDashboardSchema>): Promise<ToolOutput> {
    if (!isDefined(authContext)) {
      return {
        success: false,
        message: 'Cannot rename a dashboard without an authenticated caller',
        error: 'MISSING_AUTH_CONTEXT',
      };
    }

    try {
      const isUpdated =
        await this.workspaceOrmManager.executeInWorkspaceContext(async () => {
          const { affected } = await this.workspaceOrmManager
            .getRepository<DashboardWorkspaceEntity>('dashboard')
            .update({ id }, { title });

          return (affected ?? 0) > 0;
        }, authContext);

      if (!isUpdated) {
        return {
          success: false,
          message: `Dashboard ${id} not found`,
          error: 'DASHBOARD_NOT_FOUND',
        };
      }

      return {
        success: true,
        message: `Dashboard renamed to "${title}"`,
        result: { id, title },
      };
    } catch (error) {
      const errorMessage = getToolExecutionErrorMessage(error);

      return {
        success: false,
        message: `Failed to rename dashboard: ${errorMessage}`,
        error: errorMessage,
      };
    }
  }
}

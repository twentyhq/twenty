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

const deleteDashboardSchema = z.strictObject({
  id: z.uuid().describe('Dashboard ID from list_dashboards'),
});

@DefineTool({
  name: 'delete_dashboard',
  isDestructive: true,
  description:
    'Delete a dashboard, like the Delete action in the app: it moves to the deleted dashboards, where a user can restore it.',
  category: ToolCategory.PAGE_LAYOUT,
  accessPolicy: DASHBOARD_DUPLICATE_ACCESS_POLICY,
  icon: 'IconTrash',
})
export class DeleteDashboardTool extends BaseTool<
  typeof deleteDashboardSchema
> {
  readonly inputSchema = deleteDashboardSchema;

  constructor(private readonly workspaceOrmManager: WorkspaceOrmManager) {
    super();
  }

  async execute({
    input: { id },
    context: { authContext },
  }: ToolExecuteArgs<typeof deleteDashboardSchema>): Promise<ToolOutput> {
    if (!isDefined(authContext)) {
      return {
        success: false,
        message: 'Cannot delete a dashboard without an authenticated caller',
        error: 'MISSING_AUTH_CONTEXT',
      };
    }

    try {
      const dashboard =
        await this.workspaceOrmManager.executeInWorkspaceContext(async () => {
          const dashboardRepository =
            this.workspaceOrmManager.getRepository<DashboardWorkspaceEntity>(
              'dashboard',
            );
          const existingDashboard = await dashboardRepository.findOne({
            where: { id },
          });

          if (isDefined(existingDashboard)) {
            await dashboardRepository.softDelete({ id });
          }

          return existingDashboard;
        }, authContext);

      if (!isDefined(dashboard)) {
        return {
          success: false,
          message: `Dashboard ${id} not found`,
          error: 'DASHBOARD_NOT_FOUND',
        };
      }

      return {
        success: true,
        message: `Dashboard "${dashboard.title}" deleted; it can be restored from the deleted dashboards in the app`,
        result: { id, title: dashboard.title },
      };
    } catch (error) {
      const errorMessage = getToolExecutionErrorMessage(error);

      return {
        success: false,
        message: `Failed to delete dashboard: ${errorMessage}`,
        error: errorMessage,
      };
    }
  }
}

import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { PAGE_LAYOUT_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout/constants/page-layout-read-access-policy.constant';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';

const listDashboardsSchema = z.strictObject({
  limit: z
    .number()
    .min(1)
    .max(100)
    .optional()
    .default(20)
    .describe('Maximum number of dashboards to return (default: 20, max: 100)'),
});

@DefineTool({
  name: 'list_dashboards',
  description:
    "List the workspace's dashboards. Use get_dashboard for a dashboard's tabs and widgets, update_dashboard to rename one and delete_dashboard to delete one.",
  category: ToolCategory.PAGE_LAYOUT,
  accessPolicy: PAGE_LAYOUT_READ_ACCESS_POLICY,
  icon: 'IconAppWindow',
  isReadOnly: true,
})
export class ListDashboardsTool extends BaseTool<typeof listDashboardsSchema> {
  readonly inputSchema = listDashboardsSchema;

  constructor(private readonly workspaceOrmManager: WorkspaceOrmManager) {
    super();
  }

  async execute({
    input: parameters,
    context,
  }: ToolExecuteArgs<typeof listDashboardsSchema>): Promise<ToolOutput> {
    try {
      const limit = parameters.limit ?? 20;

      const dashboards =
        await this.workspaceOrmManager.executeInWorkspaceContext(async () => {
          const repository =
            this.workspaceOrmManager.getRepository('dashboard');

          return repository.find({ take: limit, order: { position: 'ASC' } });
        }, context.authContext);

      const dashboardList = dashboards.map((d) => ({
        id: d.id,
        title: d.title,
        pageLayoutId: d.pageLayoutId,
        createdAt: d.createdAt,
        updatedAt: d.updatedAt,
      }));

      return {
        success: true,
        message: `Found ${dashboardList.length} dashboard(s)`,
        result: { dashboards: dashboardList, count: dashboardList.length },
      };
    } catch (error) {
      return {
        success: false,
        message: `Failed to list dashboards: ${error.message}`,
        error: error.message,
      };
    }
  }
}

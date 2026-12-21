import { ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { DASHBOARD_DUPLICATE_ACCESS_POLICY } from 'src/modules/dashboard/constants/dashboard-duplicate-access-policy.constant';
import { type DuplicatedDashboardDTO } from 'src/modules/dashboard/dtos/duplicated-dashboard.dto';
import { DashboardDuplicationService } from 'src/modules/dashboard/services/dashboard-duplication.service';

const duplicateDashboardSchema = z.strictObject({
  id: z.uuid().describe('ID of the dashboard to duplicate'),
});

@DefineTool({
  name: 'duplicate_dashboard',
  description:
    'Duplicate a dashboard with all its tabs and widgets, like the Duplicate action in the app. The copy is titled "<title> (Copy)"; returns its id.',
  category: ToolCategory.PAGE_LAYOUT,
  accessPolicy: DASHBOARD_DUPLICATE_ACCESS_POLICY,
  icon: 'IconCopy',
})
export class DuplicateDashboardTool extends BaseTool<
  typeof duplicateDashboardSchema
> {
  readonly inputSchema = duplicateDashboardSchema;

  constructor(
    private readonly dashboardDuplicationService: DashboardDuplicationService,
  ) {
    super();
  }

  async execute({
    input: { id },
    context: { authContext },
  }: ToolExecuteArgs<typeof duplicateDashboardSchema>): Promise<
    ToolOutput<DuplicatedDashboardDTO>
  > {
    if (!isDefined(authContext)) {
      return {
        success: false,
        message: 'Cannot duplicate a dashboard without an authenticated caller',
        error: 'MISSING_AUTH_CONTEXT',
      };
    }

    try {
      const dashboard =
        await this.dashboardDuplicationService.duplicateDashboard(
          id,
          authContext,
        );

      return {
        success: true,
        message: `Duplicated the dashboard as "${dashboard.title}"`,
        result: dashboard,
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);

      return {
        success: false,
        message: `Failed to duplicate dashboard: ${errorMessage}`,
        error: errorMessage,
      };
    }
  }
}

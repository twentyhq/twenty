import { ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { getToolExecutionErrorMessage } from 'src/engine/core-modules/tool-provider/utils/build-tool-execution-failure.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import {
  PageLayoutException,
  PageLayoutExceptionCode,
} from 'src/engine/metadata-modules/page-layout/exceptions/page-layout.exception';
import { DashboardPageLayoutAdapterService } from 'src/engine/metadata-modules/page-layout/tools/services/dashboard-page-layout-adapter.service';
import { DASHBOARD_DUPLICATE_ACCESS_POLICY } from 'src/modules/dashboard/constants/dashboard-duplicate-access-policy.constant';
import { DashboardDuplicationService } from 'src/modules/dashboard/services/dashboard-duplication.service';

const duplicatePageLayoutSchema = z.strictObject({
  id: z.uuid().describe('Dashboard id, or the page layout id of a dashboard.'),
});

@DefineTool({
  name: 'duplicate_page_layout',
  description:
    'Duplicate a dashboard with all its tabs and widgets, like the Duplicate action in the app. The copy is titled "<name> (Copy)". Record-page layouts cannot be duplicated: each object has one.',
  category: ToolCategory.PAGE_LAYOUT,
  accessPolicy: DASHBOARD_DUPLICATE_ACCESS_POLICY,
  icon: 'IconCopy',
})
export class DuplicatePageLayoutTool extends BaseTool<
  typeof duplicatePageLayoutSchema
> {
  readonly inputSchema = duplicatePageLayoutSchema;

  constructor(
    private readonly dashboardPageLayoutAdapterService: DashboardPageLayoutAdapterService,
    private readonly dashboardDuplicationService: DashboardDuplicationService,
  ) {
    super();
  }

  async execute({
    input: { id },
    context: { workspaceId, authContext },
  }: ToolExecuteArgs<typeof duplicatePageLayoutSchema>): Promise<ToolOutput> {
    if (!isDefined(authContext)) {
      return {
        success: false,
        message: 'Cannot duplicate a dashboard without an authenticated caller',
        error: 'MISSING_AUTH_CONTEXT',
      };
    }

    try {
      const { dashboard } =
        await this.dashboardPageLayoutAdapterService.findPageLayoutWithDashboardOrThrow(
          { id, workspaceId, authContext },
        );

      if (!isDefined(dashboard)) {
        throw new PageLayoutException(
          'Only dashboards can be duplicated',
          PageLayoutExceptionCode.INVALID_PAGE_LAYOUT_DATA,
        );
      }

      const copy = await this.dashboardDuplicationService.duplicateDashboard(
        dashboard.id,
        authContext,
      );

      return {
        success: true,
        message: `Duplicated the dashboard as "${copy.title}"`,
        result: {
          id: copy.pageLayoutId,
          dashboardId: copy.id,
          name: copy.title,
        },
      };
    } catch (error) {
      const errorMessage = getToolExecutionErrorMessage(error);

      return {
        success: false,
        message: `Failed to duplicate: ${errorMessage}`,
        error: errorMessage,
      };
    }
  }
}

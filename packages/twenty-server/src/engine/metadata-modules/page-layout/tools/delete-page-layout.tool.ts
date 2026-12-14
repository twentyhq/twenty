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
import { PageLayoutService } from 'src/engine/metadata-modules/page-layout/services/page-layout.service';
import { PAGE_LAYOUT_TOOL_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout/tools/constants/page-layout-tool-access-policy.constant';
import { DashboardPageLayoutAdapterService } from 'src/engine/metadata-modules/page-layout/tools/services/dashboard-page-layout-adapter.service';

const deletePageLayoutSchema = z.strictObject({
  id: z.uuid().describe('Page layout id or dashboard id.'),
});

@DefineTool({
  name: 'delete_page_layout',
  isDestructive: true,
  description:
    'Delete a page layout. A dashboard is moved to the trash, where users can restore it from the app. Record-page layouts an app ships cannot be deleted: use reset_page_layout, or save_page_layout to remove their tabs.',
  category: ToolCategory.PAGE_LAYOUT,
  accessPolicy: PAGE_LAYOUT_TOOL_ACCESS_POLICY,
  icon: 'IconTrash',
})
export class DeletePageLayoutTool extends BaseTool<
  typeof deletePageLayoutSchema
> {
  readonly inputSchema = deletePageLayoutSchema;

  constructor(
    private readonly dashboardPageLayoutAdapterService: DashboardPageLayoutAdapterService,
    private readonly pageLayoutService: PageLayoutService,
  ) {
    super();
  }

  async execute({
    input: { id },
    context: { workspaceId, authContext },
  }: ToolExecuteArgs<typeof deletePageLayoutSchema>): Promise<ToolOutput> {
    try {
      const { pageLayout, dashboard } =
        await this.dashboardPageLayoutAdapterService.findPageLayoutWithDashboardOrThrow(
          { id, workspaceId, authContext },
        );

      if (isDefined(dashboard)) {
        await this.dashboardPageLayoutAdapterService.softDeleteDashboard({
          id: dashboard.id,
          authContext,
        });

        return {
          success: true,
          message: `Moved dashboard "${dashboard.title}" to the trash`,
          result: { id: pageLayout.id, dashboardId: dashboard.id },
        };
      }

      const workspaceCustomApplicationId =
        authContext?.workspace.workspaceCustomApplicationId;

      if (
        isDefined(workspaceCustomApplicationId) &&
        pageLayout.applicationId !== workspaceCustomApplicationId
      ) {
        throw new PageLayoutException(
          `"${pageLayout.name}" ships with an app and cannot be deleted; use reset_page_layout to restore its default`,
          PageLayoutExceptionCode.INVALID_PAGE_LAYOUT_DATA,
        );
      }

      await this.pageLayoutService.destroy({
        id: pageLayout.id,
        workspaceId,
      });

      return {
        success: true,
        message: `Deleted page layout "${pageLayout.name}"`,
        result: { id: pageLayout.id },
      };
    } catch (error) {
      const errorMessage = getToolExecutionErrorMessage(error);

      return {
        success: false,
        message: `Failed to delete page layout: ${errorMessage}`,
        error: errorMessage,
      };
    }
  }
}

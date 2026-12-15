import { ToolCategory } from 'twenty-shared/ai';
import { PageLayoutType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { getToolExecutionErrorMessage } from 'src/engine/core-modules/tool-provider/utils/build-tool-execution-failure.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { getObjectMetadataIdByName } from 'src/engine/metadata-modules/flat-object-metadata/utils/get-object-metadata-id-by-name.util';
import { PAGE_LAYOUT_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout/constants/page-layout-read-access-policy.constant';
import {
  PageLayoutException,
  PageLayoutExceptionCode,
} from 'src/engine/metadata-modules/page-layout/exceptions/page-layout.exception';
import { PageLayoutService } from 'src/engine/metadata-modules/page-layout/services/page-layout.service';
import { DashboardPageLayoutAdapterService } from 'src/engine/metadata-modules/page-layout/tools/services/dashboard-page-layout-adapter.service';
import { PageLayoutToolService } from 'src/engine/metadata-modules/page-layout/tools/services/page-layout-tool.service';
import { type PageLayoutToolOutput } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-tool-output.type';
import { buildPageLayoutToolOutput } from 'src/engine/metadata-modules/page-layout/tools/utils/build-page-layout-tool-output.util';

const listPageLayoutsSchema = z.strictObject({
  type: z
    .enum(PageLayoutType)
    .optional()
    .describe(
      'DASHBOARD for dashboards, RECORD_PAGE for the pages of an object’s records, STANDALONE_PAGE for pages in the sidebar. Omit for every type.',
    ),
  objectName: z
    .string()
    .trim()
    .min(1)
    .optional()
    .describe(
      'Only the layouts of this object, singular or plural name (record pages).',
    ),
  limit: z.number().int().min(1).max(200).optional().default(50),
});

type PageLayoutSummary = Omit<PageLayoutToolOutput, 'tabs'> & {
  tabs: { id: string; title: string }[];
};

@DefineTool({
  name: 'list_page_layouts',
  description:
    'List page layouts: dashboards, record pages and standalone pages, with their tabs. A dashboard also has its dashboardId. Use get_page_layout for a layout’s widgets and get_widget_data for what a widget shows.',
  category: ToolCategory.PAGE_LAYOUT,
  accessPolicy: PAGE_LAYOUT_READ_ACCESS_POLICY,
  icon: 'IconAppWindow',
  isReadOnly: true,
})
export class ListPageLayoutsTool extends BaseTool<
  typeof listPageLayoutsSchema
> {
  readonly inputSchema = listPageLayoutsSchema;

  constructor(
    private readonly pageLayoutService: PageLayoutService,
    private readonly pageLayoutToolService: PageLayoutToolService,
    private readonly dashboardPageLayoutAdapterService: DashboardPageLayoutAdapterService,
  ) {
    super();
  }

  async execute({
    input: { type, objectName, limit },
    context: { workspaceId, authContext },
  }: ToolExecuteArgs<typeof listPageLayoutsSchema>): Promise<
    ToolOutput<{ pageLayouts: PageLayoutSummary[] }>
  > {
    try {
      const maps =
        await this.pageLayoutToolService.getWidgetToolOutputMaps(workspaceId);
      const objectMetadataId = isDefined(objectName)
        ? getObjectMetadataIdByName({
            flatObjectMetadataMaps: maps.flatObjectMetadataMaps,
            objectName,
          })
        : undefined;

      if (isDefined(objectName) && !isDefined(objectMetadataId)) {
        throw new PageLayoutException(
          `Object "${objectName}" not found`,
          PageLayoutExceptionCode.INVALID_PAGE_LAYOUT_DATA,
        );
      }

      const pageLayouts = await this.pageLayoutService.findBy({
        workspaceId,
        filter: { objectMetadataId, pageLayoutType: type },
      });
      const dashboardPageLayoutIds = pageLayouts
        .filter((pageLayout) => pageLayout.type === PageLayoutType.DASHBOARD)
        .map((pageLayout) => pageLayout.id);
      const dashboards =
        dashboardPageLayoutIds.length > 0
          ? await this.dashboardPageLayoutAdapterService.findDashboards({
              authContext,
              pageLayoutIds: dashboardPageLayoutIds,
            })
          : [];
      const dashboardByPageLayoutId = new Map(
        dashboards.map((dashboard) => [dashboard.pageLayoutId, dashboard]),
      );

      const pageLayoutSummaries = pageLayouts
        .flatMap((pageLayout) => {
          const dashboard = dashboardByPageLayoutId.get(pageLayout.id);

          // Deleted or unreadable dashboards stay hidden, as in the app
          if (
            pageLayout.type === PageLayoutType.DASHBOARD &&
            !isDefined(dashboard)
          ) {
            return [];
          }

          const { tabs, ...output } = buildPageLayoutToolOutput({
            pageLayout,
            dashboardId: dashboard?.id,
            maps,
          });

          return [
            {
              ...output,
              name: dashboard?.title ?? output.name,
              tabs: tabs.map(({ id, title }) => ({ id, title })),
            },
          ];
        })
        .slice(0, limit);

      return {
        success: true,
        message: `Found ${pageLayoutSummaries.length} page layout(s)`,
        result: { pageLayouts: pageLayoutSummaries },
      };
    } catch (error) {
      const errorMessage = getToolExecutionErrorMessage(error);

      return {
        success: false,
        message: `Failed to list page layouts: ${errorMessage}`,
        error: errorMessage,
      };
    }
  }
}

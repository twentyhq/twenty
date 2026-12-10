import { t } from '@lingui/core/macro';
import { ToolCategory } from 'twenty-shared/ai';
import { getPageLayoutTabPlacement, isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { findFlatPageLayoutTabByIdOrThrow } from 'src/engine/metadata-modules/flat-page-layout-tab/utils/find-flat-page-layout-tab-by-id-or-throw.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { getFlatPageLayoutTabs } from 'src/engine/metadata-modules/flat-page-layout/utils/reconstruct-flat-page-layout-with-tabs-and-widgets.util';
import { fromFlatPageLayoutTabToPageLayoutTabDto } from 'src/engine/metadata-modules/page-layout-tab/utils/from-flat-page-layout-tab-to-page-layout-tab-dto.util';
import {
  PageLayoutException,
  PageLayoutExceptionCode,
  PageLayoutExceptionMessageKey,
  generatePageLayoutExceptionMessage,
} from 'src/engine/metadata-modules/page-layout/exceptions/page-layout.exception';
import {
  PageLayoutTabException,
  PageLayoutTabExceptionCode,
} from 'src/engine/metadata-modules/page-layout-tab/exceptions/page-layout-tab.exception';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { PageLayoutTabService } from 'src/engine/metadata-modules/page-layout-tab/services/page-layout-tab.service';
import { PAGE_LAYOUT_TOOL_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout/tools/constants/page-layout-tool-access-policy.constant';

const updatePageLayoutTabSchema = z
  .object({
    id: z
      .uuid()
      .describe('Tab ID from list_record_page_layouts or get_dashboard.'),
    move: z
      .enum(['left', 'right'])
      .optional()
      .describe('Move one active tab left or right, as in Edit Layout.'),
    title: z.string().trim().min(1).optional(),
    icon: z
      .string()
      .trim()
      .min(1)
      .nullable()
      .optional()
      .describe(
        'Icon identifier, for example IconBriefcase. Pass null to clear it.',
      ),
  })
  .refine(
    ({ title, icon, move }) =>
      isDefined(title) || icon !== undefined || isDefined(move),
    'Provide a title, an icon, or a move direction.',
  );

@DefineTool({
  name: 'update_page_layout_tab',
  isDestructive: true,
  description:
    'Rename a dashboard or record-page tab, change its icon, or move it left or right. Record-page changes apply to all records of that object.',
  category: ToolCategory.PAGE_LAYOUT,
  accessPolicy: PAGE_LAYOUT_TOOL_ACCESS_POLICY,
  icon: 'IconAppWindow',
})
export class UpdatePageLayoutTabTool extends BaseTool<
  typeof updatePageLayoutTabSchema
> {
  readonly inputSchema = updatePageLayoutTabSchema;

  constructor(
    private readonly pageLayoutTabService: PageLayoutTabService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly cacheLockService: CacheLockService,
  ) {
    super();
  }

  async execute(args: ToolExecuteArgs<typeof updatePageLayoutTabSchema>) {
    const tab = await this.updateTab(args);

    return {
      success: true,
      message: `Tab "${tab.title}" updated`,
      result: {
        id: tab.id,
        title: tab.title,
        icon: tab.icon,
        position: tab.position,
      },
    };
  }

  private async updateTab({
    input: { id, move, ...updateData },
    context: { workspaceId },
  }: ToolExecuteArgs<typeof updatePageLayoutTabSchema>) {
    if (!isDefined(move)) {
      return this.pageLayoutTabService.update({ id, workspaceId, updateData });
    }

    const { flatPageLayoutTabMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatPageLayoutTabMaps',
      ]);
    const tab = findFlatPageLayoutTabByIdOrThrow({ id, flatPageLayoutTabMaps });

    return this.cacheLockService.withLock(async () => {
      const { flatPageLayoutMaps, flatPageLayoutTabMaps: currentTabs } =
        await this.workspaceCacheService.getOrRecompute(workspaceId, [
          'flatPageLayoutMaps',
          'flatPageLayoutTabMaps',
        ]);
      const layout = findFlatEntityByIdInFlatEntityMaps({
        flatEntityMaps: flatPageLayoutMaps,
        flatEntityId: tab.pageLayoutId,
      });
      if (!isDefined(layout) || isDefined(layout.deletedAt)) {
        throw new PageLayoutException(
          generatePageLayoutExceptionMessage(
            PageLayoutExceptionMessageKey.PAGE_LAYOUT_NOT_FOUND,
            tab.pageLayoutId,
          ),
          PageLayoutExceptionCode.PAGE_LAYOUT_NOT_FOUND,
        );
      }
      const tabs = getFlatPageLayoutTabs({
        pageLayoutId: layout.id,
        flatPageLayoutTabMaps: currentTabs,
      }).map(fromFlatPageLayoutTabToPageLayoutTabDto);
      const placement = getPageLayoutTabPlacement({
        pageLayout: {
          type: layout.type,
          isFirstTabPinned: layout.isFirstTabPinned,
          tabs,
        },
        tabId: tab.id,
      });
      const neighbor = placement?.[move];

      if (
        !isDefined(placement) ||
        !isDefined(neighbor) ||
        placement.tab.position === neighbor.position
      ) {
        throw new PageLayoutTabException(
          t`This tab cannot move in that direction from its current position.`,
          PageLayoutTabExceptionCode.INVALID_PAGE_LAYOUT_TAB_DATA,
        );
      }

      return this.pageLayoutTabService.update({
        workspaceId,
        id,
        updateData: { ...updateData, position: neighbor.position },
        adjacentTabPosition: {
          id: neighbor.id,
          position: placement.tab.position,
        },
      });
    }, `page-layout-tab-positions:${workspaceId}:${tab.pageLayoutId}`);
  }
}

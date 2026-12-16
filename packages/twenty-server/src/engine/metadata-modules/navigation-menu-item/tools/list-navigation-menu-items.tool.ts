import { ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { NAVIGATION_MENU_ITEM_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/navigation-menu-item/constants/navigation-menu-item-read-access-policy.constant';
import { NavigationMenuItemService } from 'src/engine/metadata-modules/navigation-menu-item/navigation-menu-item.service';
import { navigationMenuItemTypeSchema } from 'src/engine/metadata-modules/navigation-menu-item/tools/schemas/navigation-menu-item-type.schema';

const listNavigationMenuItemsInputSchema = z.strictObject({
  scope: z
    .enum(['workspace', 'user', 'all'])
    .optional()
    .default('all')
    .describe(
      "'workspace' = shared navigation, 'user' = current user's favorites, 'all' = both merged (default).",
    ),
  parentId: z
    .uuid()
    .optional()
    .describe('Only return items inside this folder, section or tab.'),
  type: navigationMenuItemTypeSchema
    .optional()
    .describe('Filter by item type.'),
  limit: z
    .number()
    .int()
    .min(1)
    .max(200)
    .optional()
    .default(100)
    .describe('Max number of items to return.'),
});

@DefineTool({
  name: 'list_navigation_menu_items',
  isReadOnly: true,
  category: ToolCategory.NAVIGATION_MENU_ITEM,
  accessPolicy: NAVIGATION_MENU_ITEM_READ_ACCESS_POLICY,
  description: `List navigation menu items (shared workspace navigation and/or the current user's personal favorites). Returns items sorted by position.`,
})
export class ListNavigationMenuItemsTool extends BaseTool<
  typeof listNavigationMenuItemsInputSchema
> {
  readonly inputSchema = listNavigationMenuItemsInputSchema;

  constructor(
    private readonly navigationMenuItemService: NavigationMenuItemService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId, userWorkspaceId },
  }: ToolExecuteArgs<
    typeof listNavigationMenuItemsInputSchema
  >): Promise<ToolOutput> {
    try {
      const items = await this.navigationMenuItemService.findAll({
        workspaceId,
        userWorkspaceId,
        scope: input.scope,
        parentId: input.parentId,
        type: input.type,
        limit: input.limit,
      });

      return {
        success: true,
        message: `Found ${items.length} navigation menu item(s)`,
        result: {
          items: items.map((item) => ({
            id: item.id,
            type: item.type,
            name: item.name,
            scope: isDefined(item.userWorkspaceId) ? 'user' : 'workspace',
            parentId: item.parentId,
            position: item.position,
            icon: item.icon,
            color: item.color,
            link: item.link,
            targetObjectMetadataId: item.targetObjectMetadataId,
            targetRecordId: item.targetRecordId,
            viewId: item.viewId,
            pageLayoutId: item.pageLayoutId,
            inboxChannelId: item.inboxChannelId,
            agentChatChannelId: item.agentChatChannelId,
            nativePageKey: item.nativePageKey,
            builtInSectionKey: item.builtInSectionKey,
            visibleItemLimit: item.visibleItemLimit,
            conditionalAvailability: item.conditionalAvailability,
            isActive: item.isActive,
            workflowId: item.workflowId,
            agentId: item.agentId,
          })),
          count: items.length,
        },
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      return {
        success: false,
        message: `Failed to list navigation menu items: ${message}`,
        error: message,
      };
    }
  }
}

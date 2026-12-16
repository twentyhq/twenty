import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { NAVIGATION_MENU_ITEM_VISIBLE_ITEM_LIMIT_MAX } from 'src/engine/metadata-modules/navigation-menu-item/constants/navigation-menu-item-visible-item-limit-max.constant';
import { NAVIGATION_MENU_ITEM_VISIBLE_ITEM_LIMIT_MIN } from 'src/engine/metadata-modules/navigation-menu-item/constants/navigation-menu-item-visible-item-limit-min.constant';
import { NAVIGATION_MENU_ITEM_WRITE_ACCESS_POLICY } from 'src/engine/metadata-modules/navigation-menu-item/constants/navigation-menu-item-write-access-policy.constant';
import { type UpdateNavigationMenuItemInput } from 'src/engine/metadata-modules/navigation-menu-item/dtos/update-navigation-menu-item.input';
import { NavigationMenuItemService } from 'src/engine/metadata-modules/navigation-menu-item/navigation-menu-item.service';

const updateNavigationMenuItemInputSchema = z.strictObject({
  id: z.uuid().describe('Id of the navigation menu item to update'),
  name: z
    .string()
    .trim()
    .min(1)
    .optional()
    .describe(
      "New display name. For OBJECT/VIEW/RECORD items the sidebar normally shows the target entity's own name — only set this if the user wants a custom label.",
    ),
  icon: z.string().optional().describe('New icon identifier'),
  color: z.string().optional().describe('New hex colour'),
  position: z.number().optional().describe('New position among siblings'),
  parentId: z
    .string()
    .nullable()
    .optional()
    .describe(
      'Move into a different folder, section or tab. Pass null to move to the top level (Home).',
    ),
  link: z
    .string()
    .url()
    .optional()
    .describe('New URL (only meaningful for LINK items)'),
  pageLayoutId: z
    .string()
    .optional()
    .describe('New page layout id (only meaningful for PAGE_LAYOUT items)'),
  isActive: z
    .boolean()
    .optional()
    .describe(
      'false hides an item that comes with Twenty or an app, true shows it again (list_navigation_menu_items returns hidden items with isActive: false). Delete your own items instead of hiding them.',
    ),
  visibleItemLimit: z
    .number()
    .int()
    .min(NAVIGATION_MENU_ITEM_VISIBLE_ITEM_LIMIT_MIN)
    .max(NAVIGATION_MENU_ITEM_VISIBLE_ITEM_LIMIT_MAX)
    .nullable()
    .optional()
    .describe(
      'SECTION items only: how many items the section shows before "See all". Pass null for the default.',
    ),
});

@DefineTool({
  name: 'update_navigation_menu_item',
  isDestructive: true,
  category: ToolCategory.NAVIGATION_MENU_ITEM,
  accessPolicy: NAVIGATION_MENU_ITEM_WRITE_ACCESS_POLICY,
  description: `Update a navigation menu item (rename, recolor, move between folders, sections and tabs, reorder, hide or show again). Type and target ids are immutable — delete and recreate to convert one variant into another.`,
})
export class UpdateNavigationMenuItemTool extends BaseTool<
  typeof updateNavigationMenuItemInputSchema
> {
  readonly inputSchema = updateNavigationMenuItemInputSchema;

  constructor(
    private readonly navigationMenuItemService: NavigationMenuItemService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId, userWorkspaceId },
  }: ToolExecuteArgs<
    typeof updateNavigationMenuItemInputSchema
  >): Promise<ToolOutput> {
    try {
      const update: Partial<UpdateNavigationMenuItemInput> = {};

      if (input.name !== undefined) {
        update.name = input.name;
      }
      if (input.icon !== undefined) {
        update.icon = input.icon;
      }
      if (input.color !== undefined) {
        update.color = input.color;
      }
      if (input.position !== undefined) {
        update.position = input.position;
      }
      if (input.parentId !== undefined) {
        update.parentId = input.parentId;
      }
      if (input.link !== undefined) {
        update.link = input.link;
      }
      if (input.pageLayoutId !== undefined) {
        update.pageLayoutId = input.pageLayoutId;
      }
      if (input.isActive !== undefined) {
        update.isActive = input.isActive;
      }
      if (input.visibleItemLimit !== undefined) {
        update.visibleItemLimit = input.visibleItemLimit;
      }

      const updated = await this.navigationMenuItemService.update({
        input: { id: input.id, ...update },
        workspaceId,
        authUserWorkspaceId: userWorkspaceId,
      });

      return {
        success: true,
        message: `Navigation menu item ${updated.id} updated`,
        result: {
          id: updated.id,
          type: updated.type,
          name: updated.name,
          parentId: updated.parentId,
          position: updated.position,
          isActive: updated.isActive,
        },
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      return {
        success: false,
        message: `Failed to update navigation menu item: ${message}`,
        error: message,
      };
    }
  }
}

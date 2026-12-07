import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { ViewFilterService } from 'src/engine/metadata-modules/view-filter/services/view-filter.service';
import { ViewAccessService } from 'src/engine/permissions/metadata-permissions/services/view-access.service';
import { VIEW_FILTER_ACCESS_POLICY } from 'src/engine/metadata-modules/view-filter/constants/view-filter-access-policy.constant';

const deleteViewFilterInputSchema = z.object({
  id: z.string().uuid().describe('ID of the view filter to delete'),
});

@DefineTool({
  name: 'delete_view_filter',
  isDestructive: true,
  category: ToolCategory.VIEW,
  accessPolicy: VIEW_FILTER_ACCESS_POLICY,
  description:
    'Remove a filter from a view. Use get_view_filters to find the filter ID.',
})
export class DeleteViewFilterTool extends BaseTool<
  typeof deleteViewFilterInputSchema
> {
  readonly inputSchema = deleteViewFilterInputSchema;

  constructor(
    private readonly viewFilterService: ViewFilterService,
    private readonly viewAccessService: ViewAccessService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId, userWorkspaceId, authContext },
  }: ToolExecuteArgs<typeof deleteViewFilterInputSchema>): Promise<ToolOutput> {
    const view = await this.viewAccessService.findModifiableParentViewOrThrow({
      kind: 'viewFilter',
      entityId: input.id,
      accessContext: { workspaceId, userWorkspaceId, authContext },
    });

    await this.viewFilterService.assertFilterEditableByTool({
      id: input.id,
      workspaceId,
      viewType: view?.type,
    });

    const filter = await this.viewFilterService.deleteOne({
      deleteViewFilterInput: { id: input.id },
      workspaceId,
    });

    return {
      success: true,
      message: `View filter ${filter.id} deleted`,
      result: { id: filter.id, deleted: true },
    };
  }
}

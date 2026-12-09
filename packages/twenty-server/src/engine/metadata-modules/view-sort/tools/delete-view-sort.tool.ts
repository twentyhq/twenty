import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { ViewSortService } from 'src/engine/metadata-modules/view-sort/services/view-sort.service';
import { ViewAccessService } from 'src/engine/permissions/metadata-permissions/services/view-access.service';
import { VIEW_SORT_ACCESS_POLICY } from 'src/engine/metadata-modules/view-sort/constants/view-sort-access-policy.constant';

const deleteViewSortInputSchema = z.object({
  id: z.string().uuid().describe('ID of the view sort to delete'),
});

@DefineTool({
  name: 'delete_view_sort',
  isDestructive: true,
  category: ToolCategory.VIEW,
  accessPolicy: VIEW_SORT_ACCESS_POLICY,
  description:
    'Remove a sort from a view. Use list_view_sorts to find the sort ID.',
})
export class DeleteViewSortTool extends BaseTool<
  typeof deleteViewSortInputSchema
> {
  readonly inputSchema = deleteViewSortInputSchema;

  constructor(
    private readonly viewSortService: ViewSortService,
    private readonly viewAccessService: ViewAccessService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId, userWorkspaceId, authContext },
  }: ToolExecuteArgs<typeof deleteViewSortInputSchema>): Promise<ToolOutput> {
    await this.viewAccessService.findModifiableParentViewOrThrow({
      kind: 'viewSort',
      entityId: input.id,
      accessContext: { workspaceId, userWorkspaceId, authContext },
    });

    const sort = await this.viewSortService.deleteOne({
      deleteViewSortInput: { id: input.id },
      workspaceId,
      authContext,
    });

    return {
      success: true,
      message: `View sort ${sort.id} deleted`,
      result: { id: sort.id, deleted: true },
    };
  }
}

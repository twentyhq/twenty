import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { ViewFilterService } from 'src/engine/metadata-modules/view-filter/services/view-filter.service';
import { createViewFilterInputSchema } from 'src/engine/metadata-modules/view-filter/tools/schemas/create-view-filter-input.schema';
import { ViewAccessService } from 'src/engine/permissions/metadata-permissions/services/view-access.service';
import { VIEW_FILTER_ACCESS_POLICY } from 'src/engine/metadata-modules/view-filter/constants/view-filter-access-policy.constant';
import { ViewToolIdentifierService } from 'src/engine/metadata-modules/view/tools/services/view-tool-identifier.service';

const createManyViewFiltersInputSchema = z.object({
  filters: z
    .array(createViewFilterInputSchema)
    .min(1)
    .max(20)
    .describe('Array of filters to create (1-20 items)'),
});

@DefineTool({
  name: 'create_many_view_filters',
  category: ToolCategory.VIEW,
  accessPolicy: VIEW_FILTER_ACCESS_POLICY,
  description:
    'Add multiple filters to a view in one call. Reference each field by name.',
})
export class CreateManyViewFiltersTool extends BaseTool<
  typeof createManyViewFiltersInputSchema
> {
  readonly inputSchema = createManyViewFiltersInputSchema;

  constructor(
    private readonly viewFilterService: ViewFilterService,
    private readonly viewAccessService: ViewAccessService,
    private readonly viewToolIdentifierService: ViewToolIdentifierService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId, userWorkspaceId, authContext },
  }: ToolExecuteArgs<
    typeof createManyViewFiltersInputSchema
  >): Promise<ToolOutput> {
    const views = await Promise.all(
      input.filters.map(({ viewId }) =>
        this.viewAccessService.findModifiableViewOrThrow({
          viewId,
          accessContext: { workspaceId, userWorkspaceId, authContext },
        }),
      ),
    );

    const results = [];

    for (const [index, filterInput] of input.filters.entries()) {
      const fieldMetadataId =
        await this.viewToolIdentifierService.getFieldMetadataIdOrThrow({
          workspaceId,
          objectMetadataId: views[index].objectMetadataId,
          reference: filterInput,
        });

      const filter = await this.viewFilterService.createOne({
        createViewFilterInput: {
          viewId: filterInput.viewId,
          fieldMetadataId,
          operand: filterInput.operand,
          value: filterInput.value,
          subFieldName: filterInput.subFieldName,
        },
        workspaceId,
        authContext,
      });

      results.push({
        id: filter.id,
        viewId: filter.viewId,
        fieldMetadataId: filter.fieldMetadataId,
        operand: filter.operand,
      });
    }

    return {
      success: true,
      message: `Created ${results.length} view filter(s)`,
      result: { created: results },
    };
  }
}

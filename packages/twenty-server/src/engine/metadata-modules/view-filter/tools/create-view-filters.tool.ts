import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { ToolPartialResultError } from 'src/engine/core-modules/tool-provider/exceptions/tool-partial-result.error';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { ViewFilterService } from 'src/engine/metadata-modules/view-filter/services/view-filter.service';
import { createViewFilterInputSchema } from 'src/engine/metadata-modules/view-filter/tools/schemas/create-view-filter-input.schema';
import { ViewAccessService } from 'src/engine/permissions/metadata-permissions/services/view-access.service';
import { VIEW_FILTER_ACCESS_POLICY } from 'src/engine/metadata-modules/view-filter/constants/view-filter-access-policy.constant';
import { ViewToolIdentifierService } from 'src/engine/metadata-modules/view/tools/services/view-tool-identifier.service';

const createViewFiltersInputSchema = z.strictObject({
  viewFilters: z
    .array(createViewFilterInputSchema)
    .min(1)
    .max(20)
    .describe('Filters to add (1-20); they can target different views.'),
});

@DefineTool({
  name: 'create_view_filters',
  category: ToolCategory.VIEW,
  accessPolicy: VIEW_FILTER_ACCESS_POLICY,
  description:
    'Add filters to views, each on a field by name. Filters are created in turn; if one fails, the ones before it stay created and the error names the failing one.',
})
export class CreateViewFiltersTool extends BaseTool<
  typeof createViewFiltersInputSchema
> {
  readonly inputSchema = createViewFiltersInputSchema;

  constructor(
    private readonly viewFilterService: ViewFilterService,
    private readonly viewAccessService: ViewAccessService,
    private readonly viewToolIdentifierService: ViewToolIdentifierService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId, authContext },
  }: ToolExecuteArgs<
    typeof createViewFiltersInputSchema
  >): Promise<ToolOutput> {
    const views = await Promise.all(
      input.viewFilters.map(({ viewId }) =>
        this.viewAccessService.findModifiableViewOrThrow({
          viewId,
          authContext,
        }),
      ),
    );

    const results = [];

    for (const [index, filterInput] of input.viewFilters.entries()) {
      try {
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
      } catch (error) {
        throw new ToolPartialResultError({
          partialOutput: {
            message: `Created ${results.length} of ${input.viewFilters.length} view filter(s); view filter ${index + 1} failed.`,
            result: { viewFilters: results },
          },
          failure: error,
        });
      }
    }

    return {
      success: true,
      message: `Created ${results.length} view filter(s)`,
      result: { viewFilters: results },
    };
  }
}

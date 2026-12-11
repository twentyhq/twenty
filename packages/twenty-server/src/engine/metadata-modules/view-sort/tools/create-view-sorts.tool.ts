import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { ToolPartialResultError } from 'src/engine/core-modules/tool-provider/exceptions/tool-partial-result.error';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { ViewSortService } from 'src/engine/metadata-modules/view-sort/services/view-sort.service';
import { createViewSortInputSchema } from 'src/engine/metadata-modules/view-sort/tools/schemas/create-view-sort-input.schema';
import { ViewAccessService } from 'src/engine/permissions/metadata-permissions/services/view-access.service';
import { VIEW_SORT_ACCESS_POLICY } from 'src/engine/metadata-modules/view-sort/constants/view-sort-access-policy.constant';
import { ViewToolIdentifierService } from 'src/engine/metadata-modules/view/tools/services/view-tool-identifier.service';

const createViewSortsInputSchema = z.strictObject({
  viewSorts: z
    .array(createViewSortInputSchema)
    .min(1)
    .max(10)
    .describe('Sorts to add (1-10); they can target different views.'),
});

@DefineTool({
  name: 'create_view_sorts',
  category: ToolCategory.VIEW,
  accessPolicy: VIEW_SORT_ACCESS_POLICY,
  description:
    'Add sorts to views, each on a field by name. Sorts are created in turn; if one fails, the ones before it stay created and the error names the failing one.',
})
export class CreateViewSortsTool extends BaseTool<
  typeof createViewSortsInputSchema
> {
  readonly inputSchema = createViewSortsInputSchema;

  constructor(
    private readonly viewSortService: ViewSortService,
    private readonly viewAccessService: ViewAccessService,
    private readonly viewToolIdentifierService: ViewToolIdentifierService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId, authContext },
  }: ToolExecuteArgs<typeof createViewSortsInputSchema>): Promise<ToolOutput> {
    const views = await Promise.all(
      input.viewSorts.map(({ viewId }) =>
        this.viewAccessService.findModifiableViewOrThrow({
          viewId,
          authContext,
        }),
      ),
    );

    const results = [];

    for (const [index, sortInput] of input.viewSorts.entries()) {
      try {
        const fieldMetadataId =
          await this.viewToolIdentifierService.getFieldMetadataIdOrThrow({
            workspaceId,
            objectMetadataId: views[index].objectMetadataId,
            reference: sortInput,
          });

        const sort = await this.viewSortService.createOne({
          createViewSortInput: {
            viewId: sortInput.viewId,
            fieldMetadataId,
            direction: sortInput.direction,
          },
          workspaceId,
          authContext,
        });

        results.push({
          id: sort.id,
          viewId: sort.viewId,
          fieldMetadataId: sort.fieldMetadataId,
          direction: sort.direction,
        });
      } catch (error) {
        throw new ToolPartialResultError({
          partialOutput: {
            message: `Created ${results.length} of ${input.viewSorts.length} view sort(s); view sort ${index + 1} failed.`,
            result: { viewSorts: results },
          },
          failure: error,
        });
      }
    }

    return {
      success: true,
      message: `Created ${results.length} view sort(s)`,
      result: { viewSorts: results },
    };
  }
}

import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { ViewFieldService } from 'src/engine/metadata-modules/view-field/services/view-field.service';
import { createViewFieldInputSchema } from 'src/engine/metadata-modules/view-field/tools/schemas/create-view-field-input.schema';
import { ViewAccessService } from 'src/engine/permissions/metadata-permissions/services/view-access.service';
import { VIEW_FIELD_ACCESS_POLICY } from 'src/engine/metadata-modules/view-field/constants/view-field-access-policy.constant';
import { ViewToolIdentifierService } from 'src/engine/metadata-modules/view/tools/services/view-tool-identifier.service';

const createManyViewFieldsInputSchema = z.object({
  viewFields: z
    .array(createViewFieldInputSchema)
    .min(1)
    .max(50)
    .describe('Array of view fields to create (1-50 items).'),
});

@DefineTool({
  name: 'create_many_view_fields',
  category: ToolCategory.VIEW,
  accessPolicy: VIEW_FIELD_ACCESS_POLICY,
  description:
    'Add multiple columns to a view at once. More efficient than calling create_view_field multiple times. Each item follows the same schema as create_view_field. All view fields can target the same or different views.',
})
export class CreateManyViewFieldsTool extends BaseTool<
  typeof createManyViewFieldsInputSchema
> {
  readonly inputSchema = createManyViewFieldsInputSchema;

  constructor(
    private readonly viewFieldService: ViewFieldService,
    private readonly viewAccessService: ViewAccessService,
    private readonly viewToolIdentifierService: ViewToolIdentifierService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId, userWorkspaceId, authContext },
  }: ToolExecuteArgs<
    typeof createManyViewFieldsInputSchema
  >): Promise<ToolOutput> {
    const views = await Promise.all(
      input.viewFields.map(({ viewId }) =>
        this.viewAccessService.findModifiableViewOrThrow({
          viewId,
          accessContext: { workspaceId, userWorkspaceId, authContext },
        }),
      ),
    );

    const fieldReferences = await Promise.all(
      input.viewFields.map((viewField, index) =>
        this.viewToolIdentifierService.resolveViewFieldReferencesOrThrow({
          workspaceId,
          objectMetadataId: views[index].objectMetadataId,
          viewField,
        }),
      ),
    );

    await this.viewFieldService.createMany({
      createViewFieldInputs: input.viewFields.map((viewField, index) => ({
        viewId: viewField.viewId,
        fieldMetadataId: fieldReferences[index].fieldMetadataId,
        isVisible: viewField.isVisible,
        size: viewField.size,
        position: viewField.position,
        aggregateOperation: viewField.aggregateOperation,
        isCanonical: viewField.isCanonical,
        relationTargetFieldMetadataId:
          fieldReferences[index].relationTargetFieldMetadataId,
        relationScope: viewField.relationScope,
        label: viewField.label,
      })),
      workspaceId,
      authContext,
    });

    return {
      success: true,
      message: `Created ${input.viewFields.length} view field(s)`,
    };
  }
}

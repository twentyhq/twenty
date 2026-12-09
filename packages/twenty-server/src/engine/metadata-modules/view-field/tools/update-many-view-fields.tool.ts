import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { ViewFieldService } from 'src/engine/metadata-modules/view-field/services/view-field.service';
import { updateViewFieldInputSchema } from 'src/engine/metadata-modules/view-field/tools/schemas/update-view-field-input.schema';
import { ViewAccessService } from 'src/engine/permissions/metadata-permissions/services/view-access.service';
import { VIEW_FIELD_ACCESS_POLICY } from 'src/engine/metadata-modules/view-field/constants/view-field-access-policy.constant';
import { ViewToolIdentifierService } from 'src/engine/metadata-modules/view/tools/services/view-tool-identifier.service';

const updateManyViewFieldsInputSchema = z.object({
  viewFields: z
    .array(updateViewFieldInputSchema)
    .min(1)
    .max(50)
    .describe('Array of view field updates to apply (1-50 items).'),
});

@DefineTool({
  name: 'update_many_view_fields',
  isDestructive: true,
  category: ToolCategory.VIEW,
  accessPolicy: VIEW_FIELD_ACCESS_POLICY,
  description:
    'Update multiple columns in a view at once. More efficient than calling update_view_field multiple times. Each item must include the view field ID and properties to update. Same constraints as update_view_field apply to each item.',
})
export class UpdateManyViewFieldsTool extends BaseTool<
  typeof updateManyViewFieldsInputSchema
> {
  readonly inputSchema = updateManyViewFieldsInputSchema;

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
    typeof updateManyViewFieldsInputSchema
  >): Promise<ToolOutput> {
    await Promise.all(
      input.viewFields.map(({ id }) =>
        this.viewAccessService.findModifiableParentViewOrThrow({
          kind: 'viewField',
          entityId: id,
          accessContext: { workspaceId, userWorkspaceId, authContext },
        }),
      ),
    );

    await Promise.all(
      input.viewFields.map(async (viewField) => {
        await this.viewFieldService.updateOne({
          updateViewFieldInput: {
            id: viewField.id,
            update: {
              isVisible: viewField.isVisible,
              size: viewField.size,
              position: viewField.position,
              aggregateOperation: viewField.aggregateOperation,
              relationTargetFieldMetadataId:
                await this.viewToolIdentifierService.resolveUpdatedRelationTargetFieldMetadataIdOrThrow(
                  {
                    workspaceId,
                    viewFieldId: viewField.id,
                    relationTargetFieldName: viewField.relationTargetFieldName,
                    relationTargetFieldMetadataId:
                      viewField.relationTargetFieldMetadataId,
                  },
                ),
              relationScope: viewField.relationScope,
              label: viewField.label,
            },
          },
          workspaceId,
          authContext,
        });
      }),
    );

    return {
      success: true,
      message: `Updated ${input.viewFields.length} view field(s)`,
    };
  }
}

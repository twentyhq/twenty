import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { ToolPartialResultError } from 'src/engine/core-modules/tool-provider/exceptions/tool-partial-result.error';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { ViewFieldService } from 'src/engine/metadata-modules/view-field/services/view-field.service';
import { updateViewFieldInputSchema } from 'src/engine/metadata-modules/view-field/tools/schemas/update-view-field-input.schema';
import { ViewAccessService } from 'src/engine/permissions/metadata-permissions/services/view-access.service';
import { VIEW_FIELD_ACCESS_POLICY } from 'src/engine/metadata-modules/view-field/constants/view-field-access-policy.constant';
import { ViewToolIdentifierService } from 'src/engine/metadata-modules/view/tools/services/view-tool-identifier.service';

const updateViewFieldsInputSchema = z.strictObject({
  viewFields: z
    .array(updateViewFieldInputSchema)
    .min(1)
    .max(50)
    .describe(
      'Column updates (1-50), each with the view field id and the properties to change.',
    ),
});

@DefineTool({
  name: 'update_view_fields',
  isDestructive: true,
  category: ToolCategory.VIEW,
  accessPolicy: VIEW_FIELD_ACCESS_POLICY,
  description:
    "Update columns of views: visibility, width (size in pixels), position, aggregate operation or label. Use list_view_fields to find the view field ids. A position must not be -1, precede the label identifier field or conflict with another column's. Columns are updated in turn; if one fails, the ones before it stay updated and the error names the failing one.",
})
export class UpdateViewFieldsTool extends BaseTool<
  typeof updateViewFieldsInputSchema
> {
  readonly inputSchema = updateViewFieldsInputSchema;

  constructor(
    private readonly viewFieldService: ViewFieldService,
    private readonly viewAccessService: ViewAccessService,
    private readonly viewToolIdentifierService: ViewToolIdentifierService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId, authContext },
  }: ToolExecuteArgs<typeof updateViewFieldsInputSchema>): Promise<ToolOutput> {
    await Promise.all(
      input.viewFields.map(({ id }) =>
        this.viewAccessService.findModifiableParentViewOrThrow({
          kind: 'viewField',
          entityId: id,
          authContext,
        }),
      ),
    );

    const updatedViewFields: {
      id: string;
      viewId: string;
      fieldMetadataId: string;
      position: number;
      isVisible: boolean;
    }[] = [];

    // in turn: concurrent position updates on one view collide
    for (const viewField of input.viewFields) {
      try {
        const updatedViewField = await this.viewFieldService.updateOne({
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

        updatedViewFields.push({
          id: updatedViewField.id,
          viewId: updatedViewField.viewId,
          fieldMetadataId: updatedViewField.fieldMetadataId,
          position: updatedViewField.position,
          isVisible: updatedViewField.isVisible,
        });
      } catch (error) {
        throw new ToolPartialResultError({
          partialOutput: {
            message: `Updated ${updatedViewFields.length} of ${input.viewFields.length} view field(s); view field ${viewField.id} failed.`,
            result: { viewFields: updatedViewFields },
          },
          failure: error,
        });
      }
    }

    return {
      success: true,
      message: `Updated ${updatedViewFields.length} view field(s)`,
      result: { viewFields: updatedViewFields },
    };
  }
}

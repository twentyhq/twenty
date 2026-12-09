import { ToolCategory } from 'twenty-shared/ai';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { ViewFieldService } from 'src/engine/metadata-modules/view-field/services/view-field.service';
import { createViewFieldInputSchema } from 'src/engine/metadata-modules/view-field/tools/schemas/create-view-field-input.schema';
import { ViewAccessService } from 'src/engine/permissions/metadata-permissions/services/view-access.service';
import { VIEW_FIELD_ACCESS_POLICY } from 'src/engine/metadata-modules/view-field/constants/view-field-access-policy.constant';
import { ViewToolIdentifierService } from 'src/engine/metadata-modules/view/tools/services/view-tool-identifier.service';

@DefineTool({
  name: 'create_view_field',
  category: ToolCategory.VIEW,
  accessPolicy: VIEW_FIELD_ACCESS_POLICY,
  description:
    'Add a column to a view, by field name (e.g. "amount"). Use list_views to find the viewId.',
})
export class CreateViewFieldTool extends BaseTool<
  typeof createViewFieldInputSchema
> {
  readonly inputSchema = createViewFieldInputSchema;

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
  }: ToolExecuteArgs<typeof createViewFieldInputSchema>): Promise<ToolOutput> {
    const view = await this.viewAccessService.findModifiableViewOrThrow({
      viewId: input.viewId,
      accessContext: { workspaceId, userWorkspaceId, authContext },
    });
    const { fieldMetadataId, relationTargetFieldMetadataId } =
      await this.viewToolIdentifierService.resolveViewFieldReferencesOrThrow({
        workspaceId,
        objectMetadataId: view.objectMetadataId,
        viewField: input,
      });

    const viewField = await this.viewFieldService.createOne({
      createViewFieldInput: {
        viewId: input.viewId,
        fieldMetadataId,
        isVisible: input.isVisible,
        size: input.size,
        position: input.position,
        aggregateOperation: input.aggregateOperation,
        isCanonical: input.isCanonical,
        relationTargetFieldMetadataId,
        relationScope: input.relationScope,
        label: input.label,
      },
      workspaceId,
      authContext,
    });

    return {
      success: true,
      message: `View field ${viewField.id} created`,
      result: {
        id: viewField.id,
        fieldMetadataId: viewField.fieldMetadataId,
        viewId: viewField.viewId,
        isVisible: viewField.isVisible,
        size: viewField.size,
        position: viewField.position,
        aggregateOperation: viewField.aggregateOperation,
        isCanonical: viewField.isCanonical,
        relationTargetFieldMetadataId: viewField.relationTargetFieldMetadataId,
        relationScope: viewField.relationScope,
        label: viewField.label,
      },
    };
  }
}
